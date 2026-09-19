// E11 topology/preservation checks. Native ERC and physical validation are separate.
const fs=require('fs'),path=require('path');
const g=require('./schematic_static');
const dir=path.resolve(process.argv[2]||'hardware/controller/verification/e11/candidate');
const base=g.analyze(path.resolve('hardware/controller/verification/e10/candidate'));
const now=g.analyze(dir);let count=0;const errors=[...base.errors,...now.errors];
const check=(ok,msg)=>{count++;if(!ok)errors.push(msg)};
const pin=(r,n)=>r.components.get(n.slice(0,n.lastIndexOf('.')))?.pins.find(p=>p.number===n.slice(n.lastIndexOf('.')+1));
const real=r=>[...r.components.values()].filter(c=>!c.ref.startsWith('#'));
const changed=new Set(['U603.3','U603.4','U603.5','C604.1']);
const retained=new Set(real(base).flatMap(c=>c.pins.map(p=>c.ref+'.'+p.number)).filter(n=>!changed.has(n)));
function members(r,n,only){const p=pin(r,n);return r.pins.filter(x=>x.net===p.net).map(x=>x.ref+'.'+x.number).filter(x=>!only||only.has(x)).sort().join('|')}
for(const c of real(base)){
 const d=now.components.get(c.ref);check(!!d,'Lost '+c.ref);if(!d)continue;
 for(const k of ['value','footprint'])check((c.ref==='U601'&&k==='value')||c[k]===d[k],c.ref+' changed '+k);
 for(const k of ['uuid','dnp'])check(g.value(c.ast,k)===g.value(d.ast,k),c.ref+' changed '+k);
 for(const p of c.pins){const n=c.ref+'.'+p.number;check(!!pin(now,n),'Lost pin '+n);if(retained.has(n))check(members(base,n,retained)===members(now,n,retained),'Unplanned connectivity change at '+n);}
}
const net=(name,nodes,exact=false)=>{for(const n of nodes)check(pin(now,n)?.net===name,name+' wrong at '+n);if(exact)check(members(now,nodes[0]).split('|').filter(n=>!n.startsWith('#')).join('|')===[...nodes].sort().join('|'),'Unexpected member of '+name)};
net('BUCK_3V3',['L1.2','C22.1','R3.1','U602.3','U602.5','R601.1','C603.1','R605.1'],true);
net('USB_3V3',['U601.5','C602.1','R604.1','U602.6'],true);
net('MCU_DRV_EN',['U1.59','U605.3','U606.1','R603.1'],true);
net('DRV_EN',['U606.4','U2.33','R8.1','TP603.1'],true);
net('USB_NO_VBUS',['U1.2','Q501.3','R505.2','U502.6','U603.6'],true);
net('MUX_PR1',['U602.4','R601.2','R602.1'],true);
net('USB_VBUS',['J6.A4','J6.A9','J6.B4','J6.B9','C501.1','U501.5','R503.1','U601.1','U601.3','C601.1'],true);
net('+3.3V',['U602.2','U602.7','U1.1','U1.16','U1.32','U1.48','U1.64','U3.3','U3.5','U4.11','U4.12','C5.1']);
net('GND',['U601.2','U602.1','U603.1','U603.2','C601.2','C602.2','C603.2','C604.2','R602.2','R603.2','R604.2']);
for(const n of ['U601.4','U602.8','U604.4','U605.6','U605.8','U605.9','U607.4'])check(pin(now,n)?.net===n,n+' must be NC');
for(const [r,v] of Object.entries({U601:'TPS73133DBVR',U602:'TPS2116DRLR',U603:'SN74LVC1G97DCKR',R601:'182k 1%',R602:'100k 1%',R603:'10k 1%',R604:'100k 1%',U604:'TPS3808G01DBVR',U605:'SN74HCS74PWR',U606:'SN74LVC1G08DBVR',R605:'61.9k 0.1%',R606:'10k 0.1%',R607:'10k 1%',C608:'1nF 50V C0G'}))check(now.components.get(r)?.value===v,r+' part/value');
net('NRST',['U1.7','SW1.2','C13.1','J1.4','U603.3']);
net('ARM_MR_N',['U603.4','U604.3','U607.3'],true);
net('ARM_CLEAR_N',['U604.1','U607.1','R607.2','U605.1','TP601.1'],true);
net('ARM_LATCH_Q',['U605.5','U606.2','TP602.1'],true);
net('BUCK_SENSE',['R605.2','R606.1','C608.1','U604.5'],true);
net('+3.3V',['U603.5','C604.1','U604.6','U605.2','U605.4','U605.10','U605.14','U606.5','R607.1','C605.1','C606.1','C607.1']);
net('GND',['U604.2','U605.7','U605.11','U605.12','U605.13','U606.3','R606.2','C605.2','C606.2','C607.2','C608.2']);
net('VMOT_ARM_SENSE',['R608.2','R609.1','C610.1','U607.5'],true);
net('VMOT',['R608.1']);net('+3.3V',['U607.6','C609.1']);net('GND',['U607.2','R609.2','C609.2','C610.2']);
for(const [r,v] of Object.entries({U607:'TPS3808G01DBVR',R608:'221k 0.1%',R609:'10k 0.1%',C609:'100nF 16V X7R',C610:'1nF 50V C0G'}))check(now.components.get(r)?.value===v,r+' part/value');
check(real(now).length===143,'Expected 143 real symbols');check(now.sheets.length===10,'Expected 10 sheets');
for(const ref of ['TP601','TP602','TP603'])check(g.value(now.components.get(ref).ast,'in_bom')==='no',ref+' must be excluded from BOM');
// Independent manufacturer pin table for the project-specific complete HCS74 symbol.
const hcs=now.components.get('U605');
const expectedPins={'1':'~{1CLR}','2':'1D','3':'1CLK','4':'~{1PRE}','5':'1Q','6':'~{1Q}','7':'GND','8':'~{2Q}','9':'2Q','10':'~{2PRE}','11':'2CLK','12':'2D','13':'~{2CLR}','14':'VCC'};
const sch=now.sheets.find(sh=>sh.file.endsWith('rearm_interlock.kicad_sch'));
const lib=g.children(g.child(g.parse(sch.text),'lib_symbols'),'symbol').find(l=>l[1]==='MotorDriver_Custom:SN74HCS74PWR');
for(const body of g.children(lib,'symbol'))for(const p of g.children(body,'pin'))check(g.value(p,'name')===expectedPins[g.value(p,'number')],'HCS74 manufacturer pin mapping '+g.value(p,'number'));
const supervisor=g.children(g.child(g.parse(sch.text),'lib_symbols'),'symbol').find(l=>l[1]==='MotorDriver_Custom:TPS3808G01DBV');
const supervisorPins={'1':'~{RESET}','2':'GND','3':'~{MR}','4':'CT','5':'SENSE','6':'VDD'};
for(const body of g.children(supervisor,'symbol'))for(const p of g.children(body,'pin')){
 check(g.value(p,'name')===supervisorPins[g.value(p,'number')],'Supervisor manufacturer pin '+g.value(p,'number'));
 if(g.value(p,'number')==='1')check(p[1]==='open_collector','Shared supervisor RESET must be open drain');
}

