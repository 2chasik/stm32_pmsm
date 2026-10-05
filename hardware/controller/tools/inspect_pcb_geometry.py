"""Native pad/courtyard inventory and compact orthographic SVG for placement review.

The SVG uses AABB courtyards and actual native pad bounds. It is a placement
diagnostic, not a replacement for KiCad's shape-exact DRC or a 3D assembly model.
"""
import argparse
import ctypes
import html
import json
import os
from pathlib import Path
import threading


def main():
    a = argparse.ArgumentParser(description=__doc__)
    a.add_argument('--board', required=True)
    a.add_argument('--output', required=True)
    opts = a.parse_args()
    out = Path(opts.output)
    if out.exists():
        raise ValueError('Use a new report directory')
    if os.name == 'nt':
        ctypes.windll.kernel32.SetErrorMode(0x8003)
    timer = threading.Timer(45, lambda: os._exit(124))
    timer.daemon = True
    timer.start()
    import pcbnew as p
    b = p.LoadBoard(opts.board)
    def mm(x):
        return round(p.ToMM(x), 6)
    def box(r):
        return [mm(r.GetX()), mm(r.GetY()), mm(r.GetRight()), mm(r.GetBottom())]
    rows = []
    for f in b.GetFootprints():
        side = b.GetLayerName(f.GetLayer())
        cb = [box(g.GetBoundingBox()) for g in f.GraphicalItems() if g.GetLayer() in (p.F_CrtYd, p.B_CrtYd)]
        bbox = [min(x[0] for x in cb), min(x[1] for x in cb), max(x[2] for x in cb), max(x[3] for x in cb)] if cb else box(f.GetBoundingBox(False, False))
        pads = [{'pin': q.GetNumber(), 'net': q.GetNetname(), 'x': mm(q.GetPosition().x), 'y': mm(q.GetPosition().y),
                 'bbox': box(q.GetBoundingBox()), 'fcu': q.IsOnLayer(p.F_Cu), 'bcu': q.IsOnLayer(p.B_Cu)} for q in f.Pads()]
        rows.append({'ref': f.GetReference(), 'side': side, 'x': mm(f.GetPosition().x), 'y': mm(f.GetPosition().y),
                     'angle': f.GetOrientationDegrees(), 'courtyard': bbox, 'pads': pads})
    overlaps = []
    for i, x in enumerate(rows):
        for y in rows[i+1:]:
            if x['side'] != y['side']:
                continue
            a, c = x['courtyard'], y['courtyard']
            if min(a[2],c[2])-max(a[0],c[0]) > 0.04 and min(a[3],c[3])-max(a[1],c[1]) > 0.04:
                overlaps.append([x['ref'],y['ref']])
    out.mkdir(parents=True)
    (out / 'geometry.json').write_text(json.dumps({'footprints': rows, 'courtyardAabbOverlaps': overlaps}, indent=2), encoding='utf-8')
    for side, key in [('F.Cu','fcu'),('B.Cu','bcu')]:
        parts = ['<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="1200" viewBox="74 68 58 64">',
                 '<rect x="74" y="68" width="58" height="64" fill="#0f172a"/>',
                 '<circle cx="100" cy="100" r="29.5" fill="#1e293b" stroke="#cbd5e1" stroke-width=".15"/>',
                 '<rect x="70" y="70" width="7.5" height="60" fill="#0f172a"/>',
                 '<path d="M77.5 80.9212V119.0788" stroke="#cbd5e1" stroke-width=".15"/>',
                 f'<text x="78" y="70" font-family="sans-serif" font-size="1.4" fill="white">{side} / F-view coordinates</text>',
                 '<rect x="94" y="94" width="12" height="12" fill="none" stroke="#e879f9" stroke-width=".15" stroke-dasharray=".5 .4"/>']
        for row in rows:
            if row['x'] > 133:
                continue
            if row['ref'].startswith('H'):
                parts.append(f'<circle cx="{row["x"]}" cy="{row["y"]}" r="4" fill="none" stroke="#fca5a5" stroke-width=".1"/>')
            if row['side'] == side:
                x,y,xx,yy = row['courtyard']
                parts.append(f'<rect x="{x}" y="{y}" width="{xx-x}" height="{yy-y}" fill="#334155" fill-opacity=".8" stroke="#67e8f9" stroke-width=".06"/>')
            for pad in row['pads']:
                if not pad[key]:
                    continue
                x,y,xx,yy = pad['bbox']
                parts.append(f'<rect x="{x}" y="{y}" width="{xx-x}" height="{yy-y}" fill="#eab308" fill-opacity=".65"/>')
            if row['side'] == side:
                parts.append(f'<text x="{row["x"]}" y="{row["y"]+.25}" text-anchor="middle" font-family="sans-serif" font-size=".8" fill="white">{html.escape(row["ref"])}</text>')
        parts.append('</svg>')
        (out / (side.replace('.','_')+'.svg')).write_text('\n'.join(parts), encoding='utf-8')
    timer.cancel()
    print(json.dumps({'parts': len(rows), 'aabbOverlaps': overlaps, 'output': str(out)}))


if __name__ == '__main__':
    main()
