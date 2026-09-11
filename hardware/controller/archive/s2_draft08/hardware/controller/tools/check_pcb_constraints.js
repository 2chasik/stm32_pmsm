// Read-only P6/P7 mechanical / schematic-to-PCB prerequisite audit.
// This is NOT KiCad DRC, a routed-loop measurement, MCAD clearance, or fabrication approval.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert');
const { parse, children, analyze } = require('./schematic_static.js');
const child = (a, k) => children(a, k)[0];
const value = (a, k) => child(a, k)?.[1];
const prop = (a, k) => children(a, 'property').find(x => x[1] === k)?.[2];
const xy = (a, k) => child(a, k)?.slice(1, 3).map(Number);
const unique = a => [...new Set(a)].sort();
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const near = (a, b, t = 0.00001) => Math.abs(a - b) <= t;
const hash = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const canonicalFootprint = id => id?.split(':').at(-1);
const physical = m => [...m.components.values()].filter(s => !s.ref.startsWith('#'));
const defaultLibraryRoot = () => process.env.KICAD10_FOOTPRINT_DIR || 'D:/Program Files/KiCad/10.0/share/kicad/footprints';
const J2_LEGACY_NAME = 'AMASS_MR60PW-M_1x03_Horizontal';
const J2_SOLDER_NAME = 'Motor_UVW_SolderPads_3x_4x5mm_P5.5mm';
function footprintFile(dir, id, root = defaultLibraryRoot()) {
  if (typeof id !== 'string' || id.split(':').length !== 2) return null;
  const [library, name] = id.split(':');
  if (!library || !name || /[\\/]/.test(library + name) || library === '..' || name === '..') return null;
  return path.join(library === 'MotorDriver_Footprints' ? dir : root, library + '.pretty', name + '.kicad_mod');
}

function circumcircle(a, b, c) {
  const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
  if (Math.abs(d) < 1e-12) throw Error('Degenerate outline arc');
  const q = p => p[0] ** 2 + p[1] ** 2;
  const center = [(q(a) * (b[1] - c[1]) + q(b) * (c[1] - a[1]) + q(c) * (a[1] - b[1])) / d,
    (q(a) * (c[0] - b[0]) + q(b) * (a[0] - c[0]) + q(c) * (b[0] - a[0])) / d];
  return { center, radius: distance(center, a) };
}

function readDxf(text) {
  const lines = text.replace(/^\uFEFF/, '').trim().split(/\r?\n/).map(s => s.trim());
  if (lines.length % 2) throw Error('Odd DXF group-code/value count');
  const pairs = []; for (let i = 0; i < lines.length; i += 2) pairs.push([lines[i], lines[i + 1]]);
  const units = pairs.findIndex(p => p[0] === '9' && p[1] === '$INSUNITS');
  const entities = []; let section = null, entity;
  for (let i = 0; i < pairs.length; i++) {
    const [code, v] = pairs[i];
    if (code === '0' && v === 'SECTION') section = pairs[i + 1]?.[1];
    if (code === '0' && v === 'ENDSEC') { if (entity) entities.push(entity); entity = null; section = null; }
    if (section !== 'ENTITIES') continue;
    if (code === '0') { if (entity) entities.push(entity); entity = { type: v, groups: [] }; }
    else if (entity) entity.groups.push([code, v]);
  }
  const get = (e, k) => Number(e.groups.find(p => p[0] === k)?.[1]);
  const polys = entities.filter(e => e.type === 'LWPOLYLINE');
  if (polys.length !== 1) throw Error('Expected one Rev-B LWPOLYLINE');
  const poly = polys[0], vertices = []; let vertex;
  for (const [code, v] of poly.groups) {
    if (code === '10') { vertex = { x: +v, y: NaN, bulge: 0 }; vertices.push(vertex); }
    else if (code === '20' && vertex) vertex.y = +v;
    else if (code === '42' && vertex) vertex.bulge = +v;
  }
  if (vertices.length !== 2 || !vertices[0].bulge || vertices[1].bulge) throw Error('Unsupported outline polyline');
  const a = vertices[0], b = vertices[1], chord = distance([a.x, a.y], [b.x, b.y]);
  const h = chord * (1 - a.bulge ** 2) / (4 * a.bulge);
  const center = [(a.x + b.x) / 2 - (b.y - a.y) / chord * h, (a.y + b.y) / 2 + (b.x - a.x) / chord * h];
  return { unitsCode: units >= 0 ? +pairs[units + 1][1] : null, closed: (get(poly, '70') & 1) === 1,
    vertices, center, radius: chord * (1 + a.bulge ** 2) / (4 * Math.abs(a.bulge)),
    arcSweepDegrees: 4 * Math.atan(a.bulge) * 180 / Math.PI,
    holes: entities.filter(e => e.type === 'CIRCLE').map(e => ({ center: [get(e, '10'), get(e, '20')], diameter: 2 * get(e, '40') })),
    axis: entities.filter(e => e.type === 'POINT').map(e => [get(e, '10'), get(e, '20')]) };
}

