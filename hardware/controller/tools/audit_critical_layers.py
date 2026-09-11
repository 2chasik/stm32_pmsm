"""Read-only native projection audit of fast-switching copper beneath front HSE.

Checks actual copper shapes on other copper layers against the filled front
courtyards of Y1/C11/C12/R1, existing front /OSC_IN, /OSC_OUT and PF1 traces,
and the actual front copper of U1.5 (PF0) and U1.6 (PF1) HSE pads.
This is an additional layout reservation check, separate from same-layer DRC.
No board is saved and no electrical/noise/current qualification is granted.
"""
import argparse
import ctypes
import hashlib
import json
import os
from pathlib import Path
import re
import threading

WATCHED_NETS = {"PHASE_U", "PHASE_V", "PHASE_W", "/SW"}
HSE_NETS = {"/OSC_IN", "/OSC_OUT", "Net-(U1-PF1)"}
CRITICAL_REFS = ("Y1", "C11", "C12", "R1")
HSE_PADS = {"5": ("PF0", "/OSC_IN"), "6": ("PF1", "Net-(U1-PF1)")}


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def audit(board_path, expected):
    import pcbnew as p

    before = sha256(board_path)
    if before != expected:
        raise ValueError("Board SHA256 does not match --expected-sha256")
    board = p.LoadBoard(str(board_path))
    if not board:
        raise ValueError("Native LoadBoard failed")
    copper_mask = set(p.LSET.AllCuMask().Seq())
    copper_layers = [layer for layer in board.GetEnabledLayers().Seq() if layer in copper_mask]
    other_layers = [layer for layer in copper_layers if layer != p.F_Cu]
    xy = lambda v: [round(p.ToMM(v.x), 6), round(p.ToMM(v.y), 6)]
    mm = lambda v: round(p.ToMM(v), 6)
    uid = lambda v: v.m_Uuid.AsString()
    box = lambda shape: [xy(shape.BBox().GetOrigin()), xy(shape.BBox().GetEnd())]
    targets = []
    failures = []
    footprints = {fp.GetReference(): fp for fp in board.GetFootprints()}
    courtyard_records = []
    for ref in CRITICAL_REFS:
        fp = footprints.get(ref)
        if fp is None:
            failures.append("Missing critical footprint: " + ref)
            continue
        fp.BuildCourtyardCaches()
        polygon = fp.GetCourtyard(p.F_CrtYd)
        if fp.GetLayer() != p.F_Cu or not polygon.OutlineCount():
            failures.append("Critical footprint lacks a front courtyard: " + ref)
            continue
        outlines = []
        for index in range(polygon.OutlineCount()):
            outline = polygon.COutline(index)
            outlines.append([xy(outline.CPoint(j)) for j in range(outline.PointCount())])
        record = {"kind": "frontCourtyard", "reference": ref, "uuid": uid(fp),
                  "layer": "F.CrtYd", "projectedCopperLayer": "F.Cu",
                  "polygonsMM": outlines, "boundsMM": box(polygon)}
        courtyard_records.append(record)
        targets.append((record, polygon))

    hse_pad_records = []
    mcu = footprints.get("U1")
    for number, (pin_name, net) in HSE_PADS.items():
        pads = [pad for pad in mcu.Pads() if pad.GetNumber() == number] if mcu else []
        if len(pads) != 1 or not pads[0].IsOnLayer(p.F_Cu) or pads[0].GetNetname() != net:
            failures.append("Missing or mismatched front HSE pad: U1." + number + " / " + net)
            continue
        pad = pads[0]
        shape = pad.GetEffectiveShape(p.F_Cu)
        record = {"kind": "frontHsePad", "reference": "U1", "number": number,
                  "pinName": pin_name, "net": net, "uuid": uid(pad), "layer": "F.Cu",
                  "atMM": xy(pad.GetPosition()), "sizeMM": xy(pad.GetSize()),
                  "boundsMM": box(shape)}
        hse_pad_records.append(record)
        targets.append((record, shape))

    def route_record(item):
        via = isinstance(item, p.PCB_VIA)
        record = {"kind": "via" if via else ("arc" if isinstance(item, p.PCB_ARC) else "track"),
                  "uuid": uid(item), "net": item.GetNetname()}
        if via:
            record.update(atMM=xy(item.GetPosition()), diameterMM=mm(item.GetWidth(p.F_Cu)),
                          drillMM=mm(item.GetDrillValue()))
        else:
            record.update(startMM=xy(item.GetStart()), endMM=xy(item.GetEnd()),
                          widthMM=mm(item.GetWidth()), layer=board.GetLayerName(item.GetLayer()))
            if isinstance(item, p.PCB_ARC):
                record["midMM"] = xy(item.GetMid())
        return record

    hse_records = []
    for item in board.GetTracks():
        if (item.GetNetname() in HSE_NETS and item.IsOnLayer(p.F_Cu)
                and not isinstance(item, p.PCB_VIA)):
            record = dict(route_record(item), targetKind="frontHseTrace")
            shape = item.GetEffectiveShape(p.F_Cu)
            hse_records.append(record)
            targets.append(({**record, "copperKind": record["kind"], "kind": "frontHseTrace"}, shape))

    def project(record, item):
        used_layers = [layer for layer in other_layers if item.IsOnLayer(layer)]
        hits = []
        # Filled courtyard polygons and native copper shapes, including line
        # width and pad shape, are compared. Bounding boxes are only a filter.
        shapes = [(layer, item.GetEffectiveShape(layer)) for layer in used_layers]
        for target, target_shape in targets:
            hit_layers = [board.GetLayerName(layer) for layer, shape in shapes
                          if target_shape.BBox().Intersects(shape.BBox())
                          and target_shape.Collide(shape, 0)]
            if hit_layers:
                hits.append({"source": record, "target": target,
                             "overlapLayers": hit_layers,
                             "projectionClearanceMM": 0})
        return hits, used_layers

    route_overlaps, pad_overlaps = [], []
    source_routes, source_pads = [], []
    for item in board.GetTracks():
        if item.GetNetname() not in WATCHED_NETS:
            continue
        record = route_record(item)
        hits, layers = project(record, item)
        record["testedLayers"] = [board.GetLayerName(layer) for layer in layers]
        source_routes.append(record)
        route_overlaps.extend(hits)
    for fp in board.GetFootprints():
        for pad in fp.Pads():
            if pad.GetNetname() not in WATCHED_NETS:
                continue
            record = {"kind": "pad", "reference": fp.GetReference(), "number": pad.GetNumber(),
                      "uuid": uid(pad), "net": pad.GetNetname(), "atMM": xy(pad.GetPosition()),
                      "sizeMM": xy(pad.GetSize()), "drillMM": xy(pad.GetDrillSize())}
            hits, layers = project(record, pad)
            record["testedLayers"] = [board.GetLayerName(layer) for layer in layers]
            source_pads.append(record)
            pad_overlaps.extend(hits)
    watched_zones = [{"uuid": uid(zone), "net": zone.GetNetname()} for zone in board.Zones()
                     if zone.GetNetname() in WATCHED_NETS]
    if watched_zones:
        failures.append("Watched-net zones are present; this track/via/pad audit cannot qualify zone projections")
    after = sha256(board_path)
    if after != before:
        failures.append("Board changed during the read-only audit")
    return {
        "schema": "s3-critical-layer-projection-v1", "board": str(board_path),
        "boardSha256Before": before, "boardSha256After": after,
        "expectedSha256": expected, "boardUnchanged": before == after,
        "nativeVersion": p.Version(), "qualified": False,
        "pass": not failures and not route_overlaps and not pad_overlaps,
        "scope": {
            "targetCourtyards": list(CRITICAL_REFS), "targetLayer": "F.Cu",
            "targetLocalTraceNets": sorted(HSE_NETS), "watchedCopperNets": sorted(WATCHED_NETS),
            "targetFrontHsePads": [{"reference": "U1", "number": number, "pinName": pin_name,
                                     "net": net} for number, (pin_name, net) in HSE_PADS.items()],
            "testedOtherCopperLayers": [board.GetLayerName(layer) for layer in other_layers],
            "projectionClearanceMM": 0, "shapeMethod": "native filled courtyard polygons and GetEffectiveShape, Collide at zero clearance",
            "pairCounting": "One record per source object/target; intersecting copper layers are grouped in overlapLayers",
            "exclusions": ["Same-layer F.Cu DRC", "Zones", "Unrouted future HSE traces", "Other F.Cu pads outside their critical courtyard", "Return-plane continuity and shielding", "Physical noise performance and current capacity"],
        },
        "failures": failures, "frontCourtyards": courtyard_records,
        "frontHseTraces": hse_records, "frontHsePads": hse_pad_records,
        "watchedRoutes": source_routes, "watchedPads": source_pads,
        "watchedZonesUnsupported": watched_zones,
        "routeOverlaps": route_overlaps, "padOverlaps": pad_overlaps,
        "counts": {
            "criticalCourtyards": len(courtyard_records), "frontHseTraces": len(hse_records),
            "frontHsePads": len(hse_pad_records),
            "watchedRoutes": len(source_routes), "watchedPads": len(source_pads),
            "routeOverlaps": len(route_overlaps), "padOverlaps": len(pad_overlaps),
            "courtyardRouteOverlaps": sum(hit["target"]["kind"] == "frontCourtyard" for hit in route_overlaps),
            "courtyardPadOverlaps": sum(hit["target"]["kind"] == "frontCourtyard" for hit in pad_overlaps),
            "hsePadRouteOverlaps": sum(hit["target"]["kind"] == "frontHsePad" for hit in route_overlaps),
            "hsePadPadOverlaps": sum(hit["target"]["kind"] == "frontHsePad" for hit in pad_overlaps),
        },
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--board", required=True)
    parser.add_argument("--report", required=True, help="New JSON path; never overwrites an existing report")
    parser.add_argument("--expected-sha256", required=True)
    args = parser.parse_args()
    board_path, report_path = Path(args.board).resolve(), Path(args.report).resolve()
    if report_path.exists() or report_path == board_path:
        parser.error("A fresh report path distinct from the board is required")
    if not re.fullmatch(r"[0-9a-fA-F]{64}", args.expected_sha256):
        parser.error("--expected-sha256 must contain 64 hexadecimal characters")
    if os.name == "nt":
        ctypes.windll.kernel32.SetErrorMode(0x8003)
    timer = threading.Timer(55, lambda: os._exit(124))
    timer.daemon = True
    timer.start()
    try:
        record = audit(board_path, args.expected_sha256.lower())
        status = 0 if record["pass"] else 1
    except Exception as exc:
        record = {"board": str(board_path), "expectedSha256": args.expected_sha256.lower(),
                  "pass": False, "qualified": False, "error": type(exc).__name__ + ": " + str(exc)}
        status = 2
    finally:
        timer.cancel()
    report_path.parent.mkdir(parents=True, exist_ok=True)
    with report_path.open("x", encoding="utf-8", newline="\n") as stream:
        json.dump(record, stream, indent=2)
        stream.write("\n")
    print(json.dumps({"report": str(report_path), "pass": record["pass"], "qualified": False,
                      "counts": record.get("counts"), "error": record.get("error")}))
    return status


if __name__ == "__main__":
    raise SystemExit(main())