const fpRoot=process.env.KICAD10_FOOTPRINT_DIR;if(!fpRoot)throw Error('Set KICAD10_FOOTPRINT_DIR');
for(const c of real(now)){
 const [lib,name]=c.footprint.split(':');const file=path.join(lib==='MotorDriver_Footprints'?dir:fpRoot,lib+'.pretty',name+'.kicad_mod');
 check(fs.existsSync(file),'Missing footprint '+c.ref);if(!fs.existsSync(file))continue;
 const pads=new Set(g.children(g.parse(fs.readFileSync(file,'utf8')),'pad').map(p=>p[1]).filter(n=>n&&!(n==='MP'&&['J1','J3'].includes(c.ref))));const pins=new Set(c.pins.map(p=>p.number));
 check([...pins].every(n=>pads.has(n))&&[...pads].every(n=>pins.has(n)),'Pad-number mismatch '+c.ref);
}
// Compare connectivity independently exported by the native KiCad parser, if supplied.
if(process.argv[3]){
 const xml=fs.readFileSync(process.argv[3],'utf8'),native=new Map();
 for(const m of xml.matchAll(/<net\s[^>]*>([\s\S]*?)<\/net>/g)){
  const nodes=[...m[1].matchAll(/<node\s+ref="([^"]+)"\s+pin="([^"]+)"[^>]*\/?\s*>/g)].map(x=>x[1]+'.'+x[2]).filter(n=>!n.startsWith('#')).sort();for(const n of nodes)native.set(n,nodes.join('|'));
 }
 check(native.size>300,'Native XML unexpectedly small');
 for(const c of real(now))for(const p of c.pins){const n=c.ref+'.'+p.number;const expected=members(now,n).split('|').filter(n=>!n.startsWith('#')).join('|');check(native.get(n)===expected,'Native/static disagreement '+n);}
}
console.log(JSON.stringify({revision:'E11-DRAFT',pass:!errors.length,checks:count,sheets:now.sheets.length,components:real(now).length,nativeCompared:!!process.argv[3],errors,hardwareQualified:false},null,2));
if(errors.length)process.exitCode=1;