function footprintData(a) {
  return { ref: prop(a, 'Reference'), value: prop(a, 'Value'), id: a[1], at: xy(a, 'at'), angle: Number(child(a, 'at')?.[3] || 0),
    layer: value(a, 'layer'), dnp: child(a, 'attr')?.includes('dnp') || false, path: value(a, 'path'), ast: a,
    pads: children(a, 'pad').map(p => ({ number: p[1], type: p[2], net: child(p, 'net')?.at(-1), drill: child(p, 'drill')?.slice(1), ast: p })) };
}

function expectedJ2Layer(options = {}) {
  const layer = options.expectedJ2Layer === undefined ? 'F.Cu' : options.expectedJ2Layer;
  if (!['F.Cu', 'B.Cu'].includes(layer)) throw Error('J2 expected layer must be explicitly F.Cu or B.Cu');
  return layer;
}

function auditJ2Copper(ast, options = {}) {
  // Exact project geometry contracts, not a general polygon collision engine.
  const expectedLayer = expectedJ2Layer(options);
  if (!Array.isArray(ast)) return { pass: false, reason: 'J2 footprint AST missing' };
  const name = canonicalFootprint(ast[1]);
  if (name === J2_SOLDER_NAME) return auditJ2SolderPads(ast, expectedLayer);
  if (expectedLayer !== 'F.Cu') return { pass: false, reason: 'B.Cu contract applies only to approved UVW solder pads' };
  if (name !== J2_LEGACY_NAME) return { pass: false, reason: 'Unsupported J2 footprint: ' + name };
  const p = ['1', '2', '3'].map(n => children(ast, 'pad').filter(p => p[1] === n));
  if (p.some(a => a.length !== 1)) return { pass: false, reason: 'Expected exactly three numbered MR60 power pads' };
  const pads = p.map(a => a[0]), angle = Number(child(ast, 'at')?.[3] || 0);
  const dimensions = pads.map(a => ({ number: a[1], at: xy(a, 'at'), size: xy(a, 'size'), drill: Number(value(a, 'drill')), shape: a[3],
    relativeAngle: ((Number(child(a, 'at')?.[3] || 0) - angle) % 90 + 90) % 90 }));
  const expectedShape = ['roundrect', 'circle', 'circle'];
  const knownGeometry = dimensions.every((a, i) => a.shape === expectedShape[i] && near(a.at[0], (i - 1) * 5.5) && near(a.at[1], 0)
    && near(a.size[0], a.size[1]) && near(a.drill, 3) && (a.shape === 'circle' || near(a.relativeAngle, 0)));
  const gaps = [0, 1].map(i => dimensions[i + 1].at[0] - dimensions[i].at[0] - (dimensions[i + 1].size[0] + dimensions[i].size[0]) / 2);
  return { kind: 'LEGACY_MR60', pass: knownGeometry && dimensions.every(a => near(a.size[0], 5)) && gaps.every(g => near(g, 0.5)), knownGeometry, dimensions,
    adjacentCopperGapsMM: gaps, nominalAnnularRingsMM: dimensions.map(a => (a.size[0] - a.drill) / 2),
    note: '5.00 mm copper / 5.50 mm pitch / 3.00 mm nominal drill is a project land choice. AMASS 2023V2 specifies finished holes 2.90 +0.10/-0; fabrication tolerances and current/thermal qualification remain OPEN.' };
}

