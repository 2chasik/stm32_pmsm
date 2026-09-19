'use strict';
// Independent physical-pin and native-net contract. No CAD writes.
const fs=require('fs'),path=require('path'),g=require('../../controller/tools/schematic_static');
const dir=path.resolve(process.argv[2]||'hardware/power_guard/verification/p6/candidate-final');
const base=g.analyze('hardware/power_guard','power_guard.kicad_sch');
const now=g.analyze(dir,'power_guard.kicad_sch'),errors=[...now.errors];let checks=0;
const check=(v,m)=>{checks++;if(!v)errors.push(m);};
const real=[...now.components.values()].filter(c=>!c.ref.startsWith('#'));
const pin=n=>{let i=n.lastIndexOf('.');return now.components.get(n.slice(0,i))?.pins.find(p=>p.number===n.slice(i+1));};
const net=(n,ps)=>ps.forEach(p=>check(pin(p)?.net===n,n+' at '+p));
const value=(r,v)=>check(now.components.get(r)?.value===v,'Value '+r);
const component=(r,mpn,mapping)=>{value(r,mpn);for(const [p,n]of Object.entries(mapping))n===null?check(pin(r+'.'+p)?.net===r+'.'+p,'NC '+r+'.'+p):net(n,[r+'.'+p]);};
check(now.sheets.length===11,'11 sheets');check(real.length===188,'188 real symbols');
for(const old of [...base.components.values()].filter(c=>!c.ref.startsWith('#'))){
 const c=now.components.get(old.ref);check(!!c,'Lost '+old.ref);if(!c)continue;
 check(g.value(c.ast,'uuid')===g.value(old.ast,'uuid'),'Changed UUID '+old.ref);
 check(g.value(c.ast,'dnp')===g.value(old.ast,'dnp'),'DNP '+old.ref);
 for(const p of old.pins){
  // Package substitutions intentionally replace full pin maps below.
  if(['U2','D1','D5'].includes(old.ref)||old.ref==='J1'&&p.number==='1')continue;
  check(pin(old.ref+'.'+p.number)?.net===p.net,'Unexpected old pin change '+old.ref+'.'+p.number);
 }
}
component('U2','LT3013EFE#PBF',{1:'PGND',2:null,3:'BIAS10',4:'BIAS10',5:'BIAS_FB',6:'PGND',7:'BIAS_PG',8:'PGND',9:'PGND',10:'PG_DELAY',11:'BIAS_EN',12:null,13:'MOTOR_BUS',14:'MOTOR_BUS',15:null,16:'PGND',17:'PGND'});
component('U7','TPS3700DDCR',{1:'BRAKE_REQ',2:'PGND',3:'REF_WIN_UV',4:'REF_WIN_OV',5:'BIAS10',6:'BRAKE_REQ'});
component('U8','SN74LVC1G07DBVR',{1:null,2:'BIAS_PG',3:'PGND',4:'BRAKE_REQ',5:'VREF2V5'});
for(const [r,v]of Object.entries({R10:'70.6k 0.1% 25ppm',R14:'6.8k 1%',R20:'101k 0.1% 25ppm',R23:'12k 1%',R27:'8.2k 1%',R30:'4mR 1% 3W',R31:'82k 1%',C30:'10nF C0G 50V',C12:'100nF C0G 50V',C11:'EEUFR1E470 47uF 25V',R40:'54.9k 0.1% 25ppm',R41:'825R 0.1% 25ppm',R42:'10k 0.1% 25ppm',R43:'68k 1%',D4:'SMCJ26A-E3/57T',F0:'3403.0286.23 16A T'}))value(r,v);
net('PSU_RAW',['J1.1','F0.1']);net('PSU_POS_FUSED',['F0.2']);
net('VREF2V5',['R40.1','R43.1','C41.1']);net('REF_WIN_UV',['R40.2','R41.1']);net('REF_WIN_OV',['R41.2','R42.1']);
net('BIAS_PG',['R43.2']);net('BRAKE_REQ',['R27.1']);net('PGND',['R27.2','R42.2','C40.2','C41.2']);
net('BIAS10',['C40.1']);net('INPUT_X',['D4.1']);net('PGND',['D4.2']);
function diode(r,k,a){component(r,'STPS30M60SG-TR',{1:a,2:k,3:a});}
diode('D1','MOTOR_BUS','BRK_SW');diode('D5','MOTOR_BUS','PGND');
for(const r of ['Q1','Q2','Q3'])value(r,'PSMN4R8-100YSE');
for(let i=1;i<=6;i++){
 const b=i*100,n=s=>'B'+i+'_'+s;
 component('U'+b,'LM5069MM-1/NOPB',{1:n('SENSE'),2:n('IN'),3:n('UV'),4:n('OV'),5:'PGND',6:n('TIMER'),7:n('PWR'),8:n('PGD'),9:n('OUT'),10:n('GATE')});
 component('Q'+b,'PSMN4R8-100YSE',{1:n('OUT'),2:n('OUT'),3:n('OUT'),4:n('GATE'),5:n('SENSE')});
 component('Q'+(b+1),'MMBT5401LT1G',{1:n('BASE'),2:n('SLEW'),3:'PGND'});
 component('F'+i,'3403.0284.23 10A T',{1:'MOTOR_BUS',2:n('IN')});
 component('R'+b,'4mR 1% 3W',{1:n('IN'),2:n('SENSE')});
 for(const[j,v,a,z]of [[1,'33k 1%','PWR',null],[2,'1k 1%','GATE','BASE'],[3,'100k 0.1% 25ppm','IN','UV'],[4,'43.2k 0.1% 25ppm','UV',null],[5,'100k 0.1% 25ppm','IN','OV'],[6,'9.53k 0.1% 25ppm','OV',null]])component('R'+(b+j),v,{1:n(a),2:z?n(z):'PGND'});
 component('R'+(b+7),'10k 1%',{1:'DIAG_3V3',2:n('PGD')});
 for(const[j,v,k]of [[0,'10nF C0G 50V','TIMER'],[1,'100nF C0G 100V','SLEW'],[2,'100nF 63V X7R','IN']])component('C'+(b+j),v,{1:n(k),2:'PGND'});
 component('D'+(b+1),'1N4148W-7-F',{1:n('SLEW'),2:n('GATE')});
 diode('D'+(b+2),n('OUT'),'PGND');diode('D'+(b+3),'MOTOR_BUS',n('OUT'));
 component('J'+b,'MKDS 3/2-5.08 / 1711725',{1:n('OUT'),2:'PGND'});
 component('SW'+i,'BRANCH RESET',{1:n('UV'),2:'PGND'});
}
// Full physical-pin numbering, not a package-body/land-pattern qualification.
const fpRoot=process.env.KICAD10_FOOTPRINT_DIR;if(!fpRoot)throw Error('Set KICAD10_FOOTPRINT_DIR');
for(const c of real){
 const [lib,name]=c.footprint.split(':');const f=path.join(lib==='P6_Footprints'?dir:fpRoot,lib+'.pretty',name+'.kicad_mod');
 check(fs.existsSync(f),'Missing footprint '+c.ref);if(!fs.existsSync(f))continue;
 const pads=new Set(g.children(g.parse(fs.readFileSync(f,'utf8')),'pad').map(p=>p[1]).filter(Boolean));const pins=new Set(c.pins.map(p=>p.number));
 check([...pins].every(n=>pads.has(n))&&[...pads].every(n=>pins.has(n)),'Physical pad numbers '+c.ref);
}
check(fs.readFileSync(dir+'/power_guard.kicad_pro','utf8')===fs.readFileSync('hardware/power_guard/power_guard.kicad_pro','utf8'),'ERC/project settings changed');
if(process.argv[3]){
 const native=new Map(),xml=fs.readFileSync(process.argv[3],'utf8');
 for(const m of xml.matchAll(/<net\s[^>]*>([\s\S]*?)<\/net>/g)){const ns=[...m[1].matchAll(/<node\s+ref="([^"]+)"\s+pin="([^"]+)"[^>]*\/?\s*>/g)].map(x=>x[1]+'.'+x[2]).filter(n=>!n.startsWith('#')).sort();for(const n of ns)native.set(n,ns.join('|'));}
 check(native.size>400,'Native file too small');
 for(const c of real)for(const p of c.pins){const ns=now.pins.filter(x=>x.net===p.net&&!x.ref.startsWith('#')).map(x=>x.ref+'.'+x.number).sort().join('|');check(native.get(c.ref+'.'+p.number)===ns,'Native mismatch '+c.ref+'.'+p.number);}
}
console.log(JSON.stringify({revision:'P6-DRAFT',pass:errors.length===0,checks,sheets:now.sheets.length,components:real.length,nativeCompared:!!process.argv[3],errors,hardwareQualified:false,landPatternsQualified:false},null,2));
if(errors.length)process.exitCode=1;
