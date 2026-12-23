// Read-only schematic connectivity checks; NOT a substitute for KiCad ERC.
// Supports this project's single-unit, flat-global-label hierarchy. Fails on buses.
const fs = require('fs');
const path = require('path');
function parse(text) {
  const stack = []; let root;
  for (const m of text.matchAll(/\(|\)|"(?:\\.|[^"\\])*"|[^\s()]+/g)) {
    const t = m[0];
    if (t === '(') { const a = []; a.start = m.index; if (stack.length) stack.at(-1).push(a); else { if (root) throw Error('Multiple roots'); root = a; } stack.push(a); }
    else if (t === ')') { if (!stack.length) throw Error('Extra closing parenthesis'); stack.pop().end = m.index + 1; }
    else { if (!stack.length) throw Error('Atom outside root'); stack.at(-1).push(t.startsWith('"') ? JSON.parse(t) : t); }
  }
  if (stack.length || !root) throw Error('Unbalanced/empty schematic');
  return root;
}
const children = (a, key) => a.filter(v => Array.isArray(v) && v[0] === key);
const child = (a, key) => children(a, key)[0];
const value = (a, key) => child(a, key)?.[1];
const prop = (a, key) => children(a, 'property').find(p => p[1] === key)?.[2];
const round = n => Math.round(n * 1e6) / 1e6;
function pinPosition(instance, pin) {
  let [x, y] = child(pin, 'at').slice(1, 3).map(Number);
  const mirror = value(instance, 'mirror');
  if (mirror === 'x') y = -y;
  if (mirror === 'y') x = -x;
  const [ix, iy, angle] = child(instance, 'at').slice(1).map(Number);
  const rad = angle * Math.PI / 180;
  return [round(ix + x * Math.cos(rad) - y * Math.sin(rad)), round(iy - x * Math.sin(rad) - y * Math.cos(rad))];
}
class DSU {
  constructor() { this.parent = new Map(); }
  find(x) { if (!this.parent.has(x)) this.parent.set(x, x); const p = this.parent.get(x); if (p !== x) this.parent.set(x, this.find(p)); return this.parent.get(x); }
  join(a, b) { this.parent.set(this.find(a), this.find(b)); }
}
function analyze(dir, rootFilename = 'stm32G474.kicad_sch') {
  const dsu = new DSU(), sheets = [], components = new Map(), pins = [], labels = [], ncs = [], uuids = new Set(), errors = [];
  const rootPath = path.join(dir, rootFilename);
  const seen = new Set();
  function read(file) {
    if (seen.has(file)) throw Error('Repeated sheet unsupported: ' + file);
    seen.add(file);
    const text = fs.readFileSync(file, 'utf8'), ast = parse(text), sheet = path.basename(file);
    sheets.push({ file, text, ast });
    if (children(ast, 'bus').length || children(ast, 'hierarchical_label').length) throw Error('Unsupported bus/hierarchical pin: ' + sheet);
    function unique(a) { for (const el of a) if (Array.isArray(el)) { if (el[0] === 'uuid') { if (uuids.has(el[1])) errors.push('Duplicate UUID: ' + el[1]); uuids.add(el[1]); } else unique(el); } }
    unique(ast);
    const coord = (x, y) => `${sheet}:${round(+x)},${round(+y)}`;
    const points = new Map();
    function point(x, y) { const k = coord(x, y); points.set(k, [+x, +y]); dsu.find(k); return k; }
    const libs = new Map(children(child(ast, 'lib_symbols'), 'symbol').map(s => [s[1], s]));
    for (const s of children(ast, 'symbol')) {
      const ref = prop(s, 'Reference'), lib = libs.get(value(s, 'lib_id'));
      if (!lib || value(lib, 'extends')) throw Error('Missing/unresolved symbol: ' + ref);
      if (components.has(ref)) errors.push('Duplicate reference: ' + ref);
      components.set(ref, { ref, sheet, ast: s, lib, value: prop(s, 'Value'), footprint: prop(s, 'Footprint'), pins: [] });
      const unit = value(s, 'unit') || '1';
      for (const body of children(lib, 'symbol')) {
        const match = body[1].match(/_(\d+)_(\d+)$/);
        if (!match || !['0', unit].includes(match[1]) || !['0', '1'].includes(match[2])) continue;
        for (const p of children(body, 'pin')) {
          const pos = pinPosition(s, p), k = point(...pos), number = value(p, 'number');
          const data = { ref, number, name: value(p, 'name'), type: p[1], key: k, pos };
          pins.push(data); components.get(ref).pins.push(data);
          if (value(s, 'lib_id').startsWith('power:') && prop(s, 'Value') !== 'PWR_FLAG') labels.push({ key: k, name: prop(s, 'Value'), global: true });
        }
      }
    }
    for (const kind of ['label', 'global_label']) for (const l of children(ast, kind)) {
      labels.push({ key: point(...child(l, 'at').slice(1, 3)), name: l[1], global: kind === 'global_label', sheet });
    }
    for (const n of children(ast, 'no_connect')) ncs.push(point(...child(n, 'at').slice(1, 3)));
    for (const j of children(ast, 'junction')) point(...child(j, 'at').slice(1, 3));
    const wires = children(ast, 'wire').map(w => children(child(w, 'pts'), 'xy').map(p => p.slice(1).map(Number)));
    for (const [a, b] of wires) dsu.join(point(...a), point(...b));
    for (const [a, b] of wires) for (const [key, p] of points) {
      const cross = (p[0]-a[0])*(b[1]-a[1])-(p[1]-a[1])*(b[0]-a[0]);
      if (Math.abs(cross) < 1e-7 && p[0] >= Math.min(a[0],b[0])-1e-7 && p[0] <= Math.max(a[0],b[0])+1e-7 && p[1] >= Math.min(a[1],b[1])-1e-7 && p[1] <= Math.max(a[1],b[1])+1e-7) dsu.join(key, coord(...a));
    }
    for (const s of children(ast, 'sheet')) read(path.join(dir, prop(s, 'Sheetfile')));
  }
  read(rootPath);
  for (const l of labels) dsu.join(l.key, `${l.global ? 'GLOBAL' : l.sheet}:${l.name}`);
  const groups = new Map();
  function group(k) { const r = dsu.find(k); if (!groups.has(r)) groups.set(r, { names: new Set(), nodes: new Set(), pinData: [] }); return groups.get(r); }
  for (const p of pins) { const g = group(p.key); g.nodes.add(`${p.ref}.${p.number}`); g.pinData.push(p); }
  for (const l of labels) group(l.key).names.add(l.name);
  for (const k of ncs) {
    const g = group(k);
    if (!g.pinData.length) errors.push('NC without pin: ' + k);
    if (g.pinData.length > 1 || g.names.size) errors.push('NC on connected net: ' + k);
  }
  const nets = new Map();
  for (const g of groups.values()) {
    if (g.names.size > 1) errors.push('Conflicting net labels: ' + [...g.names].join(', '));
    for (const name of g.names) nets.set(name, g);
    for (const p of g.pinData) p.net = [...g.names][0] || [...g.nodes].join('|');
    for (const p of g.pinData) if (!p.ref.startsWith('#') && p.type !== 'no_connect' && g.nodes.size === 1 && !g.names.size && !ncs.includes(p.key)) errors.push('Unconnected pin without NC: ' + `${p.ref}.${p.number}`);
  }
  return { sheets, components, pins, nets, errors };
}
module.exports = { parse, children, child, value, prop, pinPosition, analyze };
if (require.main === module) {
  const result = analyze(process.argv[2] || path.resolve(__dirname, '../kicad/E16'));
  for (const c of result.components.values()) if (!c.ref.startsWith('#')) console.log(`${c.ref}\t${c.value}\t${c.pins.map(p => `${p.number}:${p.name}=${p.net}`).join(' ; ')}`);
  console.log(`Sheets=${result.sheets.length}; components=${[...result.components.keys()].filter(r=>!r.startsWith('#')).length}; named nets=${result.nets.size}`);
  if (result.errors.length) { console.error(result.errors.join('\n')); process.exitCode = 1; }
}