function auditJ2SolderPads(ast, expectedLayer = 'F.Cu') {
  const allPads = children(ast, 'pad');
  const numbered = ['1', '2', '3'].map(n => allPads.filter(p => p[1] === n));
  if (allPads.length !== 3 || numbered.some(p => p.length !== 1)) {
    return { kind: 'UVW_SOLDER_PADS', pass: false, reason: 'Expected only three pads numbered 1/2/3; no mounting or extra pads' };
  }
  const angle = Number(child(ast, 'at')?.[3] || 0), attrs = child(ast, 'attr')?.slice(1) || [];
  const dimensions = numbered.map(([p]) => ({ number: p[1], type: p[2], shape: p[3],
    at: xy(p, 'at') || [], size: xy(p, 'size') || [], layers: child(p, 'layers')?.slice(1) || [],
    hasDrill: !!child(p, 'drill'), roundrectRatio: Number(value(p, 'roundrect_rratio')),
    relativeAngle: ((Number(child(p, 'at')?.[3] || 0) - angle) % 180 + 180) % 180 }));
  // Native footprint Flip can mirror either local axis. The B.Cu contract
  // accepts only the exact reflected row; F.Cu retains its original pad order.
  const coordinateSign = (expectedLayer === 'B.Cu' ? [1, -1] : [1])
    .find(sign => dimensions.every((p, i) => near(p.at[0], sign * (i - 1) * 5.5) && near(p.at[1], 0)));
  const knownGeometry = coordinateSign !== undefined && dimensions.every(p => p.type === 'smd' && p.shape === 'roundrect'
    && near(p.size[0], 4) && near(p.size[1], 5) && near(p.relativeAngle, 0)
    && near(p.roundrectRatio, 0.15));
  const expectedMask = expectedLayer === 'B.Cu' ? 'B.Mask' : 'F.Mask';
  const layersCorrect = value(ast, 'layer') === expectedLayer
    && dimensions.every(p => same([...p.layers].sort(), [expectedLayer, expectedMask]));
  const hasPasteLayer = a => a.some(x => Array.isArray(x)
    && ((['layer', 'layers'].includes(x[0]) && x.slice(1).some(v => ['F.Paste', 'B.Paste', '*.Paste'].includes(v))) || hasPasteLayer(x)));
  const exclusionsCorrect = ['smd', 'exclude_from_bom', 'exclude_from_pos_files'].every(a => attrs.includes(a))
    && !['through_hole', 'board_only', 'dnp'].some(a => attrs.includes(a));
  const noHoles = dimensions.every(p => !p.hasDrill), noModels = children(ast, 'model').length === 0;
  const noPaste = !hasPasteLayer(ast);
  const gaps = [0, 1].map(i => Math.abs(dimensions[i + 1].at[0] - dimensions[i].at[0])
    - (dimensions[i + 1].size[0] + dimensions[i].size[0]) / 2);
  return { kind: 'UVW_SOLDER_PADS', pass: knownGeometry && layersCorrect && exclusionsCorrect && noHoles && noModels && noPaste
      && gaps.every(g => near(g, 1.5)), expectedLayer, coordinateSign, knownGeometry, dimensions, layersCorrect,
    exclusionsCorrect, noHoles, noModels, noPaste, adjacentCopperGapsMM: gaps,
    copperEnvelopeMM: { alongArray: 15, alongWire: 5 }, qualified: false,
    note: '4x5 mm lands / 5.5 mm pitch / 1.5 mm copper gap are provisional placement geometry only. No paste, connector body or holes. Motor-wire fit, strain relief, phase-current routing, current and thermal qualification remain OPEN.' };
}

function topologyDifferences(schematics, fps) {
  // Compare node membership, not net strings: /NRST and NRST can denote the same connection.
  const pinIds = new Set(schematics.flatMap(s => s.pins.map(p => s.ref + '.' + p.number)));
  const boardPins = new Map(), boardGroups = new Map(), schPins = new Map(), schGroups = new Map();
  for (const f of fps) for (const p of f.pads) {
    const id = f.ref + '.' + p.number; if (!pinIds.has(id)) continue;
    const n = p.net || 'ISOLATED:' + id;
    if (boardPins.has(id) && boardPins.get(id) !== n) throw Error('Duplicate numbered pads on different nets: ' + id);
    boardPins.set(id, n);
    if (!boardGroups.has(n)) boardGroups.set(n, new Set()); boardGroups.get(n).add(id);
  }
  for (const s of schematics) for (const p of s.pins) {
    const id = s.ref + '.' + p.number; if (!boardPins.has(id)) continue;
    const n = p.net; schPins.set(id, n);
    if (!schGroups.has(n)) schGroups.set(n, new Set()); schGroups.get(n).add(id);
  }
  const differences = [];
  for (const [id, n] of boardPins) {
    const pcbPeers = [...boardGroups.get(n)].sort(), schematicPeers = [...schGroups.get(schPins.get(id))].sort();
    if (!same(pcbPeers, schematicPeers)) differences.push({ pin: id, pcbNet: n, schematicNet: schPins.get(id), pcbPeers, schematicPeers });
  }
  return differences;
}

