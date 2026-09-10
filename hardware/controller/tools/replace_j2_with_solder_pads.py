"""Scoped P7 CAD transform. Writes a NEW board/report, never edits source/settings.
Use KiCad's bundled Python; no routing, movement or manufacturing approval.
"""
import argparse
import ctypes
import hashlib
import json
import os
from pathlib import Path
import threading


def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    for name in ('source', 'output', 'report', 'library', 'expected-source-sha256'):
        ap.add_argument('--' + name, required=True)
    a = ap.parse_args()
    source, output, report = map(Path, (a.source, a.output, a.report))
    if output.exists() or report.exists() or source.resolve() == output.resolve():
        raise ValueError('Output and report must be new.')
    before = sha(source)
    if before != a.expected_source_sha256:
        raise ValueError('Source hash changed; refusing transform.')
    project = source.with_suffix('.kicad_pro')
    project_hash = sha(project) if project.exists() else None
    if os.name == 'nt':
        ctypes.windll.kernel32.SetErrorMode(0x8003)
    watchdog = threading.Timer(45, lambda: os._exit(124))
    watchdog.daemon = True
    watchdog.start()
    import pcbnew
    board = pcbnew.LoadBoard(str(source))
    if len(board.GetTracks()) or len(board.Zones()):
        raise ValueError('Expected unrouted source. Review routed pad replacement separately.')
    fps = {f.GetReference(): f for f in board.GetFootprints()}
    old = fps['J2']
    if old.GetFPIDAsString() != 'MotorDriver_Footprints:AMASS_MR60PW-M_1x03_Horizontal':
        raise ValueError('Unexpected J2 source footprint.')
    expected_nets = {'1': 'PHASE_U', '2': 'PHASE_V', '3': 'PHASE_W'}
    pads = {p.GetNumber(): p for p in old.Pads() if p.GetNumber() in expected_nets}
    if {n: p.GetNetname() for n, p in pads.items()} != expected_nets:
        raise ValueError('Unexpected J2 phase mapping.')

    def snapshot(f):
        return {'ref': f.GetReference(), 'id': f.GetFPIDAsString(), 'value': f.GetValue(),
                'uuid': f.m_Uuid.AsString(), 'path': f.GetPath().AsString(),
                'position': [f.GetPosition().x, f.GetPosition().y],
                'angle': f.GetOrientationDegrees(), 'layer': int(f.GetLayer()),
                'pads': [(p.GetNumber(), p.GetNetname(), p.m_Uuid.AsString(),
                          p.GetPosition().x, p.GetPosition().y) for p in f.Pads()]}

    others = {r: snapshot(f) for r, f in fps.items() if r != 'J2'}
    name = 'Motor_UVW_SolderPads_3x_4x5mm_P5.5mm'
    new = pcbnew.FootprintLoad(a.library, name)
    if new is None:
        raise ValueError('Failed to load new project-local solder lands.')
    new.m_Uuid.Clone(old.m_Uuid)
    new.SetFPIDAsString('MotorDriver_Footprints:' + name)
    new.SetReference('J2')
    new.SetValue('MOTOR_UVW_SOLDER_PADS')
    new.SetPath(old.GetPath())
    new.SetSheetname(old.GetSheetname())
    new.SetSheetfile(old.GetSheetfile())
    new.SetDNP(False)
    new.SetExcludedFromBOM(True)
    new.SetExcludedFromPosFiles(True)
    new.SetField('Datasheet', '')
    new.SetField('Description', 'PCB wire lands only; hand solder 1=U 2=V 3=W; no purchased connector or paste. Provisional 4x5mm lands: verify actual wire/current and provide housing strain relief.')
    new.GetField('Datasheet').SetVisible(False)
    new.GetField('Description').SetVisible(False)
    new.Value().SetVisible(False)
    new.SetPosition(old.GetPosition())
    new.SetOrientationDegrees(old.GetOrientationDegrees())
    if int(old.GetLayer()) != int(pcbnew.F_Cu):
        raise ValueError('Expected J2 on lid face F.Cu.')
    for pad in new.Pads():
        previous = pads[pad.GetNumber()]
        pad.m_Uuid.Clone(previous.m_Uuid)
        pad.SetNet(previous.GetNet())
        pad.SetPinFunction(previous.GetPinFunction())
        pad.SetPinType(previous.GetPinType())
    old_snapshot = snapshot(old)
    board.Remove(old)
    board.Add(new)
    if others != {f.GetReference(): snapshot(f) for f in board.GetFootprints() if f.GetReference() != 'J2'}:
        raise ValueError('Unrelated footprint mutation detected.')
    tb = board.GetTitleBlock()
    tb.SetRevision('PCB-A8.1-E9-J2-SOLDER')
    tb.SetTitle('STM32G474 PMSM - synchronized / J2 solder pads / placement pending')
    board.BuildConnectivity()
    if sha(source) != before or (project_hash is not None and sha(project) != project_hash):
        raise ValueError('Source/project changed during transform.')
    if not pcbnew.SaveBoard(str(output), board):
        raise RuntimeError('Native SaveBoard failed.')
    result = {'stage': 'P7_J2_SOLDER', 'qualified': False, 'placementReady': False,
              'sourceSHA256': before, 'sourceUnchanged': sha(source) == before,
              'projectSHA256': project_hash, 'projectUnchanged': not project_hash or sha(project) == project_hash,
              'outputSHA256': sha(output), 'librarySHA256': sha(Path(a.library) / (name + '.kicad_mod')),
              'kicadVersion': pcbnew.GetBuildVersion(), 'beforeJ2': old_snapshot, 'afterJ2': snapshot(new),
              'otherFootprintsPreserved': len(others), 'tracks': len(board.GetTracks()), 'zones': len(board.Zones()),
              'bomExcluded': new.IsExcludedFromBOM(), 'positionFileExcluded': new.IsExcludedFromPosFiles(),
              'limitations': ['Provisional wire fit/current capacity', 'Housing strain relief required',
                              'B.Cu phase to F.Cu solder land interconnect is unrouted', 'No manufacture approval']}
    report.write_text(json.dumps(result, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    watchdog.cancel()
    print(json.dumps(result, ensure_ascii=False))


if __name__ == '__main__':
    main()
