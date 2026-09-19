// E10 topology/preservation checks. Native ERC and physical validation are separate.
const fs=require('fs'),path=require('path');
const g=require('./schematic_static');
const dir=path.resolve(process.argv[2]||'hardware/controller/verification/e10/candidate');
const base=g.analyze(path.resolve('hardware/controller/verification/s3/candidate11'));
const now=g.analyze(dir);let count=0;const errors=[...base.errors,...now.errors];
const check=(ok,msg)=>{count++;if(!ok)errors.push(msg)};
const pin=(r,n)=>r.components.get(n.slice(0,n.lastIndexOf('.')))?.pins.find(p=>p.number===n.slice(n.lastIndexOf('.')+1));
const real=r=>[...r.components.values()].filter(c=>!c.ref.startsWith('#'));
const changed=new Set(['U1.59','L1.2','C22.1','R3.1']);
const retained=new Set(real(base).flatMap(c=>c.pins.map(p=>c.ref+'.'+p.number)).filter(n=>!changed.has(n)));
function members(r,n,only){const p=pin(r,n);return r.pins.filter(x=>x.net===p.net).map(x=>x.ref+'.'+x.number).filter(x=>!only||only.has(x)).sort().join('|')}
for(const c of real(base)){
 const d=now.components.get(c.ref);check(!!d,'Lost '+c.ref);if(!d)continue;
 for(const k of ['value','footprint'])check(c[k]===d[k],c.ref+' changed '+k);
 for(const k of ['uuid','dnp'])check(g.value(c.ast,k)===g.value(d.ast,k),c.ref+' changed '+k);
 for(const p of c.pins){const n=c.ref+'.'+p.number;check(!!pin(now,n),'Lost pin '+n);if(retained.has(n))check(members(base,n,retained)===members(now,n,retained),'Unplanned connectivity change at '+n);}
}
const net=(name,nodes,exact=false)=>{for(const n of nodes)check(pin(now,n)?.net===name,name+' wrong at '+n);if(exact)check(members(now,nodes[0]).split('|').filter(n=>!n.startsWith('#')).join('|')===[...nodes].sort().join('|'),'Unexpected member of '+name)};
net('BUCK_3V3',['L1.2','C22.1','R3.1','U602.3','U602.5','R601.1','C603.1','U603.5','C604.1'],true);
net('USB_3V3',['U601.5','C602.1','R604.1','U602.6'],true);
net('MCU_DRV_EN',['U1.59','U603.3','R603.1'],true);
net('DRV_EN',['U603.4','U2.33','R8.1'],true);
net('USB_NO_VBUS',['U1.2','Q501.3','R505.2','U502.6','U603.6'],true);
net('MUX_PR1',['U602.4','R601.2','R602.1'],true);
net('USB_VBUS',['J6.A4','J6.A9','J6.B4','J6.B9','C501.1','U501.5','R503.1','U601.1','U601.3','C601.1'],true);
net('+3.3V',['U602.2','U602.7','U1.1','U1.16','U1.32','U1.48','U1.64','U3.3','U3.5','U4.11','U4.12','C5.1']);
net('GND',['U601.2','U602.1','U603.1','U603.2','C601.2','C602.2','C603.2','C604.2','R602.2','R603.2','R604.2']);
for(const n of ['U601.4','U602.8'])check(pin(now,n)?.net===n,n+' must be NC');
for(const [r,v] of Object.entries({U601:'TPS7A2033PDBVR',U602:'TPS2116DRLR',U603:'SN74LVC1G97DCKR',R601:'182k 1%',R602:'100k 1%',R603:'10k 1%',R604:'100k 1%'}))check(now.components.get(r)?.value===v,r+' part/value');
check(real(now).length===125,'Expected 125 real symbols');check(now.sheets.length===9,'Expected 9 sheets');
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
console.log(JSON.stringify({revision:'E10-DRAFT',pass:!errors.length,checks:count,sheets:now.sheets.length,components:real(now).length,nativeCompared:!!process.argv[3],errors,hardwareQualified:false},null,2));
if(errors.length)process.exitCode=1;