function inspect(boardAst, model, dxf, options = {}) {
  const j2Layer = expectedJ2Layer(options);
  const fps = children(boardAst, 'footprint').map(footprintData), byRef = new Map(fps.map(f => [f.ref, f])), sch = physical(model);
  if (byRef.size !== fps.length) throw Error('Duplicate PCB reference');
  const edges = [...children(boardAst, 'gr_arc'), ...children(boardAst, 'gr_line'), ...children(boardAst, 'gr_circle'), ...children(boardAst, 'gr_poly')].filter(x => value(x, 'layer') === 'Edge.Cuts');
  const arcs = edges.filter(x => x[0] === 'gr_arc'), cuts = edges.filter(x => x[0] === 'gr_line');
  const checks = [], check = (id, ok, note) => checks.push({ id, pass: !!ok, note });
  check('outline_entities', edges.length === 2 && arcs.length === 1 && cuts.length === 1, 'Only one arc and one flat chord');
  let outline = null;
  if (arcs.length === 1 && cuts.length === 1) {
    const a = arcs[0], cut = cuts[0], circle = circumcircle(xy(a, 'start'), xy(a, 'mid'), xy(a, 'end'));
    outline = { ...circle, start: xy(a, 'start'), end: xy(a, 'end'), cutStart: xy(cut, 'start'), cutEnd: xy(cut, 'end') };
    check('outline_closed', distance(outline.start, outline.cutEnd) < 1e-5 && distance(outline.end, outline.cutStart) < 1e-5, 'Endpoint rounding tolerance 0.00001 mm, not manufacturing clearance');
    check('outline_datum', distance(circle.center, [100, 100]) < 1e-5 && near(circle.radius, 29.5) && near(outline.cutStart[0], 77.5) && near(outline.cutEnd[0], 77.5) && xy(a, 'mid')[0] > 100, 'Rev-B R29.5 / vertical x=77.5 / retain right major arc');
    if (dxf) check('dxf_matches', dxf.unitsCode === 4 && dxf.closed && dxf.axis.length === 1 && distance(dxf.axis[0], [0, 0]) < 1e-5 && distance(dxf.center, [0, 0]) < 1e-5 && near(dxf.radius, circle.radius) && dxf.vertices.every(v => near(100 + v.x, 77.5) && [outline.start[1], outline.end[1]].some(y => near(y, 100 - v.y))), 'KiCad x=100+DXF x, y=100-DXF y');
  }
  const copper = child(boardAst, 'layers').filter(x => Array.isArray(x) && String(x[1]).endsWith('.Cu')).map(x => x[1]);
  check('stackup_intent', near(Number(value(child(boardAst, 'general'), 'thickness')), 1.6) && same([...copper].sort(), ['B.Cu', 'F.Cu', 'In1.Cu', 'In2.Cu']), 'Only nominal four-layer / 1.6 mm intent; impedance stackup remains OPEN');
  const holes = fps.filter(f => /^H[1-4]$/.test(f.ref));
  const mapPoint = p => [100 + p[0], 100 - p[1]];
  const holeIndices = holes.map(f => dxf?.holes.findIndex(h => distance(f.at, mapPoint(h.center)) < 1e-5 && f.pads.length === 1 && f.pads[0].type === 'np_thru_hole' && near(Number(f.pads[0].drill?.[0]), h.diameter)));
  check('mounting_holes', holes.length === 4 && dxf?.holes.length === 4 && holeIndices.every(i => i >= 0) && new Set(holeIndices).size === 4, 'Four unique Rev-B NPTH holes; screw head / washer envelope not included');
  const enc = byRef.get('U4');
  check('encoder_axis_face', enc && distance(enc.at, [100, 100]) < 1e-5 && enc.layer === 'B.Cu', 'Motor axis footprint origin, not a measured magnetic alignment guarantee');
  const lidRefs = ['C_BUS1', 'C_BUS4', 'C_BUS5', 'C_BUS6', 'SW1', 'SW2', 'D2', 'D3', 'J1', 'J3', 'J5'];
  check('lid_face', lidRefs.every(r => byRef.get(r)?.layer === 'F.Cu'), 'Tall / service components on lid face; J6 when present must also be F.Cu');
  check('motor_j2_face', byRef.get('J2')?.layer === j2Layer, 'J2 expected ' + j2Layer + '; the default P7 contract remains F.Cu');
  check('usb_lid_face', !byRef.has('J6') || byRef.get('J6').layer === 'F.Cu', 'Missing J6 is separately a synchronization failure');
  const missing = sch.filter(s => !byRef.has(s.ref)).map(s => ({ ref: s.ref, value: s.value, footprint: s.footprint }));
  const unexpected = fps.filter(f => !/^H[1-4]$/.test(f.ref) && !model.components.has(f.ref)).map(f => f.ref);
  const valueDifferences = [], footprintDifferences = [], dnpDifferences = [], padSetDifferences = [], uuidDifferences = [];
  for (const s of sch) {
    const f = byRef.get(s.ref); if (!f) continue;
    if (s.value !== f.value) valueDifferences.push({ ref: s.ref, pcb: f.value, schematic: s.value });
    if (canonicalFootprint(s.footprint) !== canonicalFootprint(f.id) || (f.id.includes(':') && s.footprint !== f.id)) footprintDifferences.push({ ref: s.ref, pcb: f.id, schematic: s.footprint });
    const dnp = value(s.ast, 'dnp') === 'yes'; if (f.dnp !== dnp) dnpDifferences.push({ ref: s.ref, pcb: f.dnp, schematic: dnp });
    const expected = unique(s.pins.map(p => p.number)), actual = unique(f.pads.map(p => p.number).filter(p => p && p !== 'MP'));
    if (!same(expected, actual)) padSetDifferences.push({ ref: s.ref, expected, actual });
    if (f.path?.split('/').at(-1) !== value(s.ast, 'uuid')) uuidDifferences.push(s.ref);
  }
  const topology = topologyDifferences(sch, fps);
  const outside = outline ? sch.flatMap(s => { const f = byRef.get(s.ref); return f && (f.at[0] < 77.5 || distance(f.at, outline.center) > outline.radius) ? [{ ref: f.ref, at: f.at }] : []; }) : [];
  const syncPassed = ![missing, unexpected, valueDifferences, footprintDifferences, dnpDifferences, padSetDifferences, uuidDifferences, topology].some(a => a.length);
  const nonOrthogonal = fps.filter(f => !/^H[1-4]$/.test(f.ref) && !near(((f.angle % 90) + 90) % 90, 0)).map(f => ({ ref: f.ref, angle: f.angle }));
  return { qualified: false, status: syncPassed ? 'SYNC_CHECK_PASS_PLACEMENT_UNQUALIFIED' : 'SCHEMATIC_PCB_NOT_SYNCHRONIZED', syncPassed,
    counts: { schematicElectrical: sch.length, pcbFootprints: fps.length, mountingHoles: holes.length, expectedFootprints: sch.length + 4,
      tracks: children(boardAst, 'segment').length, vias: children(boardAst, 'via').length, zones: children(boardAst, 'zone').length },
    checks, mechanicalDatumPassed: checks.every(c => c.pass), geometry: { outline, holes: holes.map(f => ({ ref: f.ref, at: f.at, drill: f.pads[0]?.drill })), dxf },
    synchronization: { missing, unexpected, valueDifferences, footprintDifferences, unqualifiedLibraryIds: fps.filter(f => !/^H[1-4]$/.test(f.ref) && !f.id.includes(':')).map(f => f.ref), dnpDifferences, padSetDifferences, uuidDifferences, topology },
    placement: { outsideOutlineOrigins: outside, nonOrthogonal, connectors: fps.filter(f => /^J[1-6]$/.test(f.ref)).map(f => ({ ref: f.ref, at: f.at, angle: f.angle, layer: f.layer })),
      notes: ['Origin-only outside test is not body/pad containment or mating clearance. Parked new parts intentionally fail placement readiness.', '0/90 is an aesthetic preference; curved-edge connectors and justified loop clusters may differ.', 'No trace-loop length, copper thermal, magnetic, 3D mating, collision or electrical qualification is inferred.'] },
    gates: ['E9 native netlist and KiCad schematic parity verification', 'Place every parked component; verify pad / body / courtyard / holes / cable envelopes', 'Rebuild and review per-phase power, gate, Kelvin, buck, crystal, ADC and USB loops', 'Manufacturer footprint/package dimensions + stackup + routing DRC + thermal and controlled bench validation'] };
}

