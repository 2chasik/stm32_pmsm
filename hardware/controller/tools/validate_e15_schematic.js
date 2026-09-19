// E15 topology/preservation checks. Native ERC and physical validation are separate.
const fs=require('fs'),path=require('path');
const g=require('./schematic_static');
const dir=path.resolve(process.argv[2]||'hardware/controller/verification/e15/candidate');
const base=g.analyze(path.resolve('hardware/controller/verification/e14/candidate'));
const now=g.analyze(dir);let count=0;const errors=[...base.errors,...now.errors];
const check=(ok,msg)=>{count++;if(!ok)errors.push(msg)};
const pin=(r,n)=>r.components.get(n.slice(0,n.lastIndexOf('.')))?.pins.find(p=>p.number===n.slice(n.lastIndexOf('.')+1));
const real=r=>[...r.components.values()].filter(c=>!c.ref.startsWith('#'));
const changed=new Set([...Array.from({length:6},(_,i)=>'U2.'+(37+i)),...['23','24','25','28','29','30','31','32'].map(n=>'U2.'+n),'R6.1','R6.2','R7.1','R7.2','R9.1','R9.2','R506.1']);
const retained=new Set(real(base).flatMap(c=>c.pins.map(p=>c.ref+'.'+p.number)).filter(n=>!changed.has(n)));
function members(r,n,only){const p=pin(r,n);return r.pins.filter(x=>x.net===p.net).map(x=>x.ref+'.'+x.number).filter(x=>!only||only.has(x)).sort().join('|')}
for(const c of real(base)){
 const d=now.components.get(c.ref);check(!!d,'Lost '+c.ref);if(!d)continue;
 for(const k of ['value','footprint'])check(((['C602'].includes(c.ref)&&k==='value')||([].includes(c.ref)&&k==='footprint'))||c[k]===d[k],c.ref+' changed '+k);
 for(const k of ['uuid','dnp'])check(g.value(c.ast,k)===g.value(d.ast,k),c.ref+' changed '+k);
 for(const p of c.pins){const n=c.ref+'.'+p.number;check(!!pin(now,n),'Lost pin '+n);if(retained.has(n))check(members(base,n,retained)===members(now,n,retained),'Unplanned connectivity change at '+n);}
}
const net=(name,nodes,exact=false)=>{for(const n of nodes)check(pin(now,n)?.net===name,name+' wrong at '+n);if(exact)check(members(now,nodes[0]).split('|').filter(n=>!n.startsWith('#')).join('|')===[...nodes].sort().join('|'),'Unexpected member of '+name)};
net('BUCK_3V3',['L1.2','C22.1','C802.1','R3.1','U602.3','U602.5','R601.1','C603.1','R605.1','U4.11','U4.12','C303.1','C304.1','R306.1','U701.20','U702.5','C701.1','C702.1','R701.1','R702.1','U901.20','U902.20','C901.1','C902.1','R6.2','R7.2','R9.2'],true);
net('USB_3V3',['U601.5','C602.1','R604.1','U602.6'],true);
net('MCU_DRV_EN',['U1.59','U605.3','U606.1','R603.1'],true);
net('DRV_EN',['U606.4','U2.33','R8.1','TP603.1'],true);
net('USB_NO_VBUS',['U1.2','Q501.3','R505.2','U502.6','U603.6'],true);
net('MUX_PR1',['U602.4','R601.2','R602.1'],true);
net('USB_VBUS',['J6.A4','J6.A9','J6.B4','J6.B9','C501.1','U501.5','R503.1','U801.1','R801.1'],true);
net('+3.3V',['U602.2','U602.7','U1.1','U1.16','U1.32','U1.48','U1.64','U3.3','U3.5','C5.1']);
net('GND',['U601.2','U602.1','U603.1','U603.2','C601.2','C602.2','C603.2','C604.2','R602.2','R603.2','R604.2']);
for(const n of ['U601.4','U602.8','U604.4','U605.6','U605.8','U605.9','U607.4'])check(pin(now,n)?.net===n,n+' must be NC');
for(const [r,v] of Object.entries({U601:'TPS70933DBVR',U602:'TPS2116DRLR',U603:'SN74LVC1G97DCKR',R601:'182k 1%',R602:'100k 1%',R603:'10k 1%',R604:'100k 1%',U604:'TPS3808G01DBVR',U605:'SN74HCS74PWR',U606:'SN74LVC1G08DBVR',R605:'61.9k 0.1%',R606:'10k 0.1%',R607:'47k 1%',C608:'1nF 50V C0G'}))check(now.components.get(r)?.value===v,r+' part/value');
net('NRST',['U1.7','SW1.2','C13.1','J1.4','U603.3']);
net('ARM_MR_N',['U603.4','U604.3','U607.3'],true);
net('ARM_CLEAR_N',['U604.1','U607.1','R607.2','U605.1','TP601.1','U702.2','U703.3'],true);
net('ARM_LATCH_Q',['U605.5','U606.2','TP602.1'],true);
net('BUCK_SENSE',['R605.2','R606.1','C608.1','U604.5'],true);
net('+3.3V',['U603.5','C604.1','U604.6','U605.2','U605.4','U605.10','U605.14','U606.5','R607.1','C605.1','C606.1','C607.1']);
net('GND',['U604.2','U605.7','U605.11','U605.12','U605.13','U606.3','R606.2','C605.2','C606.2','C607.2','C608.2']);
net('VMOT_ARM_SENSE',['R608.2','R609.1','C610.1','U607.5'],true);
net('VMOT',['R608.1']);net('+3.3V',['U607.6','C609.1']);net('GND',['U607.2','R609.2','C609.2','C610.2']);
for(const [r,v] of Object.entries({U607:'TPS3808G01DBVR',R608:'221k 0.1%',R609:'10k 0.1%',C609:'100nF 16V X7R',C610:'1nF 50V C0G'}))check(now.components.get(r)?.value===v,r+' part/value');
check(real(now).length===185,'Expected 185 real symbols');check(now.sheets.length===13,'Expected 13 sheets');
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


