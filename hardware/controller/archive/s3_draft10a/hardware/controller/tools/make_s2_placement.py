"""Apply an explicit reviewed placement plan to a NEW unrouted P7 board.

No net, pad, footprint-library, outline, project-rule or routing edits.
Optional phase/reference-label positions keep the moved power parts legible.
Use KiCad's bundled Python. All input hashes and moved refs are recorded.
"""
import argparse
import ctypes
import hashlib
import json
import math
import os
from pathlib import Path
import threading


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    for name in ('source', 'output', 'plan', 'report', 'expected-source-sha256'):
        ap.add_argument('--' + name, required=True)
    a = ap.parse_args()
    source, output, report, plan_path = map(Path, (a.source, a.output, a.report, a.plan))
    if output.exists() or report.exists() or source.resolve() == output.resolve():
        raise ValueError('Output and report must be new paths distinct from source.')
    before = sha(source)
    if before != a.expected_source_sha256:
        raise ValueError('Input hash does not match reviewed source.')
    project = source.with_suffix('.kicad_pro')
    project_hash = sha(project) if project.exists() else None
    if os.name == 'nt':
        ctypes.windll.kernel32.SetErrorMode(0x8003)
    timer = threading.Timer(45, lambda: os._exit(124))
    timer.daemon = True
    timer.start()
    import pcbnew as p
    board = p.LoadBoard(str(source))
    if len(board.GetTracks()) or len(board.Zones()):
        raise ValueError('This placement tool accepts an unrouted board only.')
    fps = {f.GetReference(): f for f in board.GetFootprints()}
    if len(fps) != 118:
        raise ValueError('Expected P7 118 footprints.')
    fixed = {'H1', 'H2', 'H3', 'H4', 'U4'}
    # S2: low passives; 2026-09-11 user requested J2 on the encoder/motor face.
    allowed_flips = {'C_BUS7', 'C_BUS8', 'C_BUS9', 'C_BUS10', 'R301', 'J2'}
    def point(v):
        return [round(p.ToMM(v.x), 6), round(p.ToMM(v.y), 6)]
    def placement(f):
        return dict(at=point(f.GetPosition()), angle=f.GetOrientationDegrees(), layer=f.GetLayerName())
    def contract(f):
        return dict(uuid=f.m_Uuid.AsString(), id=f.GetFPIDAsString(), value=f.GetValue(),
                    path=f.GetPath().AsString(), attrs=int(f.GetAttributes()),
                    pads=sorted([(q.m_Uuid.AsString(), q.GetNumber(), q.GetNetname(),
                                  tuple(point(q.GetSize())), tuple(point(q.GetDrillSize())),
                                  int(q.GetShape()), int(q.GetAttribute())) for q in f.Pads()]))
    initial = {ref: contract(f) for ref, f in fps.items()}
    initial_fixed = {ref: placement(fps[ref]) for ref in fixed}
    plan = json.loads(plan_path.read_text(encoding='utf-8-sig'))
    moves = []
    label_moves = []
    for ref, target in plan['placements'].items():
        if ref in fixed or ref not in fps:
            raise ValueError('Forbidden/unknown reference: ' + ref)
        f = fps[ref]
        old = placement(f)
        x, y, angle = target[:3]
        if not all(math.isfinite(v) for v in (x, y, angle)):
            raise ValueError('Nonfinite placement: ' + ref)
        layer = target[3] if len(target) > 3 else old['layer']
        if layer != old['layer']:
            if ref not in allowed_flips or layer != 'B.Cu':
                raise ValueError('Unexpected side change: ' + ref)
            f.Flip(f.GetPosition(), False)
        f.SetOrientationDegrees(angle)
        f.SetPosition(p.VECTOR2I(p.FromMM(x), p.FromMM(y)))
        new = placement(f)
        if old != new:
            moves.append(dict(ref=ref, before=old, after=new))
    for label, target in plan.get('j2PhaseLabels', {}).items():
        if label not in ('U', 'V', 'W') or len(target) not in (2, 3) or not all(math.isfinite(v) for v in target):
            raise ValueError('Unexpected J2 phase-label target')
        matches = [g for g in fps['J2'].GraphicalItems()
                   if isinstance(g, p.PCB_TEXT) and g.GetText() == label]
        if len(matches) != 1 or matches[0].GetLayer() != p.B_SilkS or fps['J2'].GetLayer() != p.B_Cu:
            raise ValueError('J2 phase labels must be unique existing B.SilkS text')
        g = matches[0]
        old = point(g.GetPosition())
        g.SetPosition(p.VECTOR2I(p.FromMM(target[0]), p.FromMM(target[1])))
        if len(target) == 3:
            g.SetTextAngleDegrees(target[2])
        label_moves.append(dict(ref='J2', text=label, before=old, after=point(g.GetPosition()),
                                angle=g.GetTextAngle().AsDegrees()))
    reference_moves = []
    allowed_labels = {'J2', 'Q1', 'Q2', 'R201', 'R202', 'R207', 'R208', 'C_BUS2', 'C_BUS3', 'C_BUS7', 'C_BUS8', 'C15', 'C_BUS1', 'R507'}
    for ref, target in plan.get('referenceLabels', {}).items():
        if ref not in allowed_labels or len(target) != 3 or not all(math.isfinite(v) for v in target):
            raise ValueError('Unexpected power-group reference-label target')
        g = fps[ref].Reference()
        expected_label_layer = p.F_SilkS if ref in {'C_BUS1', 'R507'} else p.B_SilkS
        if g.GetLayer() != expected_label_layer or g.GetText() != ref:
            raise ValueError('Expected existing reference on its preserved silk face')
        old = dict(at=point(g.GetPosition()), angle=g.GetTextAngle().AsDegrees())
        g.SetPosition(p.VECTOR2I(p.FromMM(target[0]), p.FromMM(target[1])))
        g.SetTextAngleDegrees(target[2])
        reference_moves.append(dict(ref=ref, before=old,
                                    after=dict(at=point(g.GetPosition()), angle=g.GetTextAngle().AsDegrees())))
    if {ref: contract(f) for ref, f in fps.items()} != initial:
        raise ValueError('Electrical/footprint invariant changed.')
    if {ref: placement(fps[ref]) for ref in fixed} != initial_fixed:
        raise ValueError('Mechanical datum changed.')
    output.parent.mkdir(parents=True, exist_ok=True)
    p.SaveBoard(str(output), board)
    saved = p.LoadBoard(str(output))
    loaded = {f.GetReference(): f for f in saved.GetFootprints()}
    if {ref: contract(f) for ref, f in loaded.items()} != initial:
        raise ValueError('Serialized footprint invariant changed.')
    assert len(saved.GetTracks()) == 0 and len(saved.Zones()) == 0
    assert {ref: placement(loaded[ref]) for ref in fixed} == initial_fixed
    for item in reference_moves:
        g = loaded[item['ref']].Reference()
        assert dict(at=point(g.GetPosition()), angle=g.GetTextAngle().AsDegrees()) == item['after']
    if sha(source) != before or (project_hash and sha(project) != project_hash):
        raise ValueError('Source/project changed during transform.')
    result = dict(revision=plan['revision'], source=str(source), sourceSha256=before,
                  output=str(output), outputSha256=sha(output), planSha256=sha(plan_path),
                  nativeVersion=p.Version(), footprints=118, tracks=0, zones=0,
                  sourceUnchanged=True, sourceProjectUnchanged=True,
                  electricalAndFootprintContractPreserved=True, fixedMechanicalDatumsPreserved=True,
                  movements=moves, phaseLabelMovements=label_moves,
                  referenceLabelMovements=reference_moves,
                  placementReady=False, routingReady=False, fabricationReady=False)
    report.parent.mkdir(parents=True, exist_ok=True)
    report.write_text(json.dumps(result, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    print(json.dumps({k:v for k,v in result.items() if k != 'movements'}))
    timer.cancel()


if __name__ == '__main__':
    main()
