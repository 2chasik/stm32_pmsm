"""Read-only saved-copper contact audit; cross-layer projections remain noise-review findings."""
import argparse
import collections
import ctypes
import hashlib
import json
import math
import os
from pathlib import Path
import threading


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def copper_key(s, kind):
    def point(a):
        return tuple(round(float(x), 6) for x in a)
    if kind == "via":
        return (s["net"], point(s["at"]), round(s["diameter"], 6), round(s["drill"], 6))
    ends = sorted([point(s["start"]), point(s["end"])])
    return (s["net"], s["layer"], *ends, round(s["width"], 6))


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    names = ["candidate", "gate-plan", "routing-plan", "old-gate-plan", "old-filter-plan", "filter-plan"]
    for name in names + ["output"]:
        ap.add_argument("--" + name, required=True)
    args = ap.parse_args()
    paths = {name: Path(getattr(args, name.replace("-", "_"))).resolve() for name in names}
    paths["tool"] = Path(__file__).resolve()
    out = Path(args.output).resolve()
    if out.exists() or out in paths.values():
        raise ValueError("A fresh, separate report path is required")
    before = {name: sha(path) for name, path in paths.items()}
    report = {"schemaVersion": 1, "qualified": False, "pass": False,
              "tool": str(paths["tool"]), "toolSha256": before["tool"],
              "candidate": str(paths["candidate"]), "candidateSha256": before["candidate"],
              "errors": [], "limitations": [
                  "No current, thermal, gate-loop, analog-noise, manufacturing, or plane-isolation qualification.",
                  "Cross-layer filter projections are open noise-review findings and do not count as same-layer shorts.",
                  "Explicit PGND-to-PGND shared trunks are permitted; SN/SP contacts with other copper may occur only inside the assigned shunt pad.",
                  "Future GND planes require explicit Kelvin isolation; no zones are accepted by this audit."]}
    if os.name == "nt":
        ctypes.windll.kernel32.SetErrorMode(0x8003)
    timer = threading.Timer(50, lambda: os._exit(124))
    timer.daemon = True
    timer.start()
    try:
        import pcbnew as p
        read = lambda name: json.loads(paths[name].read_text(encoding="utf-8-sig"))
        gate, plan, old, old_filter, filtered = [read(x) for x in names[1:]]
        connections = {q["id"]: q for q in gate["connections"]}
        if len(connections) != len(gate["connections"]):
            raise ValueError("Duplicate gate connection IDs")
        b = p.LoadBoard(str(paths["candidate"]))
        report["nativeVersion"] = p.GetBuildVersion()
        if len(b.Zones()):
            raise ValueError("This contact audit requires a board with no zones")
        layers = [p.F_Cu, p.In1_Cu, p.In2_Cu, p.B_Cu]
        xy = lambda v: [round(p.ToMM(v.x), 6), round(p.ToMM(v.y), 6)]
        pads = {q.m_Uuid.AsString(): q for f in b.GetFootprints() for q in f.Pads()}
        native = collections.defaultdict(collections.deque)
        for t in b.GetTracks():
            if isinstance(t, p.PCB_VIA):
                kind = "via"
                s = dict(net=t.GetNetname(), at=xy(t.GetPosition()),
                         diameter=p.ToMM(t.GetWidth(p.F_Cu)), drill=p.ToMM(t.GetDrillValue()))
            elif isinstance(t, p.PCB_ARC):
                raise ValueError("Arcs are outside this straight-track audit")
            else:
                kind = "track"
                s = dict(net=t.GetNetname(), layer=b.GetLayerName(t.GetLayer()),
                         start=xy(t.GetStart()), end=xy(t.GetEnd()), width=p.ToMM(t.GetWidth()))
            native[(kind, copper_key(s, kind))].append(t)
        planned = collections.defaultdict(list)
        named = {}
        entries = []
        for field, kind in [("segments", "track"), ("vias", "via")]:
            for s in plan[field]:
                name = s["name"]
                # Existing front-signal plans can reuse descriptive names. They are
                # compared as a multiset; gate names are checked uniquely below.
                named.setdefault((field, name), []).append(s)
                key = (kind, copper_key(s, kind))
                planned[key].append(s)
                if not native[key]:
                    raise ValueError("Missing saved copper: " + name)
                entries.append((s, kind, native[key].popleft()))
        if any(native.values()):
            raise ValueError("Saved board contains copper absent from routing plan")
        duplicates = []
        for (kind, key), objects in planned.items():
            if len(objects) < 2:
                continue
            allowed = all(connections.get(s.get("connection"), {}).get("kind") == "low_gate_return"
                          and s["net"] == "GND" for s in objects)
            duplicates.append(dict(kind=kind, count=len(objects), names=[s["name"] for s in objects],
                                   explicitPgndDuplicateAllowed=allowed))
            if not allowed:
                raise ValueError("Duplicate copper is permitted only for explicit PGND branches")
        membership = 0
        for field, kind in [("segments", "track"), ("vias", "via")]:
            for s in gate[field] + filtered.get(field, []):
                matches = named.get((field, s["name"]), [])
                if len(matches) != 1 or copper_key(matches[0], kind) != copper_key(s, kind):
                    raise ValueError("Gate/filter plan missing or ambiguous in full plan: " + s["name"])
                if matches[0].get("connection") != s.get("connection"):
                    raise ValueError("Connection metadata mismatch: " + s["name"])
                membership += 1
        report.update(plannedNativeCopperMatched=len(entries),
                      eachNativeObjectChecked=True, duplicateCopper=duplicates,
                      explicitPgndDuplicateObjectCount=sum(x["count"] for x in duplicates),
                      gateFilterMembershipChecks=membership)

        def poly(item, layer, error):
            result = p.SHAPE_POLY_SET()
            item.TransformShapeToPolygon(result, layer, 0, p.FromMM(.0001), error)
            return result

        contacts, unexpected, projections = [], [], []
        for s, kind, t in entries:
            c = connections.get(s.get("connection"))
            if not c or c["kind"] not in ["Kelvin_positive", "Kelvin_negative", "low_gate_return"]:
                continue
            if c["net"] != s["net"]:
                raise ValueError("Branch net differs from planned copper: " + s["name"])
            target = pads[c["to"]["uuid"]]
            if target.GetNetname() != c["net"]:
                raise ValueError("Assigned shunt pad net mismatch")
            for z, other_kind, u in entries:
                if t is u or s["net"] != z["net"] or s.get("connection") == z.get("connection"):
                    continue
                other = connections.get(z.get("connection"))
                if c["kind"] == "low_gate_return" and other and other["kind"] == "low_gate_return":
                    continue
                common = [l for l in layers if t.IsOnLayer(l) and u.IsOnLayer(l)
                          and t.GetEffectiveShape(l).Collide(u.GetEffectiveShape(l), 0)]
                if not common:
                    continue
                outside = []
                for layer in common:
                    intersection = poly(t, layer, p.ERROR_OUTSIDE)
                    intersection.BooleanIntersection(poly(u, layer, p.ERROR_OUTSIDE))
                    if target.IsOnLayer(layer):
                        intersection.BooleanSubtract(poly(target, layer, p.ERROR_INSIDE))
                    if intersection.OutlineCount():
                        outside.append(b.GetLayerName(layer))
                contact = dict(branch=c["id"], item=s["name"], actualUuid=t.m_Uuid.AsString(),
                               other=z["name"], otherActualUuid=u.m_Uuid.AsString(),
                               otherConnection=z.get("connection"),
                               nativeIntersectionLayers=[b.GetLayerName(l) for l in common],
                               outsideAssignedShuntPadLayers=outside, allowedOnlyAtShunt=not outside)
                contacts.append(contact)
                if outside:
                    unexpected.append(contact)
        for s, _, t in entries:
            if s["net"] != "TEMP_BOARD":
                continue
            for z, kind, u in entries:
                if z["net"] == "TEMP_BOARD" or (kind == "track" and z["layer"] == "F.Cu"):
                    continue
                if z.get("connection") not in connections and z["net"] not in [
                        "PHASE_U", "PHASE_V", "PHASE_W", "/SW", "VMOT", "VMOT_RAW", "SPA", "SPB", "SPC"]:
                    continue
                layer = u.GetLayer() if kind == "track" else p.B_Cu
                if t.GetEffectiveShape(p.F_Cu).Collide(u.GetEffectiveShape(layer), 0):
                    projections.append(dict(filterSegment=s["name"], other=z["name"], net=z["net"],
                                            layer=b.GetLayerName(layer), sameLayerShort=False))
        local = []
        for c in gate["connections"]:
            if c["kind"] != "gate_after_resistor":
                continue
            expected, actual = {}, {}
            for field, kind in [("segments", "track"), ("vias", "via")]:
                expected[field] = []
                for s in old[field]:
                    if s.get("connection") != c["id"]:
                        continue
                    s = json.loads(json.dumps(s))
                    if c["id"].startswith("W_"):
                        for at in (["at"] if kind == "via" else ["start", "end"]):
                            s[at][0] -= .5
                    expected[field].append(copper_key(s, kind))
                actual[field] = [copper_key(s, kind) for s in gate[field] if s.get("connection") == c["id"]]
            local.append(dict(connection=c["id"], segments=len(actual["segments"]), vias=len(actual["vias"]),
                              exactPreservationOrWTranslation=all(
                                  sorted(expected[f]) == sorted(actual[f]) for f in expected)))
        if len(local) != 6 or not all(x["exactPreservationOrWTranslation"] for x in local):
            report["errors"].append("Local six branch copper changed beyond specified W x-0.5mm translation")
        old_segments = old_filter if isinstance(old_filter, list) else old_filter["segments"]
        filter_stats = []
        for c in filtered["connections"]:
            old_name = "NTC filter input" if c["from"]["ref"] == "R507" else "ADC NTC filtered"
            old_matches = [s for s in old_segments if s["name"] == old_name]
            new_matches = [s for s in filtered["segments"] if s.get("connection") == c["id"]]
            if not old_matches or not new_matches:
                raise ValueError("Missing filter branch for length comparison")
            filter_stats.append(dict(connection=c["id"], oldLengthMM=sum(
                math.dist(s["start"], s["end"]) for s in old_matches), newLengthMM=sum(
                math.dist(s["start"], s["end"]) for s in new_matches),
                oldVias=sum(v.get("net") == "TEMP_BOARD" for v in ([] if isinstance(old_filter, list) else old_filter.get("vias", []))),
                newVias=sum(v.get("connection") == c["id"] for v in filtered.get("vias", []))))
        report.update(contactProofMethod="Native zero-clearance contact; intersection polygons rounded outward at 0.0001mm, assigned shunt pad rounded inward.",
                      sameNetContacts=contacts, unexpectedSameNetContacts=unexpected,
                      sameNetIsolationPass=not unexpected, localSixContracts=local,
                      localSixExactPass=len(local) == 6 and all(x["exactPreservationOrWTranslation"] for x in local),
                      filterLengthChange=filter_stats, filterCrossLayerCopperProjections=projections)
        if unexpected:
            report["errors"].append("Unintended same-net contact outside assigned shunt pad")
    except Exception as exc:
        report["errors"].append(type(exc).__name__ + ": " + str(exc))
    finally:
        report["inputs"] = {name: dict(path=str(path), sha256Before=before[name],
                                      sha256After=sha(path) if path.exists() else None)
                            for name, path in paths.items()}
        report["allInputsUnchanged"] = all(x["sha256Before"] == x["sha256After"] for x in report["inputs"].values())
        if not report["allInputsUnchanged"]:
            report["errors"].append("Input changed during audit")
        report["pass"] = not report["errors"]
        out.parent.mkdir(parents=True, exist_ok=True)
        # x mode closes the gap between the initial check and the final write.
        with out.open("x", encoding="utf-8") as stream:
            json.dump(report, stream, indent=2)
        timer.cancel()
    print(json.dumps({k: report.get(k) for k in ["pass", "qualified", "plannedNativeCopperMatched",
                                               "sameNetIsolationPass", "localSixExactPass", "allInputsUnchanged", "errors"]}))
    return 0 if report["pass"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