function auditLibraries(dir, model, root) {
  const entries = []; for (const s of physical(model)) {
    const file = footprintFile(dir, s.footprint, root);
    if (!file || !fs.existsSync(file)) { entries.push({ ref: s.ref, footprint: s.footprint, found: false, file }); continue; }
    const a = parse(fs.readFileSync(file, 'utf8')), pads = children(a, 'pad'), numbers = unique(pads.map(p => p[1]).filter(n => n && n !== 'MP'));
    entries.push({ ref: s.ref, footprint: s.footprint, found: true, pinNumbersMatch: same(numbers, unique(s.pins.map(p => p.number))),
      numberedPads: numbers, mechanicalPads: pads.filter(p => !p[1] || p[1] === 'MP').length, sha256: hash(file) });
  }
  return { allResolved: entries.every(e => e.found), allSymbolPadNumbersMatch: entries.every(e => e.found && e.pinNumbersMatch),
    entries, limitation: 'Pin-number set and selected file hash only; not an independent manufacturer land-pattern / 3D / solderability certification.' };
}

function run(dir = path.resolve(__dirname, '..'), options = {}) {
  dir = path.resolve(dir); const board = options.board ? path.resolve(options.board) : path.join(dir, 'stm32G474.kicad_pcb');
  // A review revision may explicitly change a connector implementation while
  // retaining the source mechanical datum. Never infer its schematic location.
  const schematicDir = options.schematicDir ? path.resolve(options.schematicDir) : dir;
  const dxfFile = path.join(dir, 'mechanical', 'pcb_outline_rev_b_rotated.dxf'), model = analyze(schematicDir);
  const result = inspect(parse(fs.readFileSync(board, 'utf8')), model, readDxf(fs.readFileSync(dxfFile, 'utf8')), options);
  result.files = { board, boardSHA256: hash(board), dxf: dxfFile, dxfSHA256: hash(dxfFile), schematicSheets: model.sheets.map(s => ({ file: s.file, sha256: hash(s.file) })) };
  result.schematicStaticErrors = model.errors;
  if (model.errors.length) { result.syncPassed = false; result.status = 'SCHEMATIC_STATIC_ERRORS'; }
  result.libraries = auditLibraries(schematicDir, model, options.libraryRoot || defaultLibraryRoot());
  const localJ2 = footprintFile(schematicDir, model.components.get('J2')?.footprint, options.libraryRoot || defaultLibraryRoot());
  const embeddedJ2 = children(parse(fs.readFileSync(board, 'utf8')), 'footprint').find(f => prop(f, 'Reference') === 'J2');
  result.footprintIntegrity = { localJ2File: localJ2, localJ2FootprintId: model.components.get('J2')?.footprint,
    expectedJ2Layer: expectedJ2Layer(options),
    localJ2: localJ2 && fs.existsSync(localJ2) ? auditJ2Copper(parse(fs.readFileSync(localJ2, 'utf8'))) : { pass: false, reason: 'Schematic-selected J2 footprint file missing' },
    embeddedJ2: embeddedJ2 ? auditJ2Copper(embeddedJ2, options) : { pass: false, reason: 'J2 missing' },
    oppositeSideCopper: 'U2 thermal-via footprint intentionally contains opposite-face pad49 copper and through holes. Existing U1/U2 collision needs placement review; this checker does not run general DRC.' };
  return result;
}

