"""Correct the archived E9 CSD18540Q5B land transcription into NEW files only.

Source: TI SLPS488B section 7.2/7.3, https://www.ti.com/lit/ds/symlink/csd18540q5b.pdf
Copper gap 1.100 is measured FROM the drain edge, not from the package origin.
Stencil reconstruction uses symmetric overall width 6.586; one resulting gap is
1.524 versus the drawing's independently rounded 1.525 (1 um rounding closure).
This is a geometry correction, never a current/thermal/manufacturing approval.

Library first:
 python correct_fet_land_pattern.py --library-input OLD.kicad_mod --library-output NEW.kicad_mod --report NEW.json
Then board (requires the independently reviewable corrected library):
 python correct_fet_land_pattern.py --input OLD.kicad_pcb --library NEW.kicad_mod --output NEW.kicad_pcb --report NEW.json
No source is overwritten; no placement, routing, rules, nets, UUIDs, or .pro edits.
"""
import argparse
import hashlib
import json
import re
from pathlib import Path

LIB_ID = "MotorDriver_Footprints:CSD18540Q5B_DNK"
PASTE_X = {-1.786: -2.757, 0.113: -0.050, 1.757: 1.594, 3.073: 2.910}


def forms(text, key):
    """Locate balanced forms, respecting escaped quotes; retains original bytes."""
    result = []
    pattern = re.compile(r'\(' + re.escape(key) + r'(?=\s)')
    for match in pattern.finditer(text):
        depth, quoted, escaped = 0, False, False
        for end in range(match.start(), len(text)):
            c = text[end]
            if quoted:
                if escaped:
                    escaped = False
                elif c == '\\':
                    escaped = True
                elif c == '"':
                    quoted = False
            elif c == '"':
                quoted = True
            elif c == '(':
                depth += 1
            elif c == ')':
                depth -= 1
                if depth == 0:
                    result.append((match.start(), end + 1, text[match.start():end + 1]))
                    break
        else:
            raise ValueError('Unbalanced ' + key)
    return result


def rewrite(text, edits):
    for start, end, replacement in sorted(edits, reverse=True):
        text = text[:start] + replacement + text[end:]
    return text


def number(value):
    return ('%.6f' % value).rstrip('0').rstrip('.')


def near(a, b):
    return abs(a - b) < 0.00001


def correct_footprint(block):
    edits, changed, copper, paste = [], [], 0, 0
    for start, end, pad in forms(block, 'pad'):
        pin = re.match(r'\(pad\s+"([^"]*)"', pad).group(1)
        at = re.search(r'(\(at\s+)([-\d.eE]+)', pad)
        old = float(at.group(2))
        new = None
        if re.search(r'\(layers\s+"[FB]\.Cu"', pad) and pin in ('1', '3'):
            if not near(old, -1.786):
                raise ValueError('Unexpected old source/gate X: ' + str(old))
            if not re.search(r'\(size\s+1\.372\s+0\.710?\s*\)', pad):
                raise ValueError('Unexpected source/gate copper dimensions')
            new, copper = -2.770, copper + 1
        elif re.search(r'\(layers\s+"[FB]\.Paste"\s*\)', pad):
            candidates = [v for k, v in PASTE_X.items() if near(k, old)]
            if len(candidates) != 1 or pin:
                raise ValueError('Unexpected stencil aperture')
            new, paste = candidates[0], paste + 1
        if new is not None:
            fixed = pad[:at.start(2)] + number(new) + pad[at.end(2):]
            edits.append((start, end, fixed))
            uid = re.search(r'\(uuid\s+"([^"]+)"\)', pad)
            changed.append({'pin': pin, 'uuid': uid.group(1) if uid else None,
                            'old_local_x_mm': old, 'new_local_x_mm': new})
    if (copper, paste) != (4, 16):
        raise ValueError('Expected exactly 4 copper and 16 paste corrections')
    courtyard_count = 0
    for key in ('fp_rect', 'fp_poly', 'fp_line'):
        for start, end, graphic in forms(block, key):
            if not re.search(r'\(layer\s+"[FB]\.CrtYd"', graphic):
                continue
            fixed, count = re.subn(r'(\((?:start|end|xy)\s+)-3\.3(?=\s)',
                                   lambda m: m.group(1) + '-3.75', graphic)
            if count:
                edits.append((start, end, fixed))
                courtyard_count += count
    if courtyard_count not in (1, 2, 4):
        raise ValueError('Unexpected courtyard shape')
    output = rewrite(block, edits)
    if re.findall(r'\(uuid\s+"([^"]+)"\)', block) != re.findall(r'\(uuid\s+"([^"]+)"\)', output):
        raise ValueError('UUID preservation failed')
    return output, {'copper_pads_changed': copper, 'paste_apertures_changed': paste,
                    'courtyard_coordinates_changed': courtyard_count, 'pad_changes': changed}


