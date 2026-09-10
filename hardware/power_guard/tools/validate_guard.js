#!/usr/bin/env node
'use strict';
// P5 read-only validator: no native CLI, file writes, network or hardware.
const fs = require('node:fs'), path = require('node:path');
const { analyze, children } = require('../../controller/tools/schematic_static');
const brake = require('./calculate_guard'), slew = require('./check_slew_startup'), thresholds = require('./check_input_thresholds');
const DEFAULT_DIR = path.resolve(__dirname, '..');
const child = (a, k) => children(a, k)[0], atom = (a, k) => child(a, k)?.[1];
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b), sorted = a => [...a].sort();
const physical = m => [...m.components.values()].filter(c => !c.ref.startsWith('#'));
const pin = (m, r, n) => m.components.get(r)?.pins.find(p => p.number === String(n));
const net = (m, r, n) => pin(m, r, n)?.net;
const baselineDir = dir => path.join(dir, 'archive/p4_baseline/hardware/power_guard');
const readBaseline = dir => analyze(baselineDir(dir), 'power_guard.kicad_sch');
const readExpected = dir => JSON.parse(fs.readFileSync(path.join(dir, 'tools/p5_expected.json'), 'utf8'));
const CHANGES = Object.freeze({ 'U1.4': 'INPUT_X', 'Q1.5': 'INPUT_X' });
const FLAGS = Object.freeze({ '#FLG01': 'PSU_POS_FUSED', '#FLG02': 'INPUT_X', '#FLG03': 'MOTOR_BUS', '#FLG04': 'PGND' });
const NEW_REFS = 'U6 R30 Q3 R31 C30 D3 C31 R36 Q4 J5 R37 D2 R32 J4 R33 R34 R35 C32 C33 D4 D5'.split(' ');
// Independent of p5_expected.json: TI LM5069/SLVA673A Fig.6,
// onsemi MMBT5401, Nexperia BAS116 and PSMN4R8-100YSE pin tables.
const CRITICAL = Object.freeze({
  U6: { 1: ['SENSE','HS_SENSE'], 2: ['VIN','INPUT_X'], 3: ['UVLO','HS_UVLO'], 4: ['OVLO','HS_OVLO'],
    5: ['GND','PGND'], 6: ['TIMER','HS_TIMER'], 7: ['PWR','HS_PWR'], 8: ['PGD','HS_PGD'],
    9: ['OUT','MOTOR_BUS'], 10: ['GATE','HS_GATE'] },
  Q3: { 1: ['S1','MOTOR_BUS'], 2: ['S2','MOTOR_BUS'], 3: ['S3','MOTOR_BUS'], 4: ['G','HS_GATE'], 5: ['D_MB','HS_SENSE'] },
  Q4: { 1: ['B','SLEW_BASE'], 2: ['E','SLEW_CAP'], 3: ['C','PGND'] },
  D3: { 1: ['K','SLEW_CAP'], 2: ['A','HS_GATE'] },
  D2: { 1: ['A_RAW','PSU_POS_FUSED'], 2: ['NC','D2.2'], 3: ['K_SENSE','RAW_SENSE'] },
  D5: { 1: ['K','MOTOR_BUS'], 2: ['A','PGND'] }
});
const EXCLUSIVE = Object.freeze({
  HS_GATE: ['U6.10','Q3.4','D3.2','R36.1'], SLEW_CAP: ['D3.1','C31.1','Q4.2'], SLEW_BASE: ['R36.2','Q4.1'],
  HS_SENSE: ['R30.2','U6.1','Q3.5','C32.1'], INPUT_X: ['U1.4','Q1.5','U6.2','R30.1','D4.1','C33.1'],
  RAW_SENSE: ['D2.3','R32.1','R34.1'], RUN_FEED: ['R32.2','J4.1'], HS_UVLO: ['J4.2','R33.1','U6.3'],
  HS_OVLO: ['R34.2','R35.1','U6.4'], HS_PGD: ['U6.8','J5.2','R37.2'], DIAG_3V3: ['J5.1','R37.1']
});
const nodes = (m, name) => sorted(physical(m).flatMap(c => c.pins.filter(p => p.net === name).map(p => c.ref + '.' + p.number)));
function inspect(model, baseline = readBaseline(DEFAULT_DIR), expected = readExpected(DEFAULT_DIR)) {
  let assertions = 0; const errors = [], allowedChanges = [];
  const check = (ok, message) => { assertions++; if (!ok) errors.push(message); };
  check(model.errors.length === 0, 'Current parser: ' + model.errors.join('; '));
  check(baseline.errors.length === 0, 'Archive parser: ' + baseline.errors.join('; '));
  check(model.sheets.length === 4, 'Expected four P5 sheets');
  check(physical(model).length === 58 && model.components.size === 62, 'Expected 58 physical components plus four flags');
  check(equal(sorted(Object.keys(expected)), sorted(NEW_REFS)), 'Manifest must describe exactly 21 new physical references');
  const baselineRefs = physical(baseline).map(c => c.ref);
  check(physical(model).length === baselineRefs.length + NEW_REFS.length, 'Count differs from actual archived model plus additions');
  for (const s of baseline.sheets) {
    const now = model.sheets.find(x => path.basename(x.file) === path.basename(s.file));
    check(!!now, 'Archived sheet missing: ' + path.basename(s.file));
    if (now) check(atom(now.ast,'uuid') === atom(s.ast,'uuid'), 'Archived sheet UUID changed: ' + path.basename(s.file));
  }
  for (const before of physical(baseline)) {
    const r = before.ref, now = model.components.get(r);
    check(!!now, 'Archived component missing: ' + r); if (!now) continue;
    check(now.ref === r && now.sheet === before.sheet, 'Archived reference/sheet changed: ' + r);
    check(now.value === before.value, 'Archived value changed: ' + r);
    check(now.footprint === before.footprint, 'Archived footprint changed: ' + r);
    for (const k of ['uuid','at','mirror','unit','lib_id']) check(equal(child(now.ast,k),child(before.ast,k)), 'Archived '+k+' changed: '+r);
    const ids = c => children(c.ast,'pin').map(p => [p[1],atom(p,'uuid')]).sort((a,b) => a[0].localeCompare(b[0]));
    check(equal(ids(now),ids(before)), 'Archived pin UUIDs changed: '+r);
    check(now.pins.length === before.pins.length, 'Archived pin count changed: '+r);
    for (const oldPin of before.pins) {
      const p = pin(model,r,oldPin.number), id = r+'.'+oldPin.number;
      check(!!p, 'Archived pin missing: '+id); if (!p) continue;
      check(p.name === oldPin.name && p.type === oldPin.type, 'Archived pin name/type changed: '+id);
      check(equal(p.pos,oldPin.pos), 'Archived pin position changed: '+id);
      if (CHANGES[id]) {
        check(oldPin.net === 'MOTOR_BUS' && p.net === CHANGES[id], 'Isolation reassignment differs: '+id);
        if (oldPin.net !== p.net) allowedChanges.push({pin:id,before:oldPin.net,after:p.net});
      } else check(p.net === oldPin.net, 'Unapproved archived net change: '+id);
    }
  }
  check(equal(sorted(allowedChanges.map(x => x.pin)),sorted(Object.keys(CHANGES))), 'Exactly U1.4 and Q1.5 must change');
  for (const [r,[value,nets,footprint]] of Object.entries(expected)) {
    const c = model.components.get(r); check(!!c, 'New component missing: '+r); if (!c) continue;
    check(c.ref === r && c.value === value, 'New reference/value differs: '+r);
    check(c.footprint === footprint, 'New footprint differs: '+r);
    check(c.pins.length === Object.keys(nets).length + (r === 'D2' ? 1 : 0), 'New pin count differs: '+r);
    for (const [n,name] of Object.entries(nets)) check(net(model,r,n) === name, 'Manifest net differs: '+r+'.'+n);
  }
  const allRefs = new Set([...baselineRefs,...NEW_REFS,...Object.keys(FLAGS)]);
  for (const r of model.components.keys()) check(allRefs.has(r), 'Unexpected reference: '+r);
  for (const [r,name] of Object.entries(FLAGS)) {
    const c = model.components.get(r);
    check(c?.value === 'PWR_FLAG' && c.pins.length === 1 && c.pins[0].type === 'power_out' && c.pins[0].net === name, 'Flag net/type differs: '+r);
  }
  for (const [r,pins] of Object.entries(CRITICAL)) for (const [n,[name,connection]] of Object.entries(pins)) {
    const p = pin(model,r,n); check(p?.name === name && p?.net === connection, 'Independent manufacturer pin rule: '+r+'.'+n);
  }
  for (const [name,members] of Object.entries(EXCLUSIVE)) check(equal(nodes(model,name),sorted(members)), 'Independent exclusive net: '+name);
  for (const [r,a,b] of [
    ['C31','SLEW_CAP','PGND'],['C32','HS_SENSE','PGND'],['C33','INPUT_X','PGND'],['R30','INPUT_X','HS_SENSE'],
    ['R31','HS_PWR','PGND'],['C30','HS_TIMER','PGND'],['R32','RAW_SENSE','RUN_FEED'],['R33','HS_UVLO','PGND'],
    ['R34','RAW_SENSE','HS_OVLO'],['R35','HS_OVLO','PGND']
  ]) check(net(model,r,1) === a && net(model,r,2) === b, 'Independent two-terminal rule: '+r);
  check(pin(model,'D2',2)?.type === 'no_connect' && nodes(model,net(model,'D2',2)).length === 1, 'BAS116 pin2 must be isolated NC');
  check(pin(model,'U2',6)?.type === 'no_connect' && nodes(model,net(model,'U2',6)).length === 1, 'TPS7A16 pin6 must remain isolated NC');
  check(pin(model,'U6',8)?.type === 'open_collector', 'PGD must remain open-collector diagnostic');
  check(model.components.get('Q3')?.footprint === '', 'Q3 LFPAK56E land pattern remains deliberately TBD');
  check(model.components.get('D4')?.footprint === '' && model.components.get('D5')?.footprint === '', 'D4/D5 remain unselected');
  return {assertions,errors,archivePhysicalCount:baselineRefs.length,allowedChanges};
}
// A strict XML-subset parser, not regex-only partial net extraction. No DTD,
// external entity processing or resource fetching. Reject malformed input.
function xmlDecode(s) {
  return s.replace(/&([^;]+);/g, (_,e) => {
    const known = {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"};
    if (Object.prototype.hasOwnProperty.call(known,e)) return known[e];
    const n = /^#x[0-9a-f]+$/i.test(e) ? parseInt(e.slice(2),16) : /^#[0-9]+$/.test(e) ? Number(e.slice(1)) : NaN;
    if (!Number.isInteger(n) || n <= 0 || n > 0x10ffff || (n >= 0xd800 && n <= 0xdfff)) throw Error('Unsupported XML entity: '+e);
    return String.fromCodePoint(n);
  });
}
function parseNativeXml(xml) {
  if (typeof xml !== 'string' || /<!DOCTYPE|<!ENTITY|<!\[CDATA\[/i.test(xml)) throw Error('Only known KiCad XML subset supported');
  const clean = xml.replace(/<\?[\s\S]*?\?>/g,'').replace(/<!--[\s\S]*?-->/g,'');
  const tokens = clean.match(/<(?:[^>"']|"[^"]*"|'[^']*')*>|[^<]+/g) || [];
  if (tokens.join('') !== clean) throw Error('Malformed XML token');
  const stack = []; let root = null;
  for (const token of tokens) {
    if (!token.startsWith('<')) {
      if (stack.length) stack.at(-1).text += xmlDecode(token);
      else if (token.trim()) throw Error('XML text outside root');
      continue;
    }
    if (token.startsWith('</')) {
      const m = /^<\/([A-Za-z_][\w:.-]*)\s*>$/.exec(token);
      if (!m || !stack.length || stack.pop().name !== m[1]) throw Error('XML closing tag mismatch');
      continue;
    }
    const m = /^<([A-Za-z_][\w:.-]*)([\s\S]*?)\/?\s*>$/.exec(token);
    if (!m) throw Error('Unsupported XML tag');
    let rest = m[2]; const attrs = {};
    while (rest.trim()) {
      const a = /^\s+([A-Za-z_][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/.exec(rest);
      if (!a) throw Error('Malformed XML attributes on '+m[1]);
      if (Object.prototype.hasOwnProperty.call(attrs,a[1])) throw Error('Duplicate XML attribute: '+a[1]);
      attrs[a[1]] = xmlDecode(a[2] ?? a[3]); rest = rest.slice(a[0].length);
    }
    const node = {name:m[1],attrs,children:[],text:''};
    if (stack.length) stack.at(-1).children.push(node);
    else {if(root) throw Error('Multiple XML roots'); root=node;}
    if (!/\/\s*>$/.test(token)) stack.push(node);
  }
  if (stack.length || root?.name !== 'export' || root.attrs.version !== 'E') throw Error('Incomplete/unsupported KiCad export');
  const one = (n,name,required=true) => {
    const found = n.children.filter(x => x.name === name);
    if (found.length > 1 || (required && found.length !== 1)) throw Error('Expected one XML '+name);
    return found[0];
  };
  const components = new Map(), nets = new Map(), nodes = new Map();
  for (const c of one(root,'components').children) {
    if (c.name !== 'comp' || !c.attrs.ref || components.has(c.attrs.ref)) throw Error('Invalid/duplicate native component');
    components.set(c.attrs.ref,{ref:c.attrs.ref,value:one(c,'value').text,footprint:one(c,'footprint',false)?.text || ''});
  }
  for (const n of one(root,'nets').children) {
    if (n.name !== 'net' || !n.attrs.name || nets.has(n.attrs.name)) throw Error('Invalid/duplicate native net');
    const members = [];
    for (const p of n.children) {
      if (p.name !== 'node' || !p.attrs.ref || !p.attrs.pin || !p.attrs.pintype) throw Error('Invalid native node');
      const id = p.attrs.ref+'.'+p.attrs.pin; if (nodes.has(id)) throw Error('Native pin appears twice: '+id);
      members.push(id); nodes.set(id,{id,ref:p.attrs.ref,number:p.attrs.pin,type:p.attrs.pintype,net:n.attrs.name});
    }
    nets.set(n.attrs.name,members);
  }
  return {components,nets,nodes};
}
function inspectNative(model,native) {
  let assertions=0; const errors=[],check=(ok,msg)=>{assertions++;if(!ok)errors.push(msg);};
  const current=physical(model),nativeParts=[...native.components.values()].filter(c=>!c.ref.startsWith('#'));
  check(nativeParts.length===current.length && nativeParts.length===58,'Native physical count mismatch');
  const expectedIds=new Set();
  for (const c of current) {
    const n=native.components.get(c.ref); check(!!n,'Native component missing: '+c.ref);
    if(n){check(n.value===c.value,'Native value mismatch: '+c.ref);check(n.footprint===c.footprint,'Native footprint mismatch: '+c.ref);}
    for(const p of c.pins){
      const id=c.ref+'.'+p.number,q=native.nodes.get(id);expectedIds.add(id);check(!!q,'Native pin missing: '+id);if(!q)continue;
      check(q.type===p.type,'Native pin type mismatch: '+id);
      if(p.type==='no_connect') check(q.net.startsWith('unconnected-') && native.nets.get(q.net)?.length===1,'Native NC must be singleton unconnected: '+id);
      else check(q.net===p.net,'Native net mismatch: '+id+' expected '+p.net+' got '+q.net);
    }
  }
  for(const c of nativeParts)check(model.components.has(c.ref),'Extra native component: '+c.ref);
  for(const [id,q]of native.nodes)if(!q.ref.startsWith('#'))check(expectedIds.has(id),'Extra native pin: '+id);
  check([...native.nodes.values()].filter(x=>!x.ref.startsWith('#')).length===expectedIds.size,'Native all-pin count mismatch');
  return {status:errors.length?'FAIL':'PASS_NATIVE_NETLIST_CROSSCHECK_ONLY',performed:true,assertions,errors,
    physicalComponents:nativeParts.length,comparedPins:expectedIds.size,ncPins:current.flatMap(c=>c.pins).filter(p=>p.type==='no_connect').length,
    note:'Reads an existing XML only. Does not execute KiCad/ERC or prove final-file hash/timestamp provenance.'};
}
function calculationBindings(model) {
  const errors=[],checks=[],check=(name,ok)=>{checks.push({name,pass:!!ok});if(!ok)errors.push(name);};
  const s=slew.DEFAULTS,t=thresholds.DEFAULTS,b=brake.DEFAULTS;
  for(const [r,value,calculated,expected]of [
    ['R30','5mR 1% 2W TBD',s.senseOhm,.005],['R31','82k 1%',s.powerResistorOhm,82000],
    ['C30','100nF C0G 50V',s.timerCapacitanceF,100e-9],['C31','330nF X7R 100V',s.slewCapacitanceF,330e-9],
    ['R32','10k 0.1% 25ppm',t.uvTopOhm,10000],['R33','3.57k 0.1% 25ppm',t.uvBottomOhm,3570],
    ['R34','47k 0.1% 25ppm',t.ovTopOhm,47000],['R35','4.87k 0.1% 25ppm',t.ovBottomOhm,4870],
    ['R20','100k 0.1% 25ppm',b.schmittTopOhm,100000],['R21','10.3k 0.1% 25ppm',b.schmittBottomOhm,10300],
    ['R22','1M 0.1% 25ppm',b.schmittFeedbackOhm,1000000],['R10','73.2k 0.1% 25ppm',b.biasTopOhm,73200],
    ['R11','10k 0.1% 25ppm',b.biasBottomOhm,10000],['R14','10k 1%',b.referenceFeedOhm,10000],
    ['R15','10k 0.1% 25ppm',b.readyTopOhm,10000],['R16','10k 0.1% 25ppm',b.readyBottomOhm,10000],
    ['R25','75k 0.1% 25ppm',b.qualifierTopOhm,75000],['R26','10k 0.1% 25ppm',b.qualifierBottomOhm,10000]
  ]) check('CAD/calculator binding '+r,model.components.get(r)?.value===value && calculated===expected);
  check('Threshold/slew TIMER agreement',t.timerCapacitanceF===s.timerCapacitanceF && t.timerEffectiveTolerance===s.timerEffectiveTolerance);
  check('Sense/power resistor tolerance 1%',s.senseTolerance===.01 && s.powerResistorTolerance===.01);
  check('C31 effective allocation +/-20%',s.slewEffectiveTolerance===.20);
  check('Threshold precision allocation',t.resistorInitialTolerance===.001 && t.resistorTcrPpmC===25);
  check('PNP/reset resistor binding',model.components.get('Q4')?.value==='MMBT5401LT1G' && model.components.get('R36')?.value==='1k 1%');
  return {assertions:checks.length,checks,errors};
}
function cloneModel(m) {
  const cp=x=>JSON.parse(JSON.stringify(x));
  return {...m,sheets:m.sheets.map(s=>({...s,ast:cp(s.ast)})),
    components:new Map([...m.components].map(([r,c])=>[r,{...c,ast:cp(c.ast),pins:cp(c.pins)}]))};
}
function mutations(model,baseline,expected,native=null) {
  const results=[];
  const mutate=(name,fn,alterManifest)=>{
    const m=cloneModel(model),e=JSON.parse(JSON.stringify(expected));fn(m);if(alterManifest)alterManifest(e);
    results.push({name,pass:inspect(m,baseline,e).errors.length+calculationBindings(m).errors.length>0});
  };
  const sn=(m,r,n,name)=>{pin(m,r,n).net=name;},sv=(m,r,value)=>{m.components.get(r).value=value;};
  mutate('isolation cathode bypass',m=>sn(m,'U1',4,'MOTOR_BUS'));
  mutate('isolation drain bypass',m=>sn(m,'Q1',5,'MOTOR_BUS'));
  mutate('old brake bias upstream',m=>sn(m,'U2',8,'INPUT_X'));
  mutate('old divider value',m=>sv(m,'R20','91k 0.1% 25ppm'));
  mutate('old footprint changed',m=>{m.components.get('R20').footprint='R_0805';});
  mutate('old UUID changed',m=>{child(m.components.get('Q1').ast,'uuid')[1]='changed';});
  mutate('old placement changed',m=>{child(m.components.get('Q1').ast,'at')[1]='191';});
  mutate('old pin UUID changed',m=>{child(children(m.components.get('Q1').ast,'pin')[0],'uuid')[1]='changed';});
  mutate('old component missing',m=>m.components.delete('U3'));
  mutate('new pull-down missing',m=>m.components.delete('R33'));
  mutate('new reference renamed',m=>{const c=m.components.get('R31');m.components.delete('R31');c.ref='R99';m.components.set('R99',c);});
  mutate('VIN SENSE swap',m=>{sn(m,'U6',1,'INPUT_X');sn(m,'U6',2,'HS_SENSE');});
  mutate('pass source drain swap',m=>{sn(m,'Q3',1,'HS_SENSE');sn(m,'Q3',5,'MOTOR_BUS');});
  mutate('power resistor decade error',m=>sv(m,'R31','8.2k 1%'));
  mutate('old 2.2uF TIMER',m=>sv(m,'C30','2.2uF X7R 50V'));
  mutate('CdV value wrong',m=>sv(m,'C31','33nF X7R 100V'));
  mutate('PNP E C swap',m=>{sn(m,'Q4',2,'PGND');sn(m,'Q4',3,'SLEW_CAP');});
  mutate('PNP base bypasses R36',m=>sn(m,'Q4',1,'HS_GATE'));
  mutate('slew diode reversed',m=>{sn(m,'D3',1,'HS_GATE');sn(m,'D3',2,'SLEW_CAP');});
  mutate('CdV returned to OUT',m=>sn(m,'C31',2,'MOTOR_BUS'));
  mutate('raw diode reversed',m=>{sn(m,'D2',1,'RAW_SENSE');sn(m,'D2',3,'PSU_POS_FUSED');});
  mutate('BAS116 NC grounded',m=>sn(m,'D2',2,'PGND'));
  mutate('BAS116 NC type wrong',m=>{pin(m,'D2',2).type='passive';});
  mutate('OVLO from backdriven X',m=>sn(m,'R34',1,'INPUT_X'));
  mutate('UVLO from backdriven X',m=>sn(m,'R32',1,'INPUT_X'));
  mutate('RUN pull-down wrong side',m=>sn(m,'R33',1,'RUN_FEED'));
  mutate('PGD drives brake',m=>sn(m,'U6',8,'BRAKE_REQ'));
  mutate('PGD pulled to 10 V',m=>sn(m,'R37',1,'BIAS10'));
  mutate('drain bypass wrong net',m=>sn(m,'C32',1,'MOTOR_BUS'));
  mutate('VIN bypass wrong net',m=>sn(m,'C33',1,'PSU_POS_FUSED'));
  mutate('bus negative clamp reversed',m=>{sn(m,'D5',1,'PGND');sn(m,'D5',2,'MOTOR_BUS');});
  mutate('Q3 footprint silently assigned',m=>{m.components.get('Q3').footprint='PowerPAK_SO8';});
  mutate('power flag missing',m=>m.components.delete('#FLG04'));
  mutate('matching manifest cannot bless bad CdV',m=>sn(m,'C31',2,'MOTOR_BUS'),e=>{e.C31[1]['2']='MOTOR_BUS';});
  mutate('matching manifest cannot bless bad PNP',m=>sn(m,'Q4',2,'PGND'),e=>{e.Q4[1]['2']='PGND';});
  if(native){
    const cp=()=>({components:new Map([...native.components].map(([k,v])=>[k,{...v}])),
      nets:new Map([...native.nets].map(([k,v])=>[k,v.slice()])),nodes:new Map([...native.nodes].map(([k,v])=>[k,{...v}]))});
    const mn=(name,fn)=>{const n=cp();fn(n);results.push({name,pass:inspectNative(model,n).errors.length>0});};
    mn('native value mismatch',n=>{n.components.get('R31').value='8.2k';});
    mn('native component missing',n=>n.components.delete('C31'));
    mn('native pin net mismatch',n=>{n.nodes.get('Q3.5').net='MOTOR_BUS';});
    mn('native NC node missing',n=>n.nodes.delete('D2.2'));
    mn('native NC type mismatch',n=>{n.nodes.get('D2.2').type='passive';});
    mn('native NC grounded',n=>{n.nodes.get('D2.2').net='PGND';});
    mn('native extra pin',n=>n.nodes.set('U6.11',{ref:'U6',number:'11',net:'PGND',type:'input'}));
  }
  return {pass:results.every(x=>x.pass),count:results.length,results};
}
function run(dir=DEFAULT_DIR,tests=false,options={}) {
  if(typeof dir!=='string')throw Error('dir must be a path string');
  for(const k of Object.keys(options))if(k!=='nativeXmlPath')throw Error('Unknown option: '+k);
  dir=path.resolve(dir);
  const model=analyze(dir,'power_guard.kicad_sch'),baseline=readBaseline(dir),expected=readExpected(dir);
  const inspected=inspect(model,baseline,expected),bindings=calculationBindings(model);
  let native=null,nativeCheck={performed:false,status:'NOT_REQUESTED',errors:[],note:'Use --native-xml PATH; this tool never launches KiCad.'};
  if(options.nativeXmlPath){
    const nativePath=path.resolve(options.nativeXmlPath);
    try{native=parseNativeXml(fs.readFileSync(nativePath,'utf8'));nativeCheck={...inspectNative(model,native),path:nativePath};}
    catch(error){nativeCheck={performed:true,path:nativePath,status:'FAIL',errors:[error.message]};}
  }
  const errors=[...inspected.errors,...bindings.errors,...nativeCheck.errors];
  const mutationTests=tests?mutations(model,baseline,expected,native):null;
  const calculationTests=tests?{brake:brake.selfTest(),slew:slew.selfTest(),thresholds:thresholds.selfTest()}:null;
  if(mutationTests&&!mutationTests.pass)errors.push('Mutation tests failed: '+mutationTests.results.filter(x=>!x.pass).map(x=>x.name).join('; '));
  if(calculationTests){
    for(const [name,r]of Object.entries(calculationTests))if(!r.pass)errors.push(name+' calculation tests failed');
    if(calculationTests.slew.count!==45)errors.push('Slew regression scope differs from 45 reviewed checks');
    if(calculationTests.thresholds.count!==37)errors.push('Threshold regression scope differs from 37 reviewed checks');
  }
  const openGates=[
    'Staged P5 draft only: no fabrication, purchase, energization or motor-motion approval.',
    'Native XML equality is not ERC. This validator executes no native KiCad/SPICE; native ERC/render evidence and file hashes are separate.',
    'Original P2 brake startup, LM393B low-rail behavior, UCC27517 transition, PG/reference ramp and brownout require verified models/tests.',
    '9 W standby, 5 mF bus, 264..396 nF CdV and TIMER effective +/-10% are planning allocations, not verified actual component/system bounds.',
    'Hot SOA/thermal, gate leakage, limiter dynamics, short overshoot and turnoff tail remain unqualified; graph screening is not certification.',
    'Q3 LFPAK56E mounting-base pad5 mapping/land pattern is TBD. C30/C31 exact MPNs, DC bias, temperature and ageing remain open.',
    'D1/D4/D5, brake resistor, DC fuse, connectors and supply/cable/clamp coordination remain unselected/unqualified.',
    'R32 0603 power/pulse derating is not certified for continuous 60 V or a shorted UVLO pin; a stress calculation is not a resistor rating.',
    'LM74700/LM5069 reverse bus current, unpowered pins, VIN-SENSE +/-0.3 V and gate clamp currents require transient verification.',
    'J4 requests input RUN/OFF only. Welded contact is undetected; supply restoration may restart charging. PGD/J5 is diagnostic, never ARM.',
    '12 V operation, isolated-joint regeneration, motor temperature and gravity/robot safety remain separate open gates.'
  ];
  return {status:errors.length?'FAIL':'PASS_P5_STATIC_DRAFT_ONLY_NOT_PROTECTION_READY',revision:'P5-DRAFT',qualified:false,pass:errors.length===0,
    assertions:inspected.assertions+bindings.assertions+(nativeCheck.assertions||0),errors,sheets:model.sheets.length,components:model.components.size,
    physicalComponents:physical(model).length,flags:model.components.size-physical(model).length,namedNets:model.nets.size,
    archive:{directory:baselineDir(dir),physicalComponents:inspected.archivePhysicalCount,
      source:'Actual archived schematic analysis, not the archived checker or new expected manifest.',allowedChanges:inspected.allowedChanges},
    bindings,nativeCrosscheck:nativeCheck,mutationTests,calculationTests,openGates};
}
function selfTest(dir=DEFAULT_DIR,options={}){return run(dir,true,options);}
module.exports={run,inspect,selfTest,parseNativeXml,inspectNative,calculationBindings};
if(require.main===module){
  const args=process.argv.slice(2);let tests=false,strict=false,nativeXmlPath;
  try{
    for(let i=0;i<args.length;i++){
      if(args[i]==='--self-test')tests=true;
      else if(args[i]==='--strict')strict=true;
      else if(args[i]==='--native-xml'&&args[i+1]&&!args[i+1].startsWith('--'))nativeXmlPath=args[++i];
      else throw Error('Usage: node validate_guard.js [--self-test] [--strict] [--native-xml PATH]');
    }
    const r=run(DEFAULT_DIR,tests,nativeXmlPath?{nativeXmlPath}:{});
    process.stdout.write(JSON.stringify(r,null,2)+'\n');
    if(!r.pass||(strict&&!r.qualified))process.exitCode=1;
  }catch(error){process.stderr.write(error.message+'\n');process.exitCode=2;}
}