net('PERIPH_ISOLATE',['U701.19','U702.4','R701.2','U901.19','U902.19'],true);
net('DRV_VREF',['U703.6','U2.26','C19.1','R710.1','R711.1','R506.1'],true);
net('DRV_VREF_DISCHARGE',['U703.5','R711.2'],true);
check(now.components.get('R711')?.value==='100R 1%','R711 discharge resistance');
net('+3.3VA',['U703.1','C703.1','FB1.2']);
net('VBUS_DIV_RAW',['R401.2','R402.1','U701.11'],true);
net('VBUS_SENSE',['U1.11','C401.1','R709.1','U701.9'],true);
net('ENC_SCK_DC',['U701.18','U4.2','R703.1'],true);
net('ENC_MOSI_DC',['U701.17','U4.4','R704.1'],true);
net('ENC_CS_DC',['U701.16','U4.1','R306.2'],true);
net('ENC_MISO_DC',['U701.15','R307.1','R705.1'],true);
net('ENC_MISO_RAW',['R307.2','U4.3'],true);
for(const [name,p,r] of [['ENC_A_DC','14','R706'],['ENC_B_DC','13','R707'],['ENC_Z_DC','12','R708']])net(name,['U701.'+p,r+'.1','R'+(303+['ENC_A_DC','ENC_B_DC','ENC_Z_DC'].indexOf(name))+'.2'],true);
for(const [n,a,b] of [['SPI1_SCK','2','U1.19'],['SPI1_MOSI','3','U1.58'],['ENC_CS','4','U1.14'],['SPI1_MISO','5','U1.20'],['ENC_A','6','U1.12'],['ENC_B','7','U1.13'],['ENC_Z','8','U1.51']])net(n,['U701.'+a,b]);
net('GND',['U701.10','U702.3','U703.2',...['C701','C702','C703','R702','R703','R704','R705','R706','R707','R708','R709','R710'].map(r=>r+'.2')]);
for(const n of ['U701.1','U702.1','U703.4'])check(pin(now,n)?.net===n,n+' must be NC');
for(const [r,v] of Object.entries({U701:'SN74CB3Q3245PWR',U702:'SN74LVC1G14DBVR',U703:'TPS22919DCKR',R13:'10k 1%',R701:'10k 1%',R702:'10k 1%',R709:'100k 1%',R710:'10k 1%',C701:'100nF 16V X7R',C702:'100nF 16V X7R',C703:'1uF 16V X7R'}))check(now.components.get(r)?.value===v,r+' part/value');
for(let i=703;i<=708;i++)check(now.components.get('R'+i)?.value==='100k 1%','Encoder off-state pull '+i);
const isoSheet=now.sheets.find(sh=>sh.file.endsWith('peripheral_isolation.kicad_sch'));
const isoLibs=g.children(g.child(g.parse(isoSheet.text),'lib_symbols'),'symbol');
for(const [id,pins] of Object.entries({
 'MotorDriver_Custom:SN74CB3Q3245PW':{'1':'NC','2':'A1','3':'A2','4':'A3','5':'A4','6':'A5','7':'A6','8':'A7','9':'A8','10':'GND','11':'B8','12':'B7','13':'B6','14':'B5','15':'B4','16':'B3','17':'B2','18':'B1','19':'~{OE}','20':'VCC'},
 // Stock gate leaves A/Y names blank; IN/OUT are aliases for TI VIN/VOUT.
 '74xGxx:74LVC1G14':{'1':'NC','2':'','3':'GND','4':'','5':'VCC'},
 'Power_Management:TPS22919DCK':{'1':'IN','2':'GND','3':'ON','4':'NC','5':'QOD','6':'OUT'}
})){
 const lib=isoLibs.find(l=>l[1]===id);check(!!lib,'Library '+id);if(!lib)continue;
 for(const body of g.children(lib,'symbol'))for(const p of g.children(body,'pin'))check(g.value(p,'name')===pins[g.value(p,'number')],id+' manufacturer pin '+g.value(p,'number'));
}
net('USB_REV_SAFE',['U801.6','U801.3','U802.1','U802.3','U802.5','C801.1'],true);
net('USB_LDO_IN',['U802.6','U601.1','U601.3','C601.1'],true);
net('GND',['U801.2','U802.2','C801.2','R801.2']);
for(const n of ['U801.4','U801.5','U802.4'])check(pin(now,n)?.net===n,n+' must be NC');
for(const [r,v] of Object.entries({U801:'LM66100DCKR',U802:'TPS2553DBVR',R801:'22k 1%',R505:'47k 1%',L1:'XAL5050-223MEC 22uH',D2:'APT2012LZGCK',D3:'APT2012LZGCK'}))check(now.components.get(r)?.value===v,r+' E15 selection');
const ldoLibs=g.children(g.child(g.parse(now.sheets.find(sh=>sh.file.endsWith('logic_power.kicad_sch')).text),'lib_symbols'),'symbol');
const ldo=ldoLibs.find(l=>l[1]==='MotorDriver_Custom:TPS70933DBV');
const ldoPins={'1':'IN','2':'GND','3':'EN','4':'NC','5':'OUT'};
for(const b of g.children(ldo,'symbol'))for(const p of g.children(b,'pin'))check(g.value(p,'name')===ldoPins[g.value(p,'number')],'TPS709 manufacturer pin '+g.value(p,'number'));
check(now.components.get('C22').value==='22uF 16V X7R','C22 size/value');
const guardLibs=g.children(g.child(g.parse(now.sheets.find(sh=>sh.file.endsWith('usb_input_guard.kicad_sch')).text),'lib_symbols'),'symbol');
for(const [id,expected] of Object.entries({'MotorDriver_Custom:TPS2553DBV':{'1':'IN','2':'GND','3':'EN','4':'~{FAULT}','5':'ILIM','6':'OUT'},'Power_Management:LM66100DCK':{'1':'VIN','2':'GND','3':'~{CE}','4':'NC','5':'ST','6':'VOUT'}})){
 const lib=guardLibs.find(l=>l[1]===id);check(!!lib,'Guard library '+id);for(const b of g.children(lib,'symbol'))for(const p of g.children(b,'pin'))check(g.value(p,'name')===expected[g.value(p,'number')],id+' manufacturer pin '+g.value(p,'number'));
}
// A revised project must not mute ERC severities or change design rules.
check(fs.readFileSync(dir+'/stm32G474.kicad_pro','utf8')===fs.readFileSync('hardware/controller/verification/e14/candidate/stm32G474.kicad_pro','utf8'),'Project settings changed');
check(fs.readFileSync(dir+'/stm32G474.kicad_dru','utf8')===fs.readFileSync('hardware/controller/verification/e14/candidate/stm32G474.kicad_dru','utf8'),'Design rules changed');

