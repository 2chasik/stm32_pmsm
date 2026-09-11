"""Authorized J1-only transformation to five PTH wire-solder holes.
Uses KiCad native pcbnew; saves NEW outputs only. No source settings/routing edits.
"""
import argparse
import ctypes
import hashlib
import json
import math
import os
from pathlib import Path
import re
import threading

NAME = 'SWD_SolderHoles_1x05_P2.54mm_D1.0mm_Pad2.0mm'
FPID = 'MotorDriver_Footprints:' + NAME
VALUE = 'SWD_SOLDER_HOLES_5P'
DESCRIPTION = ('Five plated PCB wire-solder holes only; no installed connector. '
               '1=3V3 VTref,2=SWDIO,3=SWCLK,4=NRST,5=GND. '
               'Nominal drill 1.0 mm, copper 2.0 mm, pitch 2.54 mm. '
               'No paste/BOM/position item; verify actual wire fit and housing strain relief.')
EXPECTED_NETS = {'1': '+3.3V', '2': '/SWDIO', '3': '/SWCLK', '4': '/NRST', '5': 'GND'}


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def root_children(text):
    depth, start, quoted, escape = 0, None, False, False
    for i, c in enumerate(text):
        if quoted:
            if escape:
                escape = False
            elif c == '\\':
                escape = True
            elif c == '"':
                quoted = False
            continue
        if c == '"':
            quoted = True
        elif c == '(':
            depth += 1
            if depth == 2:
                start = i
        elif c == ')':
            if depth == 2:
                yield start, i + 1
            depth -= 1