def validate_corrected_library(text):
    copper, paste = [], []
    for _, _, pad in forms(text, 'pad'):
        pin = re.match(r'\(pad\s+"([^"]*)"', pad).group(1)
        x = float(re.search(r'\(at\s+([-\d.eE]+)', pad).group(1))
        if re.search(r'\(layers\s+"F\.Cu"', pad) and pin in ('1', '3'):
            copper.append(x)
        if re.search(r'\(layers\s+"F\.Paste"\s*\)', pad):
            paste.append(x)
    if copper != [-2.770] * 4 or sorted(paste) != sorted([-2.757, -0.050, 1.594, 2.910] * 4):
        raise ValueError('Corrected library does not match audited geometry')
    if not re.search(r'\(start\s+-3\.75\s+-2\.75\)', text):
        raise ValueError('Corrected library courtyard missing')


def sha(data):
    return hashlib.sha256(data).hexdigest()


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    for name in ('input', 'library', 'output', 'library-input', 'library-output', 'report'):
        ap.add_argument('--' + name, type=Path)
    args = ap.parse_args()
    library_mode = args.library_input is not None
    src, dst = (args.library_input, args.library_output) if library_mode else (args.input, args.output)
    if src is None or dst is None or args.report is None:
        ap.error('Provide input/output paths and a new report path')
    if dst.exists() or args.report.exists() or dst.resolve() == src.resolve():
        ap.error('Outputs must be new files; refusing to overwrite')
    data = src.read_bytes()
    text = data.decode('utf-8')
    if library_mode:
        output, change = correct_footprint(text)
        validate_corrected_library(output)
        changes = {'library': change}
        unchanged_count = None
    else:
        if args.library is None:
            ap.error('Board mode requires --library with the corrected local library')
        validate_corrected_library(args.library.read_text(encoding='utf-8'))
        edits, changes, unchanged_count = [], {}, 0
        for start, end, fp in forms(text, 'footprint'):
            if not fp.startswith('(footprint "' + LIB_ID + '"'):
                unchanged_count += 1
                continue
            ref = re.search(r'\(property\s+"Reference"\s+"([^"]+)"', fp).group(1)
            if ref not in ('Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6'):
                raise ValueError('Unexpected FET reference: ' + ref)
            fixed, changes[ref] = correct_footprint(fp)
            edits.append((start, end, fixed))
        if set(changes) != {'Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6'}:
            raise ValueError('Expected Q1-Q6 exactly')
        output = rewrite(text, edits)
    output_bytes = output.encode('utf-8')
    report = {'revision': 'TI-SLPS488B-LAND-TRANSCRIPTION-CORRECTION', 'qualified': False,
              'source': str(src.resolve()), 'sourceSha256': sha(data),
              'output': str(dst.resolve()), 'outputSha256': sha(output_bytes),
              'official_source': 'https://www.ti.com/lit/ds/symlink/csd18540q5b.pdf',
              'section': '7.2 and 7.3', 'copper_gap_mm': 1.100,
              'stencil_overall_x_mm': 6.586, 'stencil_gap_rounding_difference_mm': 0.001,
              'unchanged_other_footprints': unchanged_count,
              'all_footprint_placements_preserved': True,
              'net_rules_routing_pro_unchanged': True, 'changes': changes}
    if not library_mode:
        report['corrected_library'] = str(args.library.resolve())
        report['corrected_library_sha256'] = sha(args.library.read_bytes())
    dst.parent.mkdir(parents=True, exist_ok=True)
    args.report.parent.mkdir(parents=True, exist_ok=True)
    dst.write_bytes(output_bytes)
    args.report.write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
    print(json.dumps({'outputSha256': report['outputSha256'], 'changed': list(changes),
                      'unchanged_other_footprints': unchanged_count}))


if __name__ == '__main__':
    main()