function selfTest(dir = path.resolve(__dirname, '..'), options = {}) {
  let tests = 0; const test = (name, fn) => { fn(); tests++; };
  test('circumcircle known radius', () => assert(near(circumcircle([3, 0], [0, 3], [-3, 0]).radius, 3)));
  test('collinear arc rejects', () => assert.throws(() => circumcircle([0, 0], [1, 0], [2, 0])));
  const boardFile = options.board || path.join(dir, 'stm32G474.kicad_pcb'), original = fs.readFileSync(boardFile, 'utf8'), model = analyze(options.schematicDir ? path.resolve(options.schematicDir) : dir), dxf = readDxf(fs.readFileSync(path.join(dir, 'mechanical/pcb_outline_rev_b_rotated.dxf'), 'utf8'));
  const mutated = fn => { const ast = parse(original); fn(ast); return inspect(ast, model, dxf, options); };
  const fp = (a, ref) => children(a, 'footprint').find(f => prop(f, 'Reference') === ref);
  test('DXF 2-vertex bulge radius', () => assert(near(dxf.radius, 29.5)));
  test('DXF center axis', () => assert(distance(dxf.center, [0, 0]) < 1e-8));
  test('four DXF holes', () => assert.equal(dxf.holes.length, 4));
  test('encoder shifted', () => assert(!mutated(a => { child(fp(a, 'U4'), 'at')[1] = '101'; }).checks.find(c => c.id === 'encoder_axis_face').pass));
  test('encoder wrong face', () => assert(!mutated(a => { child(fp(a, 'U4'), 'layer')[1] = 'F.Cu'; }).checks.find(c => c.id === 'encoder_axis_face').pass));
  test('bulk wrong face', () => assert(!mutated(a => { child(fp(a, 'C_BUS1'), 'layer')[1] = 'B.Cu'; }).checks.find(c => c.id === 'lid_face').pass));
  test('hole shifted', () => assert(!mutated(a => { child(fp(a, 'H1'), 'at')[1] = '117'; }).checks.find(c => c.id === 'mounting_holes').pass));
  test('hole drill changed', () => assert(!mutated(a => { child(children(fp(a, 'H1'), 'pad')[0], 'drill')[1] = '3'; }).checks.find(c => c.id === 'mounting_holes').pass));
  test('duplicate hole positions rejected', () => assert(!mutated(a => { const to = child(fp(a, 'H1'), 'at'), from = child(fp(a, 'H2'), 'at'); to[1] = from[1]; to[2] = from[2]; }).checks.find(c => c.id === 'mounting_holes').pass));
  test('thickness changed', () => assert(!mutated(a => { child(child(a, 'general'), 'thickness')[1] = '0.8'; }).checks.find(c => c.id === 'stackup_intent').pass));
  test('component removed', () => assert(mutated(a => { a.splice(a.indexOf(fp(a, 'U3')), 1); }).synchronization.missing.some(s => s.ref === 'U3')));
  test('R6 wrong value', () => assert(mutated(a => { children(fp(a, 'R6'), 'property').find(p => p[1] === 'Value')[2] = '999k'; }).synchronization.valueDifferences.some(s => s.ref === 'R6')));
  test('wrong footprint', () => assert(mutated(a => { fp(a, 'Q1')[1] = 'Wrong:Wrong'; }).synchronization.footprintDifferences.some(s => s.ref === 'Q1')));
  test('wrong library same name rejected', () => assert(mutated(a => { fp(a, 'Q1')[1] = 'Wrong:CSD18540Q5B_DNK'; }).synchronization.footprintDifferences.some(s => s.ref === 'Q1')));
  test('wrong U1 pad number', () => assert(mutated(a => { children(fp(a, 'U1'), 'pad')[0][1] = '999'; }).synchronization.padSetDifferences.some(s => s.ref === 'U1')));
  test('wrong connectivity', () => assert(mutated(a => { const p = children(fp(a, 'J3'), 'pad').find(p => p[1] === '1'); child(p, 'net')[child(p, 'net').length - 1] = 'GND'; }).synchronization.topology.some(s => s.pin === 'J3.1')));
  test('mechanical holes exempt from schematic count', () => assert(!mutated(() => {}).synchronization.unexpected.includes('H1')));
  test('always unqualified', () => assert.strictEqual(mutated(() => {}).qualified, false));
  const legacyJ2Text = fs.readFileSync(footprintFile(dir, 'MotorDriver_Footprints:' + J2_LEGACY_NAME), 'utf8');
  test('legacy local J2 corrected gap', () => { const r = auditJ2Copper(parse(legacyJ2Text)); assert(r.pass); assert(r.adjacentCopperGapsMM.every(g => near(g, 0.5))); });
  test('legacy local J2 old 5.6 mm copper rejects', () => { const a = parse(legacyJ2Text); for (const p of children(a, 'pad').filter(p => ['1', '2', '3'].includes(p[1]))) { child(p, 'size')[1] = child(p, 'size')[2] = '5.6'; } const r = auditJ2Copper(a); assert(!r.pass); assert(r.adjacentCopperGapsMM.every(g => near(g, -0.1))); });
  test('legacy rotated J2 corrected copper', () => { const a = parse(legacyJ2Text); a.push(['at', '120.588', '100.34', '-90']); assert(auditJ2Copper(a).pass); });
  test('current embedded J2 follows selected geometry and expected face', () => assert(auditJ2Copper(fp(parse(original), 'J2'), options).pass));
  const selectedJ2File = footprintFile(options.schematicDir ? path.resolve(options.schematicDir) : dir, model.components.get('J2')?.footprint, options.libraryRoot || defaultLibraryRoot());
  test('local J2 follows schematic footprint ID', () => { assert(selectedJ2File); assert(auditJ2Copper(parse(fs.readFileSync(selectedJ2File, 'utf8'))).pass); });
  // Synthetic solder-pad fixture keeps regression coverage independent of which
  // valid J2 revision is currently embedded in the user's board.
  const solderFixture = `(footprint "${J2_SOLDER_NAME}" (layer "F.Cu")
    (attr smd exclude_from_bom exclude_from_pos_files)
    ${['1', '2', '3'].map((n, i) => `(pad "${n}" smd roundrect (at ${(i - 1) * 5.5} 0)
      (size 4 5) (layers "F.Cu" "F.Mask") (roundrect_rratio 0.15))`).join('\n')})`;
  const badSolder = (name, change) => test(name, () => { const a = parse(solderFixture); change(a); assert(!auditJ2Copper(a).pass); });
  test('solder-pad fixture passes geometry, not qualification', () => { const r = auditJ2Copper(parse(solderFixture)); assert(r.pass); assert.strictEqual(r.qualified, false); assert(r.adjacentCopperGapsMM.every(g => near(g, 1.5))); });
  test('solder-pad embedded rotation preserves geometry', () => { const a = parse(solderFixture); a[1] = 'MotorDriver_Footprints:' + J2_SOLDER_NAME; a.push(['at', '120.588', '100.34', '-90']); for (const p of children(a, 'pad')) child(p, 'at').push('-90'); assert(auditJ2Copper(a).pass); });
  badSolder('solder pads reject F.Paste', a => child(children(a, 'pad')[0], 'layers').push('F.Paste'));
  badSolder('solder pads reject paste artwork', a => a.push(['fp_rect', ['layer', 'F.Paste']]));
  badSolder('default solder pads reject B.Paste artwork', a => a.push(['fp_rect', ['layer', 'B.Paste']]));
  badSolder('solder pads reject changed spacing', a => { child(children(a, 'pad')[2], 'at')[1] = '5.4'; });
  badSolder('solder pads reject missing pad', a => { a.splice(a.indexOf(children(a, 'pad')[1]), 1); });
  badSolder('solder pads reject duplicate number', a => { children(a, 'pad')[2][1] = '2'; });
  badSolder('solder pads reject extra mechanical pad', a => a.push(['pad', '', 'np_thru_hole', 'circle']));
  badSolder('solder pads reject BOM inclusion', a => { const t = child(a, 'attr'); t.splice(t.indexOf('exclude_from_bom'), 1); });
  badSolder('solder pads reject placement inclusion', a => { const t = child(a, 'attr'); t.splice(t.indexOf('exclude_from_pos_files'), 1); });
  badSolder('solder pads reject DNP surrogate', a => child(a, 'attr').push('dnp'));
  badSolder('solder pads reject connector model', a => a.push(['model', 'MR60.step']));
  badSolder('solder pads reject drill', a => children(a, 'pad')[0].push(['drill', '1']));
  badSolder('solder pads reject bottom copper', a => { child(children(a, 'pad')[0], 'layers')[1] = 'B.Cu'; });
  badSolder('solder pads reject altered radius', a => { child(children(a, 'pad')[0], 'roundrect_rratio')[1] = '0.25'; });
  badSolder('solder pads reject local quarter turn', a => child(children(a, 'pad')[0], 'at').push('90'));
  badSolder('solder pads reject wrong size', a => { child(children(a, 'pad')[0], 'size')[1] = '5'; });
  const bottomSolder = (mirrorX = false) => {
    const a = parse(solderFixture); child(a, 'layer')[1] = 'B.Cu';
    for (const p of children(a, 'pad')) {
      child(p, 'layers').splice(1, 2, 'B.Cu', 'B.Mask');
      if (mirrorX) child(p, 'at')[1] = String(-Number(child(p, 'at')[1]));
    }
    return a;
  };
  const bottomOptions = { expectedJ2Layer: 'B.Cu' };
  test('default F.Cu contract rejects fully flipped B.Cu solder pads', () => assert(!auditJ2Copper(bottomSolder()).pass));
  test('explicit B.Cu contract accepts exact mirrored-axis pad row', () => assert(auditJ2Copper(bottomSolder(), bottomOptions).pass));
  test('explicit B.Cu contract accepts exact opposite-axis pad row', () => assert(auditJ2Copper(bottomSolder(true), bottomOptions).pass));
  test('explicit B.Cu contract rejects F.Cu fixture', () => assert(!auditJ2Copper(parse(solderFixture), bottomOptions).pass));
  test('B.Cu contract rejects mixed mask layers', () => { const a = bottomSolder(); child(children(a, 'pad')[0], 'layers')[2] = 'F.Mask'; assert(!auditJ2Copper(a, bottomOptions).pass); });
  test('B.Cu contract rejects paste artwork', () => { const a = bottomSolder(); a.push(['fp_rect', ['layer', 'B.Paste']]); assert(!auditJ2Copper(a, bottomOptions).pass); });
  test('B.Cu contract rejects local pad order mutation', () => { const a = bottomSolder(); child(children(a, 'pad')[0], 'at')[1] = '5.5'; assert(!auditJ2Copper(a, bottomOptions).pass); });
  test('invalid expected J2 layer rejected', () => assert.throws(() => auditJ2Copper(parse(solderFixture), { expectedJ2Layer: 'In1.Cu' })));
  test('mechanical face check keeps default J2 on F.Cu', () => { const a = parse(original); child(fp(a, 'J2'), 'layer')[1] = 'B.Cu'; assert(!inspect(a, model, dxf).checks.find(c => c.id === 'motor_j2_face').pass); });
  test('mechanical face check requires explicit B.Cu J2', () => { const a = parse(original); child(fp(a, 'J2'), 'layer')[1] = 'B.Cu'; assert(inspect(a, model, dxf, bottomOptions).checks.find(c => c.id === 'motor_j2_face').pass); child(fp(a, 'J2'), 'layer')[1] = 'F.Cu'; assert(!inspect(a, model, dxf, bottomOptions).checks.find(c => c.id === 'motor_j2_face').pass); });
  test('unknown J2 footprint rejected', () => { const a = parse(solderFixture); a[1] = 'Unknown'; assert(!auditJ2Copper(a).pass); });
  test('missing J2 AST rejected', () => assert(!auditJ2Copper(undefined).pass));
  test('invalid footprint path rejected', () => assert.strictEqual(footprintFile(dir, 'MotorDriver_Footprints:../bad'), null));
  return { tests, passed: tests, failed: 0, writes: 0, note: 'In-memory mutations only; baseline intentionally may remain unsynchronized or parked.' };
}
module.exports = { run, inspect, readDxf, circumcircle, topologyDifferences, auditJ2Copper, selfTest };
if (require.main === module) {
  const args = process.argv.slice(2), arg = key => { const i = args.indexOf(key); if (i < 0) return undefined; if (!args[i + 1] || args[i + 1].startsWith('--')) throw Error('Missing argument for ' + key); return args[i + 1]; };
  try {
    const dir = arg('--dir') || path.resolve(__dirname, '..'), options = { board: arg('--board'), schematicDir: arg('--schematic-dir'), libraryRoot: arg('--library-root'), expectedJ2Layer: arg('--expected-j2-layer') };
    const result = run(dir, options); if (args.includes('--self-test')) result.selfTest = selfTest(dir, options);
    console.log(JSON.stringify(result, null, 2));
    if (args.includes('--strict')) process.exitCode = 1; // No read-only parser can certify this unrouted board.
  } catch (e) { console.error(e.stack || e.message); process.exitCode = 2; }
}