def update_schematic(source, output):
    source, output = Path(source), Path(output)
    if output.exists() or source.resolve() == output.resolve():
        raise ValueError('Schematic output must be new.')
    with source.open('r', encoding='utf-8', newline='') as stream:
        raw = stream.read()
    blocks = [(s, e) for s, e in root_children(raw)
              if re.match(r'\(symbol\s', raw[s:e]) and '(property "Reference" "J1"' in raw[s:e]]
    if len(blocks) != 1:
        raise ValueError('Expected exactly one native top-level J1 schematic instance.')
    start, end = blocks[0]
    before = raw[start:end]
    after = before
    fields = {'Value': VALUE, 'Footprint': FPID, 'Datasheet': '', 'Description': DESCRIPTION}
    delta = {}
    for key, value in fields.items():
        expression = re.compile(r'(\(property "' + re.escape(key) + r'" )"((?:\\.|[^"\\])*)"')
        matches = list(expression.finditer(after))
        if len(matches) != 1:
            raise ValueError('Unexpected J1 field count: ' + key)
        delta[key] = {'before': matches[0].group(2), 'after': value}
        after = expression.sub(lambda m: m.group(1) + json.dumps(value, ensure_ascii=False), after, count=1)
    attributes = {}
    for key in ('in_bom', 'in_pos_files'):
        expression = re.compile(r'\(' + key + r' (yes|no)\)')
        matches = expression.findall(after)
        if len(matches) != 1:
            raise ValueError('Unexpected J1 attribute count: ' + key)
        attributes[key] = {'before': matches[0], 'after': 'no'}
        after = expression.sub('(' + key + ' no)', after, count=1)
    custom_fields = re.findall(r'\(property "([^"\\]+)"', before)
    purchasing = [f for f in custom_fields if re.search(r'lcsc|mpn|manufacturer|supplier|part.?number|mouser|digikey', f, re.I)]
    if purchasing:
        raise ValueError('Review and explicitly clear purchasing fields first: ' + ','.join(purchasing))
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open('w', encoding='utf-8', newline='') as stream:
        stream.write(raw[:start] + after + raw[end:])
    return {'source': str(source), 'output': str(output), 'sourceSha256': sha(source),
            'outputSha256': sha(output), 'fields': delta, 'attributes': attributes,
            'unchanged': ['lib_id', 'Reference', 'symbol UUID', 'pin UUIDs', 'net topology',
                          'on_board yes', 'dnp no', 'all other symbols and wires'],
            'purchasingFieldsPresent': purchasing, 'outsideJ1InstanceTextPreserved': True}


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    for key in ('source', 'output', 'report', 'library', 'expected-source-sha256'):
        ap.add_argument('--' + key, required=True)
    ap.add_argument('--x', type=float, default=111.35)
    ap.add_argument('--y', type=float, default=75.05)
    ap.add_argument('--angle', type=float, default=156)
    ap.add_argument('--schematic-source')
    ap.add_argument('--schematic-output')
    a = ap.parse_args()
    source, output, report = map(Path, (a.source, a.output, a.report))
    if output.exists() or report.exists() or source.resolve() == output.resolve():
        raise ValueError('PCB and report outputs must be new.')
    before_hash = sha(source)
    if before_hash != a.expected_source_sha256.lower():
        raise ValueError('Source SHA256 mismatch.')
    if bool(a.schematic_source) != bool(a.schematic_output):
        raise ValueError('Provide both schematic source/output or neither.')
    if a.schematic_output and Path(a.schematic_output).exists():
        raise ValueError('Schematic output already exists.')
    project = source.with_suffix('.kicad_pro')
    project_hash = sha(project) if project.exists() else None
    if os.name == 'nt':
        ctypes.windll.kernel32.SetErrorMode(0x8003)
    watchdog = threading.Timer(45, lambda: os._exit(124))
    watchdog.daemon = True
    watchdog.start()
    import pcbnew as p
    board = p.LoadBoard(str(source))
    if len(board.GetTracks()) or len(board.Zones()):
        raise ValueError('This transformation is authorized only for the unrouted candidate.')
    def xy(v):
        return [v.x, v.y]
    def snapshot(f):
        return {'ref': f.GetReference(), 'value': f.GetValue(), 'id': f.GetFPIDAsString(),
                'uuid': f.m_Uuid.AsString(), 'path': f.GetPath().AsString(), 'at': xy(f.GetPosition()),
                'angle': f.GetOrientationDegrees(), 'layer': int(f.GetLayer()),
                'dnp': f.IsDNP(), 'excludedBOM': f.IsExcludedFromBOM(), 'excludedPos': f.IsExcludedFromPosFiles(),
                'pads': [{'n': q.GetNumber(), 'net': q.GetNetname(), 'uuid': q.m_Uuid.AsString(),
                          'at': xy(q.GetPosition()), 'size': xy(q.GetSize()), 'drill': xy(q.GetDrillSize()),
                          'angle': q.GetOrientationDegrees(), 'shape': int(q.GetShape()),
                          'attribute': int(q.GetAttribute()), 'layers': list(q.GetLayerSet().Seq()),
                          'pinFunction': q.GetPinFunction(), 'pinType': q.GetPinType()} for q in f.Pads()]}
    fps = {f.GetReference(): f for f in board.GetFootprints()}
    old = fps['J1']
    if old.GetFPIDAsString() != 'Connector_JST:JST_SH_SM05B-SRSS-TB_1x05-1MP_P1.00mm_Horizontal':
        raise ValueError('Unexpected J1 source implementation; refusing repeat conversion.')
    old_pads = {q.GetNumber(): q for q in old.Pads() if q.GetNumber() in EXPECTED_NETS}
    if {n: q.GetNetname() for n, q in old_pads.items()} != EXPECTED_NETS:
        raise ValueError('SWD pad-net contract mismatch.')
    unchanged = {r: snapshot(f) for r, f in fps.items() if r != 'J1'}
    before_j1 = snapshot(old)
    new = p.FootprintLoad(a.library, NAME)
    if new is None:
        raise ValueError('Cannot load new local footprint.')
    new.m_Uuid.Clone(old.m_Uuid)
    new.SetFPIDAsString(FPID)
    new.SetReference('J1')
    new.SetValue(VALUE)
    new.SetPath(old.GetPath())
    new.SetSheetname(old.GetSheetname())
    new.SetSheetfile(old.GetSheetfile())
    new.SetDNP(False)
    new.SetExcludedFromBOM(True)
    new.SetExcludedFromPosFiles(True)
    for key, value in {'Datasheet': '', 'Description': DESCRIPTION}.items():
        new.SetField(key, value)
        new.GetField(key).SetVisible(False)
    new.Value().SetVisible(False)
    new.SetPosition(p.VECTOR2I(p.FromMM(a.x), p.FromMM(a.y)))
    new.SetOrientationDegrees(a.angle)
    for q in new.Pads():
        prev = old_pads[q.GetNumber()]
        q.m_Uuid.Clone(prev.m_Uuid)
        q.SetNet(prev.GetNet())
        q.SetPinFunction(prev.GetPinFunction())
        q.SetPinType(prev.GetPinType())
    board.Remove(old)
    board.Add(new)
    if unchanged != {f.GetReference(): snapshot(f) for f in board.GetFootprints() if f.GetReference() != 'J1'}:
        raise ValueError('Other footprint mutation detected.')
    if len(new.Pads()) != 5 or len(new.Models()) != 0:
        raise ValueError('Unexpected pads or 3D model on hole feature.')
    for q in new.Pads():
        if q.GetAttribute() != p.PAD_ATTRIB_PTH or q.IsOnLayer(p.F_Paste) or q.IsOnLayer(p.B_Paste):
            raise ValueError('Expected plated holes and no paste.')
        if not q.IsOnLayer(p.F_Cu) or not q.IsOnLayer(p.B_Cu):
            raise ValueError('PTH must appear on both copper faces.')
    board.BuildConnectivity()
    output.parent.mkdir(parents=True, exist_ok=True)
    if not p.SaveBoard(str(output), board):
        raise RuntimeError('Native board save failed.')
    schematic_delta = update_schematic(a.schematic_source, a.schematic_output) if a.schematic_source else None
    pads_mm = [{'n': q.GetNumber(), 'net': q.GetNetname(), 'x': p.ToMM(q.GetPosition().x),
                'y': p.ToMM(q.GetPosition().y), 'radialCopperToEdge': 29.5 - math.hypot(p.ToMM(q.GetPosition().x)-100, p.ToMM(q.GetPosition().y)-100) - 1.0}
               for q in new.Pads()]
    if sha(source) != before_hash or (project_hash is not None and sha(project) != project_hash):
        raise ValueError('Source or project changed during transform.')
    result = {'stage': 'J1_PTH_SOLDER_HOLES_CANDIDATE', 'qualified': False,
              'source': str(source), 'sourceSha256': before_hash, 'sourceUnchanged': sha(source) == before_hash,
              'projectSha256': project_hash, 'projectUnchanged': project_hash is None or sha(project) == project_hash,
              'output': str(output), 'outputSha256': sha(output), 'kicadVersion': p.GetBuildVersion(),
              'library': str(Path(a.library)/(NAME+'.kicad_mod')), 'librarySha256': sha(Path(a.library)/(NAME+'.kicad_mod')),
              'beforeJ1': before_j1, 'afterJ1': snapshot(new), 'otherFootprintsPreserved': len(unchanged),
              'footprintUuidPreserved': before_j1['uuid'] == new.m_Uuid.AsString(),
              'numberedPadUuidsPreserved': all(old_pads[q.GetNumber()].m_Uuid.AsString() == q.m_Uuid.AsString() for q in new.Pads()),
              'authorizedGeometry': {'drillMm': 1.0, 'padMm': 2.0, 'pitchMm': 2.54, 'annulusMm': .5,
                                     'copperEnvelopeLocalMm': [12.16, 2.0], 'courtyardEnvelopeLocalMm': [12.76, 2.6],
                                     'centerMm': [a.x, a.y], 'angleDeg': a.angle, 'copperFaces': ['F.Cu','B.Cu'],
                                     'innerCopperLayers': True, 'paste': False, 'MP': False, 'body': False, 'models': 0},
              'silkLegend': {'1 VT': '+3.3V voltage reference (VTref)', '2 IO': '/SWDIO',
                             '3 CK': '/SWCLK', '4 RST': '/NRST', '5 G': 'GND (G silk abbreviation)'},
              'schematicDelta': schematic_delta, 'padsMm': pads_mm,
              'tracks': len(board.GetTracks()), 'zones': len(board.Zones()),
              'conditionalOn': ['If using NE placement, C22/L1/C20 must move out before integration.',
                                'Merged candidate native DRC/ERC/parity and both-face geometry review.',
                                'Actual wire fit, solder height and housing strain relief; no motor arming or fabrication approval.']}
    report.parent.mkdir(parents=True, exist_ok=True)
    report.write_text(json.dumps(result, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    watchdog.cancel()
    print(json.dumps({'output':str(output),'report':str(report),'sha256':sha(output),'otherFootprintsPreserved':len(unchanged),'pads':pads_mm},ensure_ascii=False))


if __name__ == '__main__':
    main()