const fpRoot=process.env.KICAD10_FOOTPRINT_DIR;if(!fpRoot)throw Error('Set KICAD10_FOOTPRINT_DIR');
for(const c of real(now)){
 const [lib,name]=c.footprint.split(':');const file=path.join(lib==='MotorDriver_Footprints'?dir:fpRoot,lib+'.pretty',name+'.kicad_mod');
 check(fs.existsSync(file),'Missing footprint '+c.ref);if(!fs.existsSync(file))continue;
 const pads=new Set(g.children(g.parse(fs.readFileSync(file,'utf8')),'pad').map(p=>p[1]).filter(n=>n&&!(n==='MP'&&['J1','J3'].includes(c.ref))));const pins=new Set(c.pins.map(p=>p.number));
 check([...pins].every(n=>pads.has(n))&&[...pads].every(n=>pins.has(n)),'Pad-number mismatch '+c.ref);
}
const fuse=g.parse(fs.readFileSync(dir+'/MotorDriver_Footprints.pretty/Fuse_Schurter_UMT-H.kicad_mod','utf8'));
const fusePads=g.children(fuse,'pad');check(fusePads.length===2,'UMT-H two pads');
for(const p of fusePads){check(g.child(p,'size').slice(1).map(Number).join('|')==='3.75|5.6','UMT-H manufacturer pad dimensions');check(Math.abs(Number(g.child(p,'at')[1]))===6.875,'UMT-H center spacing / 10mm inner gap');}
check(now.components.get('F1').value==='3403.0284.23 10A T','10A fuse selection');
// E15 additions: exact analog membership and unchanged driver pin power boundaries.
for(let i=0;i<3;i++){
 const r='R'+(802+i),n='CUR_'+['U','V','W'][i];
 net(n,['U1.'+(8+i),'R'+(10+i)+'.2','C'+(23+i)+'.1',r+'.1'],true);
 net('GND',[r+'.2']);check(now.components.get(r)?.value==='100k 1%',r+' off-state bleed');
}
net('GND',['C802.2']);check(now.components.get('C802')?.value==='22uF 16V X7R','Added output capacitance');
for(const [r,mpn] of [['C22','GRM32ER71C226KEA8L'],['C802','GRM32ER71C226KEA8L'],['C602','GRM21BR71C475KE51L']])check(g.children(now.components.get(r).ast,'property').find(p=>p[1]==='MPN')?.[2]===mpn,r+' manufacturer model identity');
check(members(now,'U2.36')==='C18.1|U2.36','DRV DVDD must not have an external SYS source');
const ind=g.parse(fs.readFileSync(path.join(fpRoot,'Inductor_SMD.pretty/L_Coilcraft_XAL5050-XXX.kicad_mod'),'utf8'));
for(const p of g.children(ind,'pad')){check(g.child(p,'size').slice(1).map(Number).join('|')==='1.18|4.7','XAL5050 pad size');check(Math.abs(Number(g.child(p,'at')[1]))===1.655,'XAL5050 pad spacing');}

