"""Create a NEW E16 PCB project from immutable S3-11 and native E16 XML.

Retain geometry only on nets whose old physical endpoints map unambiguously.
Split nets and nets touching replaced footprints lose old copper conservatively.
Missing parts are staged outside the board, explicitly NOT a placement pass.
"""
import argparse
import ctypes
import hashlib
import json
import os
from pathlib import Path
import shutil
import threading
import xml.etree.ElementTree as ET

ALIASES = {'Net-(U4-I/PWM)': 'Net-(U4-I{slash}PWM)',
           'unconnected-(U4-W/PWM-Pad8)': 'unconnected-(U4-W{slash}PWM-Pad8)'}


def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--repo', required=True)
    ap.add_argument('--library-root', required=True)
    ap.add_argument('--output', required=True)
    ap.add_argument('--expected-source-sha256', required=True)
    a = ap.parse_args()
    repo, out, libroot = Path(a.repo), Path(a.output), Path(a.library_root)
    source_dir = repo / 'hardware/controller/verification/s3/candidate11'
    schematic_dir = repo / 'hardware/controller/verification/e16/candidate'
    xml = repo / 'hardware/controller/verification/e16/native/netlist.xml'
    source = source_dir / 'stm32G474.kicad_pcb'
    classes = repo / 'hardware/controller/verification/pcb_rules_2026-09-19/inputs_2026-09-20/netclasses.json'
    protected = {str(p): sha(p) for d in (source_dir, schematic_dir) for p in d.rglob('*') if p.is_file()}
    protected[str(xml)] = sha(xml)
    protected[str(classes)] = sha(classes)
    if sha(source) != a.expected_source_sha256 or out.exists():
        raise ValueError('Source hash must match; output must be a NEW directory')
    raw = xml.read_bytes()
    if b'<!DOCTYPE' in raw or b'<!ENTITY' in raw:
        raise ValueError('DTD/entities prohibited')
    root = ET.fromstring(raw)
    if root.tag != 'export' or root.attrib.get('version') != 'E':
        raise ValueError('Expected native XML E')
    comps = {c.attrib['ref']: c for c in root.findall('./components/comp')}
    nodes = {}
    for n in root.findall('./nets/net'):
        for p in n.findall('node'):
            key = (p.attrib['ref'], p.attrib['pin'])
            if key in nodes:
                raise ValueError('Duplicate node')
            nodes[key] = (ALIASES.get(n.attrib['name'], n.attrib['name']), p.attrib.get('pinfunction', ''), p.attrib.get('pintype', ''))
    if os.name == 'nt':
        ctypes.windll.kernel32.SetErrorMode(0x8003)
    timer = threading.Timer(45, lambda: os._exit(124))
    timer.daemon = True
    timer.start()
    import pcbnew as p
    board = p.LoadBoard(str(source))
    if len(board.Zones()):
        raise ValueError('Expected zone-free S3 input')
    fps = {f.GetReference(): f for f in board.GetFootprints()}
    if len(fps) != len(list(board.GetFootprints())) or set(fps) - set(comps) != {'H1', 'H2', 'H3', 'H4'}:
        raise ValueError('Unexpected references')
    old_placements = {r: (f.GetPosition().x, f.GetPosition().y, f.GetOrientationDegrees(), int(f.GetLayer())) for r, f in fps.items()}
    netmap, changed_geometry, invalidate = {}, [], set()
    for ref, f in fps.items():
        replaced = ref in comps and f.GetFPIDAsString() != comps[ref].findtext('footprint')
        if replaced:
            changed_geometry.append(ref)
        for pad in f.Pads():
            key = (ref, pad.GetNumber())
            if key in nodes:
                netmap.setdefault(pad.GetNetname(), set()).add(nodes[key][0])
                if replaced:
                    invalidate.add(pad.GetNetname())
    invalidate.update(n for n, dest in netmap.items() if len(dest) != 1)
    # Do not guess the identity of orphan copper without a pad-supported mapping.
    invalidate.update(t.GetNetname() for t in board.GetTracks() if t.GetNetname() not in netmap)
    removed, kept = [], []
    nets = dict(board.GetNetsByName())
    for name, _, _ in nodes.values():
        if name not in nets:
            net = p.NETINFO_ITEM(board, name)
            board.Add(net)
            nets[name] = net
    for t in list(board.GetTracks()):
        old = t.GetNetname()
        row = {'uuid': t.m_Uuid.AsString(), 'net': old, 'layer': board.GetLayerName(t.GetLayer()),
               'start': [t.GetStart().x, t.GetStart().y], 'end': [t.GetEnd().x, t.GetEnd().y],
               'widthNm': t.GetWidth(p.F_Cu) if isinstance(t, p.PCB_VIA) else t.GetWidth(),
               'via': isinstance(t, p.PCB_VIA)}
        if old in invalidate:
            row['reason'] = 'split net, replaced footprint endpoint, or unmapped copper'
            removed.append(row)
            board.Remove(t)
        else:
            name = next(iter(netmap[old]))
            t.SetNet(nets[name])
            row['newNet'] = name
            kept.append(row)
    added, library_hashes = [], []
    for ref, c in comps.items():
        fpid = c.findtext('footprint')
        lib, name = fpid.split(':', 1)
        libdir = schematic_dir / (lib + '.pretty') if lib == 'MotorDriver_Footprints' else libroot / (lib + '.pretty')
        file = libdir / (name + '.kicad_mod')
        if not file.is_file():
            raise ValueError('Missing footprint: ' + str(file))
        library_hashes.append({'ref': ref, 'footprint': fpid, 'sha256': sha(file)})
        if ref not in fps or ref in changed_geometry:
            old = fps.get(ref)
            f = p.FootprintLoad(str(libdir), name)
            if f is None:
                raise RuntimeError('FootprintLoad failed')
            board.Add(f)
            f.SetReference(ref)
            if old:
                f.SetPosition(old.GetPosition())
                if old.GetLayer() == p.B_Cu:
                    f.Flip(f.GetPosition(), False)
                f.SetOrientationDegrees(old.GetOrientationDegrees())
                # Replaced footprint receives a new UUID; unchanged objects retain theirs.
                board.Remove(old)
            else:
                f.SetPosition(p.VECTOR2I(p.FromMM(145 + len(added) % 8 * 12), p.FromMM(70 + len(added) // 8 * 10)))
                added.append(ref)
            fps[ref] = f
        f = fps[ref]
        f.SetFPIDAsString(fpid)
        f.SetValue(c.findtext('value') or '')
        props = {x.attrib['name']: x.attrib.get('value', '') for x in c.findall('property')}
        f.SetDNP('dnp' in props)
        f.SetExcludedFromBOM('exclude_from_bom' in props or ref in ('J1', 'J2'))
        f.SetExcludedFromPosFiles('exclude_from_pos_files' in props or ref in ('J1', 'J2'))
        f.SetSheetname(props.get('Sheetname', ''))
        f.SetSheetfile(props.get('Sheetfile', ''))
        f.SetPath(p.KIID_PATH(c.find('sheetpath').attrib['tstamps'] + c.findtext('tstamps')))
        for key, val in [('Datasheet', c.findtext('datasheet') or ''), ('Description', c.findtext('description') or '')]:
            f.SetField(key, val)
            f.GetField(key).SetVisible(False)
        for field in c.findall('./fields/field'):
            key = field.attrib['name']
            if key not in ('Reference', 'Value', 'Footprint', 'Datasheet', 'Description'):
                f.SetField(key, field.text or '')
                f.GetField(key).SetVisible(False)
        f.Reference().SetVisible(True)
        f.Value().SetVisible(False)
        expected = {pin for r, pin in nodes if r == ref}
        actual = {pad.GetNumber() for pad in f.Pads()} - {'', 'MP'}
        if expected != actual:
            raise ValueError('Pin-set mismatch: ' + ref + repr((expected, actual)))
        for pad in f.Pads():
            key = (ref, pad.GetNumber())
            if key in nodes:
                name, function, kind = nodes[key]
                pad.SetNet(nets[name])
                pad.SetPinFunction(function)
                pad.SetPinType(kind)
            elif pad.GetNetCode():
                raise ValueError('Unexpected mechanical pad net')
    for ref, state in old_placements.items():
        f = fps[ref]
        if state != (f.GetPosition().x, f.GetPosition().y, f.GetOrientationDegrees(), int(f.GetLayer())):
            raise ValueError('Unrequested placement change: ' + ref)
    board.GetTitleBlock().SetRevision('E16-PCB-SYNC-01')
    board.GetTitleBlock().SetTitle('E16 synchronized input - placement and routing pending')
    board.GetTitleBlock().SetComment(0, '54 new parts staged outside outline; not for fabrication')
    board.BuildConnectivity()
    out.mkdir(parents=True)
    for f in schematic_dir.iterdir():
        if f.is_dir() and f.name.endswith('.pretty'):
            shutil.copytree(f, out / f.name)
        elif f.is_file() and (f.suffix in ('.kicad_sch', '.kicad_pro', '.kicad_dru', '.kicad_sym') or f.name in ('fp-lib-table', 'sym-lib-table')):
            shutil.copy2(f, out / f.name)
    pro = json.loads((out / 'stm32G474.kicad_pro').read_text(encoding='utf-8'))
    contract = json.loads(classes.read_text(encoding='utf-8'))
    pro['net_settings']['classes'] = contract['classes']
    pro['net_settings']['netclass_assignments'] = {ALIASES.get(n['name'], n['name']): [n['netclass']] for n in contract['assignments']}
    pro['net_settings']['netclass_patterns'] = []
    (out / 'stm32G474.kicad_pro').write_text(json.dumps(pro, indent=2) + '\n', encoding='utf-8')
    output = out / 'stm32G474.kicad_pcb'
    if not p.SaveBoard(str(output), board):
        raise RuntimeError('Save failed')
    check = p.LoadBoard(str(output))
    mismatches, checked = [], 0
    for f in check.GetFootprints():
        if f.GetReference() in comps:
            for pad in f.Pads():
                key = (f.GetReference(), pad.GetNumber())
                if key in nodes:
                    checked += 1
                    if pad.GetNetname() != nodes[key][0]:
                        mismatches.append('.'.join(key))
    if mismatches or len(check.GetFootprints()) != 172:
        raise ValueError('Reloaded native pin/part check failed: ' + repr(mismatches))
    if any(sha(Path(file)) != value for file, value in protected.items()):
        raise ValueError('Protected source changed')
    report = {'schemaVersion': 1, 'sourceSha256': sha(source), 'netlistSha256': sha(xml), 'outputSha256': sha(output),
              'sourceTreesUnchanged': True, 'footprints': len(check.GetFootprints()), 'physicalPadsChecked': checked,
              'pinNetMismatches': mismatches, 'addedRefs': added, 'replacedFootprints': changed_geometry,
              'netAliases': ALIASES, 'oldNetToNewNet': {k: sorted(v) for k, v in sorted(netmap.items())},
              'invalidatedOldNets': sorted(invalidate), 'removedCopper': removed, 'retainedCopper': kept,
              'libraryHashes': library_hashes, 'sourceHashes': protected,
              'projectClasses': len(contract['classes']), 'projectAssignments': len(contract['assignments']),
              'placementPassed': False, 'routingPassed': False, 'nativeDrcRun': False, 'autorouterRun': False}
    (out.parent / (out.name + '-sync.json')).write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
    timer.cancel()
    print(json.dumps({'footprints': report['footprints'], 'padsChecked': checked, 'added': len(added),
                      'replaced': changed_geometry, 'copperRetained': len(kept), 'copperRemoved': len(removed), 'output': str(output)}))


if __name__ == '__main__':
    main()
