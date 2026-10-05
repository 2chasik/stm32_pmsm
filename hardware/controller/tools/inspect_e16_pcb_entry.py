"""Read-only E16/S3 migration inventory. Run with KiCad's bundled Python.

This is an input/route invalidation audit, not a PCB synchronizer or layout gate.
"""
import argparse
import ctypes
import hashlib
import json
import os
from pathlib import Path
import threading
import xml.etree.ElementTree as ET


def digest(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--repo', required=True)
    ap.add_argument('--output', required=True)
    args = ap.parse_args()
    repo, out = Path(args.repo), Path(args.output)
    if out.exists():
        raise ValueError('Use a new output; preserve previous audit evidence.')
    source = repo / 'hardware/controller/verification/s3/candidate11/stm32G474.kicad_pcb'
    netlist = repo / 'hardware/controller/verification/e16/native/netlist.xml'
    before = digest(source)
    xml_bytes = netlist.read_bytes()
    if b'<!DOCTYPE' in xml_bytes or b'<!ENTITY' in xml_bytes:
        raise ValueError('DTD/entities are not accepted')
    root = ET.fromstring(xml_bytes)
    if root.tag != 'export' or root.attrib.get('version') != 'E':
        raise ValueError('Expected KiCad native XML E')
    aliases = {'Net-(U4-I/PWM)': 'Net-(U4-I{slash}PWM)',
               'unconnected-(U4-W/PWM-Pad8)': 'unconnected-(U4-W{slash}PWM-Pad8)'}
    nodes = {}
    nets = {}
    for n in root.findall('./nets/net'):
        name = aliases.get(n.attrib['name'], n.attrib['name'])
        nets[name] = []
        for p in n.findall('node'):
            key = (p.attrib['ref'], p.attrib['pin'])
            if key in nodes:
                raise ValueError('Duplicate node')
            nodes[key] = name
            nets[name].append('.'.join(key))
    components = {c.attrib['ref']: c for c in root.findall('./components/comp')}
    if os.name == 'nt':
        ctypes.windll.kernel32.SetErrorMode(0x8003)
    watchdog = threading.Timer(45, lambda: os._exit(124))
    watchdog.daemon = True
    watchdog.start()
    import pcbnew
    board = pcbnew.LoadBoard(str(source))
    fps = {f.GetReference(): f for f in board.GetFootprints()}
    changes, pad_changes, missing = [], [], []
    for ref, comp in components.items():
        if ref not in fps:
            missing.append({'ref': ref, 'value': comp.findtext('value'), 'footprint': comp.findtext('footprint')})
            continue
        f = fps[ref]
        if f.GetFPIDAsString() != comp.findtext('footprint') or f.GetValue() != comp.findtext('value'):
            changes.append({'ref': ref, 'oldFootprint': f.GetFPIDAsString(), 'newFootprint': comp.findtext('footprint'),
                            'oldValue': f.GetValue(), 'newValue': comp.findtext('value')})
        for p in f.Pads():
            key = (ref, p.GetNumber())
            if key in nodes and p.GetNetname() != nodes[key]:
                pad_changes.append({'ref': ref, 'pad': key[1], 'uuid': p.m_Uuid.AsString(),
                                    'oldNet': p.GetNetname(), 'newNet': nodes[key]})
    invalid_nets = sorted({p['oldNet'] for p in pad_changes})
    copper_by_net = {}
    for t in board.GetTracks():
        d = copper_by_net.setdefault(t.GetNetname(), {'segments': 0, 'vias': 0, 'lengthMm': 0.0})
        d['vias' if isinstance(t, pcbnew.PCB_VIA) else 'segments'] += 1
        if not isinstance(t, pcbnew.PCB_VIA):
            d['lengthMm'] += pcbnew.ToMM(t.GetLength())
    geometry = []
    for ref, f in sorted(fps.items()):
        geometry.append({'ref': ref, 'x': pcbnew.ToMM(f.GetPosition().x), 'y': pcbnew.ToMM(f.GetPosition().y),
                         'angle': f.GetOrientationDegrees(), 'side': board.GetLayerName(f.GetLayer()),
                         'footprint': f.GetFPIDAsString()})
    result = {'schemaVersion': 1, 'sourceSha256': before, 'netlistSha256': digest(netlist),
              'sourceUnchanged': digest(source) == before, 'pcbEdited': False,
              'counts': {'oldFootprints': len(fps), 'e16Components': len(components), 'e16Nets': len(nets),
                         'addedFootprints': len(missing), 'physicalPadNetChanges': len(pad_changes),
                         'footprintReplacements': sum(c['oldFootprint'] != c['newFootprint'] for c in changes),
                         'tracksIncludingVias': len(board.GetTracks()), 'zones': len(board.Zones())},
              'addedParts': missing, 'changedParts': changes, 'padNetChanges': pad_changes,
              'unsafeToBlindlyKeepOldCopperOnNets': invalid_nets,
              'affectedCopper': {n: copper_by_net.get(n, {}) for n in invalid_nets},
              'placement': geometry,
              'extraRefs': sorted(set(fps) - set(components) - {'H1', 'H2', 'H3', 'H4'}),
              'gates': {'physicalInputs': 'pending', 'synchronization': 'not executed',
                        'placement': 'not executed', 'criticalRoutes': 'not executed',
                        'autorouting': 'not executed'}}
    if not result['sourceUnchanged']:
        raise RuntimeError('Source changed during read-only audit')
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(result, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    watchdog.cancel()
    print(json.dumps({'counts': result['counts'], 'changedParts': changes, 'affectedCopper': result['affectedCopper'],
                      'sourceUnchanged': result['sourceUnchanged'], 'output': str(out)}, ensure_ascii=False))


if __name__ == '__main__':
    main()