// Independent E15 boundary contract, including complete two-switch pin map.
const channels=[['37','TIM1_CH1'],['38','TIM1_CH1N'],['39','TIM1_CH2'],['40','TIM1_CH2N'],['41','TIM1_CH3'],['42','TIM1_CH3N'],['31','SPI1_SCK'],['30','SPI1_MOSI'],['32','DRV_CS'],['29','SPI1_MISO'],['28','DRV_nFAULT'],['25','SOA'],['24','SOB'],['23','SOC']];
for(const [i,[p,n]] of channels.entries()){
 const r=i<8?'U901':'U902',j=i%8;
 net(n,[r+'.'+(2+j)]);net('DRV_DC_'+n,[r+'.'+(18-j),'U2.'+p]);
 check(pin(now,'U2.'+p).net!==pin(base,'U2.'+p).net,'DRV isolation bypassed '+p);
 if(i<8)net('DRV_DC_'+n,['R'+(903+i)+'.1']);
 if(i>=11)net('DRV_DC_'+n,['R'+(911+i-11)+'.1']);
}
for(const r of ['U901','U902']){net('BUCK_3V3',[r+'.20']);net('GND',[r+'.10']);check(pin(now,r+'.1').net===r+'.1','NC '+r);}
net('GND',['U902.8','U902.9','U902.11','U902.12','C901.2','C902.2',...Array.from({length:11},(_,i)=>'R'+(903+i)+'.2')]);
net('SPI1_MISO',['R901.1']);net('DRV_nFAULT',['R902.1']);net('+3.3V',['R901.2','R902.2']);
for(const [r,n] of [['R6','SPI1_MISO'],['R7','DRV_CS'],['R9','DRV_nFAULT']]){net('DRV_DC_'+n,[r+'.1']);net('BUCK_3V3',[r+'.2']);}
for(const r of ['U901','U902']){
 const c=now.components.get(r),sh=now.sheets.find(s=>s.file.endsWith('driver_isolation.kicad_sch'));
 const l=g.children(g.child(g.parse(sh.text),'lib_symbols'),'symbol').find(x=>x[1]==='MotorDriver_Custom:SN74CB3Q3245PW');
 const names={'1':'NC','10':'GND','19':'~{OE}','20':'VCC'};for(let j=0;j<8;j++){names[j+2]='A'+(j+1);names[18-j]='B'+(j+1);}
 for(const b of g.children(l,'symbol'))for(const p of g.children(b,'pin'))check(g.value(p,'name')===names[g.value(p,'number')],r+' full manufacturer mapping');
 check(c.value==='SN74CB3Q3245PWR',r+' Ioff-capable part');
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
console.log(JSON.stringify({revision:'E15-DRAFT',pass:!errors.length,checks:count,sheets:now.sheets.length,components:real(now).length,nativeCompared:!!process.argv[3],errors,hardwareQualified:false},null,2));
if(errors.length)process.exitCode=1;
