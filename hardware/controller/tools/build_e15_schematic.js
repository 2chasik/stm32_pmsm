// E15: DC encoder domain, eight-channel signal isolation and switched DRV reference.
// Based on preserved E10 layout; original E9 identities remain stable.
// E10 schematic draft: preserved E9 component identities + reviewed power-path delta.
// Generates a NEW directory only. Never writes a board or an open schematic.
const fs=require('fs'), path=require('path'), crypto=require('crypto');
const graph=require('./schematic_static');
const source=path.resolve(process.argv[2]||'hardware/controller/verification/s3/candidate11');
const out=path.resolve(process.argv[3]||'hardware/controller/verification/e15/candidate');
const stock=process.env.KICAD10_SYMBOL_DIR;
if(!stock)throw Error('Set KICAD10_SYMBOL_DIR');
if(fs.existsSync(out))throw Error('Output already exists; choose a new candidate directory');
const q=s=>({s:String(s)}), val=x=>x?.s??x;
function parse(text){let stack=[],root;for(const m of text.matchAll(/\(|\)|"(?:\\.|[^"\\])*"|[^\s()]+/g)){let t=m[0];if(t==='('){let a=[];if(stack.length)stack.at(-1).push(a);else root=a;stack.push(a)}else if(t===')')stack.pop();else stack.at(-1).push(t[0]==='"'?q(JSON.parse(t)):t)}if(stack.length)throw Error('Unbalanced');return root}
const kids=(a,k)=>a.filter(x=>Array.isArray(x)&&x[0]===k), kid=(a,k)=>kids(a,k)[0];
const prop=(a,n)=>kids(a,'property').find(x=>val(x[1])===n);
const clone=a=>JSON.parse(JSON.stringify(a));
const serial=a=>Array.isArray(a)?'('+a.map(serial).join(' ')+')':typeof a==='object'?JSON.stringify(a.s):a;
const uid=s=>{let h=crypto.createHash('sha256').update('stm32-e10:'+s).digest('hex').slice(0,32);return `${h.slice(0,8)}-${h.slice(8,12)}-5${h.slice(13,16)}-a${h.slice(17,20)}-${h.slice(20)}`};
const rnd=n=>Math.round(n*1e6)/1e6;
const snap=n=>rnd(Math.round(n/1.27)*1.27);
const initial=graph.analyze(source), components=new Map(), libs=new Map(), files=new Map();
for(const sh of initial.sheets){const ast=parse(sh.text);files.set(path.basename(sh.file),ast);for(const l of kids(kid(ast,'lib_symbols'),'symbol'))libs.set(val(l[1]),l);for(const a of kids(ast,'symbol')){const ref=val(prop(a,'Reference')[2]);if(!ref.startsWith('#'))components.set(ref,{ast:a,old:initial.components.get(ref),nets:Object.fromEntries(initial.components.get(ref).pins.map(p=>[p.number,p.net]))})}}
const rootId=val(kid(files.get('stm32G474.kicad_sch'),'uuid')[1]);
const anonNames={'R1.2|U1.6':'OSC_MCU_OUT','D2.2|R13.2':'LED_PWR_A','D3.2|R14.2':'LED_STATUS_A','R307.2|U4.3':'ENC_MISO_RAW','R303.1|U4.7':'ENC_A_RAW','R304.1|U4.6':'ENC_B_RAW','R305.1|U4.14':'ENC_Z_RAW'};
for(const c of components.values())for(const [num,net] of Object.entries(c.nets))if(net.includes('|')){const key=net.split('|').sort().join('|');c.nets[num]=anonNames[key]||('N_'+key.replaceAll('.','_').replaceAll('|','_'))}
for(const [ref,pin] of [['L1','2'],['C22','1'],['R3','1']])components.get(ref).nets[pin]='BUCK_3V3';
components.get('U1').nets['59']='MCU_DRV_EN';

function stockLib(id){if(libs.has(id))return libs.get(id);const [lib,name]=id.split(':');let ast=parse(fs.readFileSync(path.join(stock,lib+'.kicad_sym'),'utf8'));const all=new Map(kids(ast,'symbol').map(x=>[val(x[1]),x]));function resolve(n){let a=clone(all.get(n));if(!a)throw Error('No symbol '+id);const parent=kid(a,'extends');if(parent){let b=resolve(val(parent[1]));const properties=new Map(kids(b,'property').map(x=>[val(x[1]),x]));for(const p of kids(a,'property'))properties.set(val(p[1]),p);b=b.filter(x=>!Array.isArray(x)||!['property','embedded_fonts'].includes(x[0]));a=[...b,...properties.values()];}for(const b of kids(a,'symbol'))b[1]=q(val(b[1]).replace(/.*(_\d+_\d+)$/,name+'$1'));a[1]=q(id);return a}let result=resolve(name);libs.set(id,result);return result}
function add(ref,id,value,fp,nets){const lib=stockLib(id);const props=kids(lib,'property').filter(p=>!val(p[1]).startsWith('ki_')).map(clone);let a=['symbol',['lib_id',q(id)],['at','0','0','0'],['unit','1'],['in_bom','yes'],['on_board','yes'],['dnp','no'],['uuid',q(uid(ref))],...props];prop(a,'Reference')[2]=q(ref);prop(a,'Value')[2]=q(value);prop(a,'Footprint')[2]=q(fp);components.set(ref,{ast:a,nets})}
const ldoId='MotorDriver_Custom:TPS70933DBV';
const ldo=clone(stockLib('Regulator_Linear:TPS73133DBV'));
ldo[1]=q(ldoId);prop(ldo,'Value')[2]=q('TPS70933DBV');prop(ldo,'Datasheet')[2]=q('https://www.ti.com/lit/ds/symlink/tps709.pdf');
for(const body of kids(ldo,'symbol')){body[1]=q(val(body[1]).replaceAll('TPS73133DBV','TPS70933DBV'));for(const p of kids(body,'pin'))if(val(kid(p,'number')[1])==='4'){p[1]='no_connect';kid(p,'name')[1]=q('NC');}}
libs.set(ldoId,ldo);
add('U601',ldoId,'TPS70933DBVR','Package_TO_SOT_SMD:SOT-23-5',{'1':'USB_VBUS','2':'GND','3':'USB_VBUS','4':null,'5':'USB_3V3'});
add('U602','Power_Management:TPS2116DRL','TPS2116DRLR','Package_TO_SOT_SMD:SOT-583-8',{'1':'GND','2':'+3.3V','3':'BUCK_3V3','4':'MUX_PR1','5':'BUCK_3V3','6':'USB_3V3','7':'+3.3V','8':null});
add('U603','74xGxx:74LVC1G97','SN74LVC1G97DCKR','Package_TO_SOT_SMD:SOT-363_SC-70-6',{'1':'GND','2':'GND','3':'NRST','4':'ARM_MR_N','5':'+3.3V','6':'USB_NO_VBUS'});
const passive=(ref,id,v,fp,n1,n2)=>add(ref,id,v,fp,{'1':n1,'2':n2});
for(const [ref,v,n] of [['C601','1uF 16V X7R','USB_VBUS'],['C602','4.7uF 16V X7R','USB_3V3'],['C603','100nF 16V X7R','BUCK_3V3'],['C604','100nF 16V X7R','+3.3V']])passive(ref,'Device:C',v,'Capacitor_SMD:C_0603_1608Metric',n,'GND');
for(const [ref,v,n1,n2] of [['R601','182k 1%','BUCK_3V3','MUX_PR1'],['R602','100k 1%','MUX_PR1','GND'],['R603','10k 1%','MCU_DRV_EN','GND'],['R604','100k 1%','USB_3V3','GND']])passive(ref,'Device:R',v,'Resistor_SMD:R_0603_1608Metric',n1,n2);


// All HCS74 inputs are Schmitt-triggered; slow supervisor release is intentional.
// Single-unit project symbol exposes BOTH channels and all 14 package pins.
const hcsId='MotorDriver_Custom:SN74HCS74PWR';
const hcsPins=[
 ['1','~{1CLR}','input',-20.32,10.16,0],['2','1D','input',-20.32,15.24,0],
 ['3','1CLK','input',-20.32,5.08,0],['4','~{1PRE}','input',-20.32,20.32,0],
 ['5','1Q','output',20.32,15.24,180],['6','~{1Q}','output',20.32,10.16,180],
 ['7','GND','power_in',5.08,-30.48,90],['8','~{2Q}','output',20.32,-15.24,180],
 ['9','2Q','output',20.32,-10.16,180],['10','~{2PRE}','input',-20.32,-5.08,0],
 ['11','2CLK','input',-20.32,-15.24,0],['12','2D','input',-20.32,-10.16,0],
 ['13','~{2CLR}','input',-20.32,-20.32,0],['14','VCC','power_in',5.08,30.48,270]];
const hcs=parse('(symbol "'+hcsId+'" (pin_names (offset 1.27)) (in_bom yes) (on_board yes) '+
 ['Reference','Value','Footprint','Datasheet','Description'].map((p,i)=>'(property "'+p+'" '+JSON.stringify(['U','SN74HCS74PWR','Package_SO:TSSOP-14_4.4x5mm_P0.65mm','https://www.ti.com/lit/ds/symlink/sn74hcs74.pdf','Dual D flip-flop; all inputs Schmitt; complete PW pinout'][i])+' (at 0 0 0) (effects (font (size 1 1))))').join(' ')+
 '(symbol "SN74HCS74PWR_0_1" (rectangle (start -15.24 25.4) (end 15.24 -25.4) (stroke (width 0.254) (type default)) (fill (type background)))) '+
 '(symbol "SN74HCS74PWR_1_1" '+hcsPins.map(([n,name,type,x,y,a])=>'(pin '+type+' '+(name.includes('CLK')?'clock':'line')+' (at '+x+' '+y+' '+a+') (length 5.08) (name '+JSON.stringify(name)+' (effects (font (size 1 1)))) (number "'+n+'" (effects (font (size 1 1)))))').join(' ')+'))');
libs.set(hcsId,hcs);
// Stock TPS3808DBV incorrectly models RESET as push-pull output. TI specifies
// open drain (SBVS050N table 5-1). Preserve stock library; use a project symbol.
const supervisorId='MotorDriver_Custom:TPS3808G01DBV';
const supervisor=clone(stockLib('Power_Supervisor:TPS3808DBV'));
supervisor[1]=q(supervisorId);prop(supervisor,'Value')[2]=q('TPS3808G01DBV');
for(const body of kids(supervisor,'symbol')){
 body[1]=q(val(body[1]).replace('TPS3808DBV','TPS3808G01DBV'));
 for(const p of kids(body,'pin'))if(val(kid(p,'number')[1])==='1')p[1]='open_collector';
}
libs.set(supervisorId,supervisor);
add('U604',supervisorId,'TPS3808G01DBVR','Package_TO_SOT_SMD:SOT-23-6',{'1':'ARM_CLEAR_N','2':'GND','3':'ARM_MR_N','4':null,'5':'BUCK_SENSE','6':'+3.3V'});
add('U607',supervisorId,'TPS3808G01DBVR','Package_TO_SOT_SMD:SOT-23-6',{'1':'ARM_CLEAR_N','2':'GND','3':'ARM_MR_N','4':null,'5':'VMOT_ARM_SENSE','6':'+3.3V'});
add('U605',hcsId,'SN74HCS74PWR','Package_SO:TSSOP-14_4.4x5mm_P0.65mm',{'1':'ARM_CLEAR_N','2':'+3.3V','3':'MCU_DRV_EN','4':'+3.3V','5':'ARM_LATCH_Q','6':null,'7':'GND','8':null,'9':null,'10':'+3.3V','11':'GND','12':'GND','13':'GND','14':'+3.3V'});
add('U606','74xGxx:74LVC1G08','SN74LVC1G08DBVR','Package_TO_SOT_SMD:SOT-23-5',{'1':'MCU_DRV_EN','2':'ARM_LATCH_Q','3':'GND','4':'DRV_EN','5':'+3.3V'});
for(const [r,v,n] of [['C605','100nF 16V X7R','+3.3V'],['C606','100nF 16V X7R','+3.3V'],['C607','100nF 16V X7R','+3.3V'],['C608','1nF 50V C0G','BUCK_SENSE']])passive(r,'Device:C',v,'Capacitor_SMD:C_0603_1608Metric',n,'GND');
for(const [r,v,n1,n2] of [['R605','61.9k 0.1%','BUCK_3V3','BUCK_SENSE'],['R606','10k 0.1%','BUCK_SENSE','GND'],['R607','10k 1%','+3.3V','ARM_CLEAR_N']])passive(r,'Device:R',v,'Resistor_SMD:R_0603_1608Metric',n1,n2);
for(const [r,v,n] of [['C609','100nF 16V X7R','+3.3V'],['C610','1nF 50V C0G','VMOT_ARM_SENSE']])passive(r,'Device:C',v,'Capacitor_SMD:C_0603_1608Metric',n,'GND');
for(const [r,v,n1,n2] of [['R608','221k 0.1%','VMOT','VMOT_ARM_SENSE'],['R609','10k 0.1%','VMOT_ARM_SENSE','GND']])passive(r,'Device:R',v,'Resistor_SMD:R_0603_1608Metric',n1,n2);
for(const [i,n] of ['ARM_CLEAR_N','ARM_LATCH_Q','DRV_EN'].entries())add('TP'+(601+i),'Connector:TestPoint',n,'TestPoint:TestPoint_Pad_D1.0mm',{'1':n});
for(const ref of ['TP601','TP602','TP603'])kid(components.get(ref).ast,'in_bom')[1]='no';


// E15: explicit DC peripheral boundary. Preserve E11 ref/UUID/footprint identities.
// PW pin map: TI SCDD003A p2-29; electrical limits: SCDS124C. Pin 1 is NC, not DIR.
const busId='MotorDriver_Custom:SN74CB3Q3245PW';
const busPins=[['1','NC','no_connect',-22.86,30.48,0],['10','GND','power_in',5.08,-40.64,90],['19','~{OE}','input',-22.86,-30.48,0],['20','VCC','power_in',5.08,40.64,270]];
for(let i=0;i<8;i++){
 busPins.push([String(i+2),'A'+(i+1),'passive',-22.86,20.32-i*5.08,0]);
 busPins.push([String(18-i),'B'+(i+1),'passive',22.86,20.32-i*5.08,180]);
}
const bus=parse('(symbol "'+busId+'" (pin_names (offset 1.27)) (in_bom yes) (on_board yes) '+
 ['Reference','Value','Footprint','Datasheet','Description'].map((p,i)=>'(property "'+p+'" '+JSON.stringify(['U','SN74CB3Q3245PW','Package_SO:TSSOP-20_4.4x6.5mm_P0.65mm','https://www.ti.com/lit/ds/symlink/sn74cb3q3245.pdf','Eight bidirectional switches; Ioff; PW complete pinout'][i])+' (at 0 0 0) (effects (font (size 1 1))))').join(' ')+
 '(symbol "SN74CB3Q3245PW_0_1" (rectangle (start -17.78 35.56) (end 17.78 -35.56) (stroke (width 0.254) (type default)) (fill (type background)))) '+
 '(symbol "SN74CB3Q3245PW_1_1" '+busPins.map(([n,name,type,x,y,a])=>'(pin '+type+' line (at '+x+' '+y+' '+a+') (length 5.08) (name '+JSON.stringify(name)+' (effects (font (size 1 1)))) (number "'+n+'" (effects (font (size 1 1)))))').join(' ')+'))');
libs.set(busId,bus);
const boundary=[['SPI1_SCK','ENC_SCK_DC'],['SPI1_MOSI','ENC_MOSI_DC'],['ENC_CS','ENC_CS_DC'],['SPI1_MISO','ENC_MISO_DC'],['ENC_A','ENC_A_DC'],['ENC_B','ENC_B_DC'],['ENC_Z','ENC_Z_DC'],['VBUS_SENSE','VBUS_DIV_RAW']];
// Existing net spelling comes from the preserved source, avoiding renamed shared buses.
boundary[0][0]=components.get('U4').nets['2'];boundary[1][0]=components.get('U4').nets['4'];
boundary[2][0]=components.get('U4').nets['1'];boundary[3][0]=components.get('R307').nets['1'];
const busNets={'1':null,'10':'GND','19':'PERIPH_ISOLATE','20':'BUCK_3V3'};
boundary.forEach(([a,b],i)=>{busNets[i+2]=a;busNets[18-i]=b;});
add('U701',busId,'SN74CB3Q3245PWR','Package_SO:TSSOP-20_4.4x6.5mm_P0.65mm',busNets);
add('U702','74xGxx:74LVC1G14','SN74LVC1G14DBVR','Package_TO_SOT_SMD:SOT-23-5',{'1':null,'2':'ARM_CLEAR_N','3':'GND','4':'PERIPH_ISOLATE','5':'BUCK_3V3'});
add('U703','Power_Management:TPS22919DCK','TPS22919DCKR','Package_TO_SOT_SMD:SOT-363_SC-70-6',{'1':'+3.3VA','2':'GND','3':'ARM_CLEAR_N','4':null,'5':'DRV_VREF_DISCHARGE','6':'DRV_VREF'});
passive('R711','Device:R','100R 1%','Resistor_SMD:R_0603_1608Metric','DRV_VREF','DRV_VREF_DISCHARGE');
for(const [r,v,n] of [['C701','100nF 16V X7R','BUCK_3V3'],['C702','100nF 16V X7R','BUCK_3V3'],['C703','1uF 16V X7R','+3.3VA']])passive(r,'Device:C',v,'Capacitor_SMD:C_0603_1608Metric',n,'GND');
for(const [r,v,n1,n2] of [['R701','10k 1%','BUCK_3V3','PERIPH_ISOLATE'],['R702','10k 1%','BUCK_3V3','GND'],['R709','100k 1%','VBUS_SENSE','GND'],['R710','10k 1%','DRV_VREF','GND']])passive(r,'Device:R',v,'Resistor_SMD:R_0603_1608Metric',n1,n2);
for(const [i,n] of ['ENC_SCK_DC','ENC_MOSI_DC','ENC_MISO_DC','ENC_A_DC','ENC_B_DC','ENC_Z_DC'].entries())passive('R'+(703+i),'Device:R','100k 1%','Resistor_SMD:R_0603_1608Metric',n,'GND');
for(const [r,p] of [['U4','11'],['U4','12'],['C303','1'],['C304','1'],['R306','1']])components.get(r).nets[p]='BUCK_3V3';
for(const [r,p,n] of [['U4','2','ENC_SCK_DC'],['U4','4','ENC_MOSI_DC'],['U4','1','ENC_CS_DC'],['R306','2','ENC_CS_DC'],['R307','1','ENC_MISO_DC'],['R303','2','ENC_A_DC'],['R304','2','ENC_B_DC'],['R305','2','ENC_Z_DC'],['U2','26','DRV_VREF'],['C19','1','DRV_VREF'],['R401','2','VBUS_DIV_RAW'],['R402','1','VBUS_DIV_RAW']])components.get(r).nets[p]=n;
prop(components.get('R13').ast,'Value')[2]=q('10k 1%');


// E15: USB input protection and reviewed physical part selections.
const limitId='MotorDriver_Custom:TPS2553DBV';
const limitPins=[['1','IN','power_in',-12.7,7.62,0],['2','GND','power_in',0,-15.24,90],['3','EN','input',-12.7,0,0],['4','~{FAULT}','open_collector',12.7,0,180],['5','ILIM','input',-12.7,-7.62,0],['6','OUT','power_out',12.7,7.62,180]];
const limit=parse('(symbol "'+limitId+'" (pin_names (offset 1.27)) (in_bom yes) (on_board yes) '+
 ['Reference','Value','Footprint','Datasheet','Description'].map((p,i)=>'(property "'+p+'" '+JSON.stringify(['U','TPS2553DBV','Package_TO_SOT_SMD:SOT-23-6','https://www.ti.com/lit/ds/symlink/tps2553.pdf','Current-limited switch; DBV pinout; ILIM to IN selects 50..100mA'][i])+' (at 0 0 0) (effects (font (size 1 1))))').join(' ')+
 '(symbol "TPS2553DBV_0_1" (rectangle (start -7.62 12.7) (end 7.62 -10.16) (stroke (width 0.254) (type default)) (fill (type background)))) '+
 '(symbol "TPS2553DBV_1_1" '+limitPins.map(([n,name,type,x,y,a])=>'(pin '+type+' line (at '+x+' '+y+' '+a+') (length 5.08) (name '+JSON.stringify(name)+' (effects (font (size 1 1)))) (number "'+n+'" (effects (font (size 1 1)))))').join(' ')+'))');
libs.set(limitId,limit);
add('U801','Power_Management:LM66100DCK','LM66100DCKR','Package_TO_SOT_SMD:SOT-363_SC-70-6',{'1':'USB_VBUS','2':'GND','3':'USB_REV_SAFE','4':null,'5':null,'6':'USB_REV_SAFE'});
add('U802',limitId,'TPS2553DBVR','Package_TO_SOT_SMD:SOT-23-6',{'1':'USB_REV_SAFE','2':'GND','3':'USB_REV_SAFE','4':null,'5':'USB_REV_SAFE','6':'USB_LDO_IN'});
passive('C801','Device:C','100nF 16V X7R','Capacitor_SMD:C_0603_1608Metric','USB_REV_SAFE','GND');
passive('R801','Device:R','22k 1%','Resistor_SMD:R_0603_1608Metric','USB_VBUS','GND');
for(const [r,p] of [['U601','1'],['U601','3'],['C601','1']])components.get(r).nets[p]='USB_LDO_IN';
for(const r of ['R505','R607'])prop(components.get(r).ast,'Value')[2]=q('47k 1%');
prop(components.get('L1').ast,'Value')[2]=q('XAL5050-223MEC 22uH');
prop(components.get('L1').ast,'Footprint')[2]=q('Inductor_SMD:L_Coilcraft_XAL5050-XXX');
for(const r of ['D2','D3'])prop(components.get(r).ast,'Value')[2]=q('APT2012LZGCK');
function field(ref,name,value){const a=components.get(ref).ast;const p=prop(a,name);if(p)p[2]=q(value);else a.push(['property',q(name),q(value),['at','0','0','0'],['effects',['font',['size','1','1']]],['hide','yes']]);}
for(const r of ['C_IN1','C_BUS3','C_BUS7','C_BUS9']){field(r,'MPN','GRM32ER71H475KA88L');field(r,'Manufacturer','Murata');}
prop(components.get('C602').ast,'Footprint')[2]=q('Capacitor_SMD:C_0805_2012Metric');
field('C602','MPN','GRM21BR71C475KE51L');field('C602','Manufacturer','Murata');
prop(components.get('C22').ast,'Value')[2]=q('22uF 16V X7R');
prop(components.get('C22').ast,'Footprint')[2]=q('Capacitor_SMD:C_1210_3225Metric');
field('C22','MPN','GRM32ER71C226KEA8L');field('C22','Manufacturer','Murata');
field('C601','MPN','GRM188R71C105KA12D');field('C601','Manufacturer','Murata');
for(const r of ['C_BUS1','C_BUS4','C_BUS5','C_BUS6']){field(r,'MPN','EEHZV1H121P');field(r,'Manufacturer','Panasonic');}
field('L1','MPN','XAL5050-223MEC');field('L1','Manufacturer','Coilcraft');
for(const r of ['D2','D3']){field(r,'MPN','APT2012LZGCK');field(r,'Manufacturer','Kingbright');field(r,'Datasheet','https://www.kingbrightusa.com/images/catalog/SPEC/APT2012LZGCK.pdf');}
field('D_TVS1','MPN','SMCJ28A');field('D_TVS1','Manufacturer','Littelfuse');
prop(components.get('F1').ast,'Value')[2]=q('3403.0284.23 10A T');
prop(components.get('F1').ast,'Footprint')[2]=q('MotorDriver_Footprints:Fuse_Schurter_UMT-H');
field('F1','MPN','3403.0284.23');field('F1','Manufacturer','SCHURTER');
field('F1','Datasheet','https://www.schurter.com/en/datasheet/typ_UMT-H.pdf');
field('F1','SelectionStatus','Design candidate: 10A backup; upstream cable protection and fault tests required');

// E15: effective-capacitance reserve and defined current-input off state.
passive('C802','Device:C','22uF 16V X7R','Capacitor_SMD:C_1210_3225Metric','BUCK_3V3','GND');
field('C802','MPN','GRM32ER71C226KEA8L');field('C802','Manufacturer','Murata');
for(let i=0;i<3;i++)passive('R'+(802+i),'Device:R','100k 1%','Resistor_SMD:R_0603_1608Metric','CUR_'+['U','V','W'][i],'GND');
// E15: isolate all 14 remaining DRV signal paths at the DC/service boundary.
const driverChannels=[37,38,39,40,41,42,31,30,32,29,28,25,24,23];
const driverBoundary=driverChannels.map(pin=>({pin:String(pin),mcu:components.get('U2').nets[String(pin)],dc:'DRV_DC_'+components.get('U2').nets[String(pin)]}));
for(const b of driverBoundary)components.get('U2').nets[b.pin]=b.dc;
for(const [i,ref] of ['U901','U902'].entries()){
 const nets={'1':null,'10':'GND','19':'PERIPH_ISOLATE','20':'BUCK_3V3'};
 for(let j=0;j<8;j++){const b=driverBoundary[i*8+j];nets[j+2]=b?.mcu??'GND';nets[18-j]=b?.dc??'GND';}
 add(ref,busId,'SN74CB3Q3245PWR','Package_SO:TSSOP-20_4.4x6.5mm_P0.65mm',nets);
 field(ref,'MPN','SN74CB3Q3245PWR');field(ref,'Manufacturer','Texas Instruments');
}
for(const [r,pin] of [['R6',29],['R7',32],['R9',28]]){components.get(r).nets['1']=driverBoundary.find(b=>b.pin===String(pin)).dc;components.get(r).nets['2']='BUCK_3V3';}
// R6 no longer holds the MCU/encoder shared MISO bus; retain a separate SYS-side pull-up.
passive('R901','Device:R','100k 1%','Resistor_SMD:R_0603_1608Metric','SPI1_MISO','+3.3V');
passive('R902','Device:R','100k 1%','Resistor_SMD:R_0603_1608Metric','DRV_nFAULT','+3.3V');
for(const r of ['C901','C902'])passive(r,'Device:C','100nF 16V X7R','Capacitor_SMD:C_0603_1608Metric','BUCK_3V3','GND');
// External DRV-side PWM/SPI defaults also bound switch leakage with VM=0.
for(let i=0;i<8;i++)passive('R'+(903+i),'Device:R','47k 1%','Resistor_SMD:R_0603_1608Metric',driverBoundary[i].dc,'GND');
// Bound SO output voltage even if a MCU pad is configured as an output during recovery.
for(let i=0;i<3;i++)passive('R'+(911+i),'Device:R','100k 1%','Resistor_SMD:R_0603_1608Metric',driverBoundary[11+i].dc,'GND');
// NTC is sampled only with the qualified analog peripheral rail enabled.
components.get('R506').nets['1']='DRV_VREF';

const pages=[];
class Sheet {
 constructor(file,title,paper='A4'){this.file=file;this.title=title;this.paper=paper;this.id=file==='stm32G474.kicad_sch'?rootId:uid(file);this.instanceId=uid(file+':instance');this.parts=[];this.draw=[];this.handled=new Set();this.seq=0;this.usedLibs=new Set();pages.push(this)}
 idFor(kind){return uid(this.file+':'+kind+':'+this.seq++)}
 text(t,x,y,size=1.2){this.draw.push(`(text ${JSON.stringify(t)} (at ${x} ${y} 0) (effects (font (size ${size} ${size})) (justify left top)) (uuid "${this.idFor('text')}"))`)}
 line(x1,y1,x2,y2){this.draw.push(`(polyline (pts (xy ${x1} ${y1}) (xy ${x2} ${y2})) (stroke (width 0.254) (type default)) (uuid "${this.idFor('line')}"))`)}
 section(t,x,y,w){this.text(t,x,y,1.65);this.line(x,y+5,x+w,y+5)}
 place(ref,x,y,angle=0,display){x=snap(x);y=snap(y);let c=components.get(ref);if(!c)throw Error('Missing '+ref);if(c.sheet)throw Error('Duplicate placement '+ref);c.sheet=this;c.x=x;c.y=y;c.angle=angle;this.parts.push(c);let a=c.ast;const id=val(kid(a,'lib_id')[1]);this.usedLibs.add(id);c.lib=libs.get(id)||stockLib(id);a=a.filter(z=>!Array.isArray(z)||!['at','mirror','instances','fields_autoplaced'].includes(z[0]));a.push(['at',String(x),String(y),String(angle)],['instances',['project',q('stm32G474'),['path',q('/'+rootId+(this.id===rootId?'':'/'+this.instanceId)),['reference',q(ref)],['unit','1']]]]);c.ast=a;c.ref=ref;c.pins=[];
 for(const body of kids(c.lib,'symbol'))for(const p of kids(body,'pin')){let [px,py,pa]=kid(p,'at').slice(1).map(Number),r=angle*Math.PI/180;let pos=[rnd(x+px*Math.cos(r)-py*Math.sin(r)),rnd(y-px*Math.sin(r)-py*Math.cos(r))];let num=val(kid(p,'number')[1]);c.pins.push({num,pos,angle:(pa+angle)%360,net:c.nets[num],type:p[1]})}
 // KiCad reads fields in order; placement must precede their absolute positions.
 a.splice(a.indexOf(kid(a,'at')),1);a.splice(2,0,['at',String(x),String(y),String(angle)]);
 const small=/^(R|C|L|FB|D|TH|Y|Q)/.test(ref)&&ref!=='D301';let nameY=small?(angle===90||angle===270||ref.startsWith('D')?y-5:y-2):Math.min(...c.pins.map(p=>p.pos[1]))-16;
 for(const p of kids(a,'property')){let name=val(p[1]);p.splice(3,p.length-3,['at',String(small?x+4:x),String(name==='Reference'?nameY:nameY+3),String(angle%180)],['effects',['font',['size','1','1']],...(small?[['justify','left']]:[])]);if(!['Reference','Value'].includes(name)||display)p.push(['hide','yes']);}
 if(display){prop(a,'Reference').splice(-1,1);this.text(display,x+4,y+3,1)}
 return c}
 pin(node){const dot=node.lastIndexOf('.'),c=components.get(node.slice(0,dot));let p=c.pins.find(p=>p.num===node.slice(dot+1));if(c.sheet!==this||!p)throw Error('Wrong pin '+node);return p.pos}
 wire(a,b){if(a[0]===b[0]&&a[1]===b[1])return;this.draw.push(`(wire (pts (xy ${a.join(' ')}) (xy ${b.join(' ')})) (stroke (width 0) (type default)) (uuid "${this.idFor('wire')}"))`)}
 junction(p){this.draw.push(`(junction (at ${p.join(' ')}) (diameter 0) (color 0 0 0 0) (uuid "${this.idFor('junction')}"))`)}
 label(net,p,angle=0){this.draw.push(`(global_label ${JSON.stringify(net)} (shape passive) (at ${p.join(' ')} ${angle}) (effects (font (size 1 1)) (justify ${angle===180?'right':'left'})) (uuid "${this.idFor('label')}"))`)}
 link(nodes,net,via=[]){const points=[this.pin(nodes[0]),...via,this.pin(nodes[1])];for(let i=1;i<points.length;i++){let a=points[i-1],b=points[i];if(a[0]!==b[0]&&a[1]!==b[1]){let m=[b[0],a[1]];this.wire(a,m);this.wire(m,b)}else this.wire(a,b)}nodes.forEach(n=>this.handled.add(n));if(!net.startsWith('LED_')){let a=points.at(-2),b=points.at(-1),p=a[0]===b[0]?[a[0],snap((a[1]+b[1])/2)]:[b[0],snap((a[1]+b[1])/2)];this.junction(p);this.wire(p,[p[0]+7.62,p[1]]);this.label(net,[p[0]+7.62,p[1]])}}
 connect(nodes,net){const points=nodes.map(n=>this.pin(n));for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];this.wire(a,[a[0],b[1]]);this.wire([a[0],b[1]],b)}nodes.forEach(n=>this.handled.add(n));if(net){const a=points[0],b=points[1],p=[a[0],snap((a[1]+b[1])/2)];this.junction(p);this.wire(p,[p[0]+12.7,p[1]]);this.label(net,[p[0]+12.7,p[1]])}}
 rail(nodes,net,y){y=snap(y);let pts=nodes.map(n=>this.pin(n));for(let p of pts){this.wire(p,[p[0],y]);this.junction([p[0],y])}let xs=pts.map(p=>p[0]),left=Math.min(...xs),right=Math.max(...xs);this.wire([left,y],[right+5.08,y]);this.label(net,[right+5.08,y]);nodes.forEach(n=>this.handled.add(n))}
 finish(){const atSeen=new Set();for(const c of this.parts)for(const p of c.pins){let node=c.ref+'.'+p.num;if(this.handled.has(node))continue;let k=p.pos.join(',');if(atSeen.has(k))continue;atSeen.add(k);if(p.net==null||p.net===node){this.draw.push(`(no_connect (at ${p.pos.join(' ')}) (uuid "${this.idFor('nc')}"))`);continue}let r=p.angle*Math.PI/180;let end=[rnd(p.pos[0]-5.08*Math.cos(r)),rnd(p.pos[1]+5.08*Math.sin(r))];this.wire(p.pos,end);this.label(p.net,end,(p.angle+180)%360)}
 const width=this.paper==='A3'?420:297;this.text('STM32 PMSM / E15 — SCHEMATIC REVIEW',12,13,2);this.text(this.title,12,19,1.35);this.line(12,26,width-12,26);
 return `(kicad_sch (version 20260306) (generator "eeschema") (generator_version "10.0") (uuid "${this.id}") (paper "${this.paper}")\n(title_block (title ${JSON.stringify(this.title)}) (date "2026-09-19") (rev "E15-DRAFT") (company "STM32 PMSM joint controller") (comment 1 "SCHEMATIC REVIEW — NOT FABRICATION RELEASE"))\n(lib_symbols\n${[...this.usedLibs].map(id=>serial(libs.get(id))).join('\n')}\n)\n${this.parts.map(c=>serial(c.ast)).join('\n')}\n${this.draw.join('\n')}\n${this.file==='stm32G474.kicad_sch'?'(sheet_instances (path "/" (page "1")))':''}\n(embedded_fonts no))\n`}
}
const overview=new Sheet('stm32G474.kicad_sch','01 / System map and review boundaries','A3');
const dc=new Sheet('power_input.kicad_sch','02 / DC input, protection and bus measurement');
const power=new Sheet('logic_power.kicad_sch','03 / DC + USB logic power');
const mcu=new Sheet('mcu.kicad_sch','04 / MCU, clocks, debug and analog acquisition','A3');
const drv=new Sheet('driver.kicad_sch','05 / DRV8323RS, local supplies and DC buck','A3');
const stage=new Sheet('power_stage.kicad_sch','06 / Three-phase bridge and Kelvin current sensing','A3');
const enc=new Sheet('encoder.kicad_sch','07 / AS5047P motor-shaft encoder');
const can=new Sheet('interfaces.kicad_sch','08 / CAN physical interface');
const usb=new Sheet('usb_service.kicad_sch','09 / USB-C data, ESD and VBUS detection');
const arm=new Sheet('rearm_interlock.kicad_sch','10 / USB, reset and DC-loss rearm interlock','A3');
const iso=new Sheet('peripheral_isolation.kicad_sch','11 / DC peripherals, signal isolation and switched reference','A3');

const guard=new Sheet('usb_input_guard.kicad_sch','12 / USB current limit and input reverse blocking');
guard.section('USB connector -> reverse blocker -> current limit -> LDO',20,32,255);
guard.place('U801',76.2,76.2);guard.place('U802',208.28,76.2);
guard.place('R801',35.56,132.08,0,'22k / VBUS bleed');guard.place('C801',134.62,132.08,0,'100nF / input bypass');
guard.text('U801 CE follows OUT. Reverse leakage is finite; measure removal transients.\nU802 ILIM=IN: 50mA minimum / 75mA typical / 100mA maximum switch limit.\nUSB service load target <=45mA. Limit excludes input-side IQ and VBUS bleed.\nC501 is the connector-side bypass; C601 is after U802.\nTPS709 LDO: low standing current; >=1.5uF effective output capacitance.\nROM DFU suspend, startup and full load must pass prototype tests.',20,160,1.1);
dc.section('Protected DC input',20,32,255);dc.place('J5',45,64,180,'XT60PW-M30.G.Y');dc.place('F1',95,60.96,90,'10A T / UMT-H');dc.place('D_TVS1',145,82,270,'SMCJ28A');dc.place('C_IN1',195,82,0,'4.7uF / 50V');dc.place('C_IN2',240,82,0,'100nF / 50V');
dc.rail(['F1.2','D_TVS1.1','C_IN1.1','C_IN2.1'],'VMOT',72);dc.rail(['J5.1','D_TVS1.2','C_IN1.2','C_IN2.2'],'GND',94);dc.connect(['J5.2','F1.1']);dc.wire([71.12,60.96],[71.12,55.88]);dc.junction([71.12,60.96]);dc.label('VMOT_RAW',[71.12,55.88]);
dc.section('Bus voltage to MCU ADC (PC3)',20,115,160);dc.place('R401',60,141,0,'150k / 1%');dc.place('R402',60,166,0,'10k / 1%');dc.place('C401',115,166,0,'10nF');dc.link(['R401.2','R402.1'],'VBUS_DIV_RAW');dc.rail(['R402.2','C401.2'],'GND',180);
dc.text('24.0V planned / 12V initial test. U701 on: VADC ~= VMOT / 17.5. See sheet 11.\nF1=10A backup. Upstream branch fuse protects the cable.\n1.5mm2 Cu / <=1.5m one-way / <=6A RMS DC design budget.',180,122,1.05);

power.section('USB conversion — separate from DC buck',20,32,255);power.place('U601',83.82,60.96,0);power.place('C601',40.64,78.74,0,'1uF / 16V');power.place('C602',132.08,78.74,0,'4.7uF / 16V');power.place('R604',172.72,78.74,0,'100k bleed');
power.section('DC priority and reverse-current blocking',20,99,255);power.place('U602',139.7,139.7);power.place('R601',45.72,127,0,'182k / 1%');power.place('R602',45.72,152.4,0,'100k / 1%');power.place('C603',88.9,152.4,0,'100nF');power.link(['R601.2','R602.1'],'MUX_PR1');power.text('VIN1 = DC buck / VIN2 = USB LDO\nNominal DC threshold: 2.82V\nC5 on MCU sheet is SYS bulk.\nNo USB connection to VMOT.',198,120,1.05);
power.text('USB service only: no motor drive. Rearm interlock is on sheet 10.\nVerify VBUS current, inrush, suspend, handover and reverse leakage on prototype.',20,183,1.05);

mcu.section('MCU and assigned signal interfaces',20,32,175);mcu.place('U1',100.33,106.68);
mcu.section('RESET / BOOT / SWD',205,32,195);mcu.place('SW1',228.6,60.96,0,'RESET');mcu.place('C13',228.6,88.9,0,'100nF');mcu.place('SW2',292.1,60.96,0,'BOOT');mcu.place('R2',292.1,88.9,0,'10k');mcu.place('J1',365.76,66.04,0,'SWD holes: 3V3 / IO / CLK / NRST / GND');
mcu.section('HSE / status indication',205,112,195);mcu.place('Y1',236.22,137.16,0,'8MHz / CL 8pF');mcu.place('R1',215.9,157.48,90,'0R tune');mcu.place('C11',259.08,144.78,0,'10pF tune');mcu.place('C12',292.1,144.78,0,'10pF tune');mcu.place('R13',332.74,137.16,90,'10k / low current');mcu.place('D2',365.76,137.16,180,'POWER');mcu.link(['R13.2','D2.2'],'LED_PWR_A');mcu.place('R14',332.74,162.56,90,'1k');mcu.place('D3',365.76,162.56,180,'STATUS');mcu.link(['R14.2','D3.2'],'LED_STATUS_A');
mcu.section('Digital decoupling — place one 100nF at each VDD',20,176,175);['C1','C2','C3','C4','C5','C10'].forEach((r,i)=>mcu.place(r,35.56+i*25.4,200.66,0,r==='C5'?'10uF':'100nF'));mcu.rail(['C1','C2','C3','C4','C5','C10'].map(r=>r+'.1'),'+3.3V',190.5);mcu.rail(['C1','C2','C3','C4','C5','C10'].map(r=>r+'.2'),'GND',213.36);
mcu.section('Quiet analog rail — ADC and switched DRV reference',205,176,195);mcu.place('FB1',223.52,190.5,90,'BLM18AG601');['C6','C7','C8','C9'].forEach((r,i)=>mcu.place(r,264.16+i*30.48,200.66,0,['C6','C8'].includes(r)?'100nF':'1uF'));mcu.rail(['C6','C7','C8','C9'].map(r=>r+'.1'),'+3.3VA',190.5);mcu.rail(['C6','C7','C8','C9'].map(r=>r+'.2'),'GND',213.36);
mcu.section('Phase current anti-alias filters',20,225,220);for(let i=0;i<3;i++){let x=40.64+i*68.58;let r='R'+(10+i),c='C'+(23+i),bleed='R'+(802+i);mcu.place(r,x,243.84,90,'100R');mcu.place(c,x+20.32,254,0,'1nF');mcu.place(bleed,x+40.64,254,0,'100k / idle');mcu.link([r+'.2',c+'.1'],'CUR_'+['U','V','W'][i]);mcu.wire(mcu.pin(c+'.1'),mcu.pin(bleed+'.1'));mcu.junction(mcu.pin(c+'.1'));mcu.handled.add(bleed+'.1');}
mcu.section('Board temperature (PB2 / DC only)',260,217,140);mcu.place('R506',274.32,238.76,0,'10k');mcu.place('TH501',312.42,238.76,0,'10k NTC');mcu.place('R507',353.06,237.49,90,'1k');mcu.place('C503',381,241.3,0,'100nF');mcu.link(['R507.2','C503.1'],'TEMP_BOARD');

drv.section('Gate driver and sense connections',20,32,200);drv.place('U2',119.38,106.68);
drv.section('VM / VIN local bypass',230,32,175);['C14','C15','C20'].forEach((r,i)=>drv.place(r,251.46+i*50.8,60.96,0,({C14:'100nF / 50V',C15:'10uF / 50V',C20:'2.2uF / 50V'})[r]));drv.rail(['C14.1','C15.1','C20.1'],'VMOT',48.26);drv.rail(['C14.2','C15.2','C20.2'],'GND',76.2);
drv.section('Charge pump / internal LDO / VREF',230,86,175);['C16','C17','C18','C19'].forEach((r,i)=>drv.place(r,243.84+i*43.18,114.3,0,({C16:'47nF / 50V',C17:'1uF / 50V',C18:'1uF / DVDD',C19:'100nF / VREF'})[r]));
drv.section('DC-only buck — output isolated from service rail',230,150,175);drv.place('C21',251.46,172.72,90,'100nF / CB');drv.place('L1',302.26,172.72,90,'22uH / XAL5050');drv.place('D1',251.46,203.2,270,'SS2FH6');drv.place('R3',345.44,180.34,0,'33.2k / 1%');drv.place('R4',345.44,205.74,0,'10k / 1%');drv.place('C22',383.54,195.58,0,'22uF / 16V');drv.link(['R3.2','R4.1'],'FB');drv.place('C802',383.54,238.76,0,'22uF / 16V');drv.text('C22 + C802: 44uF nominal. Model-derived reserve >18uF at 3.6V.\nR802..804 bleed current ADC inputs; calibrate loaded gain/offset.',230,263,0.95);
drv.section('Defined logic defaults',20,175,195);for(const [i,r] of ['R5','R6','R7','R9'].entries())drv.place(r,38.1+i*45.72,200.66,0,({R5:'100k / nSHDN',R6:'2.2k / MISO',R7:'4.7k / CS',R9:'4.7k / FAULT'})[r]);
drv.text('DRV_EN is generated on sheet 10. USB / reset / DC loss clears the arm latch.\nAfter release, PB6 must make a new LOW-to-HIGH transition. R8 holds ENABLE low.',25,237,1.15);

for(let i=0;i<3;i++){const ph=['U','V','W'][i],x=76.2+i*116.84;stage.section(ph+' phase / high and low side',x-55,34,107);stage.place('Q'+(1+2*i),x,78.74,0,'CSD18540Q5B');stage.place('Q'+(2+2*i),x,124.46,0,'CSD18540Q5B');stage.place('R'+(201+2*i),x-38.1,76.2,90,'0R tune');stage.place('R'+(202+2*i),x-38.1,121.92,90,'0R tune');stage.place('R'+(207+i),x,160.02,0,'2mR / 3W');const caps=[['C_BUS2','C_BUS3'],['C_BUS8','C_BUS7'],['C_BUS10','C_BUS9']][i];caps.forEach((r,j)=>stage.place(r,x-25.4+j*45.72,205.74,0,j?'4.7uF / 50V':'100nF / 50V'));stage.rail(caps.map(r=>r+'.1'),'VMOT',193.04);stage.rail(caps.map(r=>r+'.2'),'GND',218.44);}
stage.section('Bulk storage and motor connection',20,234,380);['C_BUS1','C_BUS4','C_BUS5','C_BUS6'].forEach((r,i)=>stage.place(r,45.72+i*66.04,256.54,0,'120uF / 50V'));stage.rail(['C_BUS1.1','C_BUS4.1','C_BUS5.1','C_BUS6.1'],'VMOT',246.38);stage.rail(['C_BUS1.2','C_BUS4.2','C_BUS5.2','C_BUS6.2'],'GND',269.24);stage.place('J2',363.22,228.6,0,'U / V / W solder pads');

enc.section('Motor-axis sensor / 3.3V mode',20,32,255);enc.place('U4',96.52,83.82);enc.place('R306',35.56,127,0,'10k / CS');enc.place('R307',223.52,132.08,90,'100R / MISO');enc.place('R303',157.48,66.04,90,'100R / A');enc.place('R304',157.48,83.82,90,'100R / B');enc.place('R305',157.48,101.6,90,'100R / Z');enc.place('C303',93.98,137.16,0,'100nF');enc.place('C304',139.7,137.16,0,'1uF');enc.rail(['U4.11','U4.12'],'BUCK_3V3',55.88);enc.rail(['C303.1','C304.1'],'BUCK_3V3',124.46);enc.rail(['C303.2','C304.2'],'GND',149.86);enc.text('VDD and VDD3V3 use DC BUCK_3V3. TEST is grounded.\nSeven SPI/ABI lines cross U701 on sheet 11. USB service isolates them.\nABI supplies fast position; SPI absolute-angle/parity validation is firmware work.\nMagnet alignment, gap and motor electrical zero require physical measurement.',20,166,1.15);

can.section('Single CAN port / default standby',20,32,255);can.place('U3',83.82,73.66);can.place('J3',228.6,71.12,0,'CANH / CANL / GND');can.place('D301',180.34,106.68,0,'ESD2CANFD24');can.place('R301',205.74,137.16,0,'120R / DNP');can.place('C301',50.8,124.46,0,'100nF VCC');can.place('C302',96.52,124.46,0,'100nF VIO');can.place('R302',142.24,139.7,0,'10k standby');can.rail(['C301.1','C302.1'],'+3.3V',111.76);can.rail(['C301.2','C302.2'],'GND',137.16);can.text('R301 is not fitted by default. Fit termination at the two bus ends only.\nR302 pulls STB high during reset / ROM DFU. PB7 enables normal operation.\nKeep connector-to-ESD return short. CAN cable and data rate remain to be qualified.',20,170,1.1);

usb.section('USB-C / ESD / hardware data disconnect',20,32,255);usb.place('J6',35.56,71.12);usb.place('U501',121.92,73.66);usb.place('U502',210.82,73.66);usb.place('R501',55.88,114.3,0,'5.1k / CC1');usb.place('R502',96.52,114.3,0,'5.1k / CC2');usb.place('C501',137.16,114.3,0,'100nF / VBUS');usb.place('C502',233.68,119.38,0,'100nF / 3V3');
usb.section('VBUS presence — active-low USB_NO_VBUS',20,144,255);usb.place('R503',45.72,166.37,90,'10k');usb.place('R504',93.98,173.99,0,'1M');usb.place('Q501',142.24,172.72,0,'2N7002');usb.place('R505',167.64,166.37,0,'47k');usb.text('VBUS feeds U801/U802 then U601 (sheets 12/3). No PD or motor power.\nUSB_NO_VBUS=LOW connects data and inhibits the gate driver.',20,193,1.0);


arm.section('1 / USB and reset qualification',20,32,120);
arm.place('U603',83.82,71.12);arm.place('C604',38.1,106.68,0,'100nF');
arm.text('MR = NRST AND USB_NO_VBUS\nEither input LOW asynchronously clears arm.',20,124,1.1);
arm.section('2 / BUCK and motor-bus monitors / open-drain clear',155,32,244);
arm.place('R605',165.1,60.96,0,'61.9k / 0.1%');arm.place('R606',165.1,86.36,0,'10k / 0.1%');
arm.link(['R605.2','R606.1'],'BUCK_SENSE');arm.place('C608',200.66,109.22,0,'1nF / C0G');
arm.place('U604',243.84,71.12);arm.place('R607',274.32,109.22,0,'47k / CLEAR');arm.place('C605',238.76,109.22,0,'100nF');
arm.place('R608',307.34,60.96,0,'221k / 0.1%');arm.place('R609',307.34,86.36,0,'10k / 0.1%');
arm.link(['R608.2','R609.1'],'VMOT_ARM_SENSE');arm.place('C610',340.36,109.22,0,'1nF / C0G');
arm.place('U607',365.76,71.12);arm.place('C609',375.92,109.22,0,'100nF');
arm.place('TP601',307.34,132.08,0,'CLEAR_N');
arm.text('Both CT pins open: 12..28ms delay. Nominal falling thresholds: BUCK 2.912V / VMOT 9.356V.',155,140,1.0);
arm.section('3 / New PB6 rising edge required after every inhibit',20,149,186);
arm.place('U605',109.22,209.55);arm.place('R603',38.1,200.66,0,'10k / MCU EN');arm.place('C606',38.1,236.22,0,'100nF');arm.place('TP602',165.1,226.06,0,'LATCH_Q');
arm.section('4 / PB6 LOW always removes driver enable',220,149,179);
arm.place('U606',297.18,190.5);arm.place('R8',365.76,195.58,0,'10k / DRV EN');arm.place('C607',241.3,226.06,0,'100nF');arm.place('TP603',365.76,231.14,0,'DRV_EN');
arm.text('ENABLE = PB6 AND latched-Q.\nUnused latch: CLR=0, PRE=1, D=CLK=0; outputs NC.\nAll HCS74 inputs are Schmitt-triggered.\nAfter stable rails / reset release, firmware waits >=100ms,\nkeeps PWM inactive and PB6 LOW, then explicitly arms.\nScope-test ramps, short dips and asynchronous timing.',220,241,1.05);


iso.section('Eight-channel DC boundary / passive bidirectional switch',20,32,210);
iso.place('U701',121.92,123.19);iso.place('C701',38.1,175.26,0,'100nF / local');
iso.section('Qualified rails + no USB + no reset -> connect',242,32,156);
iso.place('U702',325.12,68.58);iso.place('R701',375.92,67.31,0,'10k / default OFF');
iso.place('C702',266.7,101.6,0,'100nF');iso.place('R702',320.04,101.6,0,'10k / DC bleed');
iso.text('U701 + U702 use BUCK_3V3, not SYS.\nCLEAR_N LOW -> OE HIGH -> isolated.\nCLEAR_N HIGH -> OE LOW -> connected.\nClear recovery alone still does NOT arm the driver.',242,124,1.05);
iso.section('Encoder-side defaults / <=0.101V at 1uA leakage',20,197,220);
for(let i=0;i<6;i++)iso.place('R'+(703+i),33.02+i*35.56,223.52,0,['SCK','MOSI','MISO','A','B','Z'][i]+' / 100k');
iso.text('ENC CS uses R306=10k to DC rail. Seven lines have defined off-state levels.\nVMOT ADC crosses channel 8: R709 loads the 150k/10k divider.\nNominal scale is 17.5, not 16; C401=10nF remains on ADC side.\nSignal integrity, power ramps and leakage at temperature need bench tests.',20,248,1.05);
iso.section('DRV VREF / low-resistance supply switch',242,152,156);
iso.place('U703',317.5,194.31);iso.place('C703',254,207.01,0,'1uF / local');
iso.place('R710',375.92,209.55,0,'10k / VREF bleed');
iso.place('R711',375.92,177.8,90,'100R / QOD');
iso.place('R709',264.16,238.76,0,'100k / ADC default');
iso.text('ON=CLEAR_N. QOD via R711; C19 at DRV VREF.\nVREF + NTC disabled in USB/reset/DC loss.\nWait for rail settling and calibrate current offsets\nbefore explicit arm. PCB not synchronized.',290,241,1.05);

const diso=new Sheet('driver_isolation.kicad_sch','13 / DC driver isolation and service defaults','A3');
diso.section('PWM / SPI clock and data into DC driver',20,32,180);
diso.place('U901',106.68,109.22);diso.place('C901',35.56,170.18,0,'100nF');
diso.section('CS / return data / fault / current feedback',222,32,180);
diso.place('U902',304.8,109.22);diso.place('C902',233.68,170.18,0,'100nF');
diso.place('R901',350.52,170.18,0,'100k / MISO');diso.place('R902',388.62,170.18,0,'100k / FAULT');
diso.section('DC-side defaults: input logic LOW while isolated',20,192,380);
for(let i=0;i<8;i++)diso.place('R'+(903+i),30.48+i*35.56,223.52,0,'47k');
for(let i=0;i<3;i++)diso.place('R'+(911+i),320.04+i*33.02,223.52,0,'100k / SO');
diso.text(`U901/U902 powered by BUCK_3V3; OE=PERIPH_ISOLATE.
USB, reset or unqualified DC isolates all driver communication and feedback.
Unused channels A7/B7 + A8/B8 on U902 are grounded. Service ADC values are invalid.
Current calibration includes switch Ron and 100k bleeds. ENABLE remains a separate hardware inhibit.`,20,247,1.05);

for(let i=1;i<pages.length;i++){
const p=pages[i],col=(i-1)%3,row=Math.floor((i-1)/3),x=20+col*132,y=40+row*39;overview.draw.push(`(sheet (at ${x} ${y}) (size 116 20) (stroke (width 0.254) (type default)) (fill (color 0 0 0 0)) (uuid "${p.instanceId}") (property "Sheetname" ${JSON.stringify(p.title)} (at ${x} ${y-1} 0) (effects (font (size 1.15 1.15)) (justify left bottom))) (property "Sheetfile" "${p.file}" (at ${x} ${y+21} 0) (effects (font (size 1 1)) (justify left top))) (instances (project "stm32G474" (path "/${rootId}" (page "${i+1}")))))`)}
overview.text('Power: J5 / VMOT -> DRV buck -> BUCK_3V3 -> U602 -> +3.3V\nService: J6 / USB_VBUS -> U801/U802 -> U601 -> USB_3V3 -> U602 -> +3.3V\nUSB present: motor driver inhibited in hardware. Updates use ROM DFU / SWD; ROM suspend not yet verified.\nDRAFT: PCB sync, power transitions, USB current/suspend, thermal and EMC tests are pending.',20,229,1.1);
// Explicit local connections keep functional circuits readable across sheets.
for(let i=0;i<3;i++){
 const hi='Q'+(1+2*i),lo='Q'+(2+2*i),rgH='R'+(201+2*i),rgL='R'+(202+2*i),rs='R'+(207+i);
 stage.connect([hi+'.3',lo+'.2'],'PHASE_'+['U','V','W'][i]);
 stage.connect([lo+'.3',rs+'.1'],['SPA','SPB','SPC'][i]);
 stage.connect([rgH+'.2',hi+'.1']);stage.connect([rgL+'.2',lo+'.1']);
}
power.rail(['C601.1','U601.1','U601.3'],'USB_LDO_IN',48.26);
power.rail(['C602.1','R604.1','U601.5'],'USB_3V3',48.26);
power.rail(['C601.2','C602.2','R604.2','U601.2'],'GND',91.44);
// C401 is on the ADC side of U701, not the raw divider.

for(const [i,net] of ['GND','VMOT','USB_VBUS','BUCK_3V3','+3.3VA'].entries()){
 const ref='#FLG'+(601+i);add(ref,'power:PWR_FLAG','PWR_FLAG','',{'1':net});overview.place(ref,25.4+i*31.75,215.9);overview.handled.add(ref+'.1');overview.wire([25.4+i*31.75,215.9],[30.48+i*31.75,215.9]);overview.label(net,[30.48+i*31.75,215.9]);
 for(const p of kids(components.get(ref).ast,'property'))if(!kid(p,'hide'))p.push(['hide','yes']);
 kid(components.get(ref).ast,'in_bom')[1]='no';kid(components.get(ref).ast,'on_board')[1]='no';
}
const blocks=['J5 -> fuse / TVS / local bypass\nVMOT measurement -> MCU PC3','USB 5V -> 3.3V LDO / power mux\nDC priority / reverse-current blocking','G474 / RESET / BOOT / SWD / 8MHz\n3-phase current / bus voltage / temperature','6 PWM / SPI / fault / current amplifier\nDC buck / USB service enable inhibit','3 identical half-bridges / 2mR shunts\nDC-link bypass / motor U-V-W solder pads','SPI absolute angle + ABI feedback\n3.3V operation / independent chip select','CANH / CANL / GND / ESD\nDefault standby / optional end termination','USB-C / CC resistors / ESD / data switch\nVBUS detection / ROM DFU service','USB / reset / DC loss -> clear arm latch\nNew PB6 rising edge -> DRV enable','DC encoder / eight isolated signals\nSwitched DRV reference / USB load reduction','Reverse blocker + 50..100mA limiter\nConnector bleed / USB service only'];
for(let i=0;i<11;i++)overview.text(blocks[i],24+i%3*132,45+Math.floor(i/3)*39,1.3);
// Horizontal labels on the new interlock sheet keep long signal names off bodies.
for(const target of [arm,iso,enc,guard,diso])for(const c of target.parts)for(const p of c.pins){
 const node=c.ref+'.'+p.num;
 if(target.handled.has(node)||p.net==null||p.net===node||p.angle%180===0)continue;
 const r=p.angle*Math.PI/180;
 const elbow=[p.pos[0],rnd(p.pos[1]+5.08*Math.sin(r))];
 const end=[rnd(elbow[0]+7.62),elbow[1]];
 target.wire(p.pos,elbow);target.wire(elbow,end);target.label(p.net,end);target.handled.add(node);
}
for(const [ref,c] of components)if(!c.sheet)throw Error('Not placed: '+ref);
fs.mkdirSync(out,{recursive:true});
for(const n of ['stm32G474.kicad_pro','stm32G474.kicad_dru','sym-lib-table','fp-lib-table','MotorDriver_Custom.kicad_sym','MotorDriver_Footprints.pretty'])fs.cpSync(path.join(source,n),path.join(out,n),{recursive:true});
// SCHURTER UMT-H drawing: pads 3.75 x 5.6 mm, inner gap 10 mm.
fs.writeFileSync(path.join(out,'MotorDriver_Footprints.pretty','Fuse_Schurter_UMT-H.kicad_mod'),`(footprint "Fuse_Schurter_UMT-H" (version 20240108) (generator "pcbnew") (layer "F.Cu")
 (descr "SCHURTER UMT-H 3403.0284.23; manufacturer recommended 3.75x5.6mm pads; 10mm inner gap; body 15.4x5.35x5.35mm")
 (property "Reference" "REF**" (at 0 -3.5) (layer "F.SilkS") (effects (font (size 1 1) (thickness 0.15))))
 (property "Value" "Fuse_Schurter_UMT-H" (at 0 3.5) (layer "F.Fab") (effects (font (size 1 1) (thickness 0.15))))
 (attr smd)
 (fp_rect (start -7.7 -2.675) (end 7.7 2.675) (stroke (width 0.1) (type default)) (fill none) (layer "F.Fab"))
 (fp_line (start -4.7 -2.9) (end 4.7 -2.9) (stroke (width 0.12) (type default)) (layer "F.SilkS"))
 (fp_line (start -4.7 2.9) (end 4.7 2.9) (stroke (width 0.12) (type default)) (layer "F.SilkS"))
 (fp_rect (start -9 -3.05) (end 9 3.05) (stroke (width 0.05) (type default)) (fill none) (layer "F.CrtYd"))
 (pad "1" smd rect (at -6.875 0) (size 3.75 5.6) (layers "F.Cu" "F.Paste" "F.Mask"))
 (pad "2" smd rect (at 6.875 0) (size 3.75 5.6) (layers "F.Cu" "F.Paste" "F.Mask"))
)\n`);
// Register the exact project symbol so native library parity remains checked.
const customPath=path.join(out,'MotorDriver_Custom.kicad_sym');
const custom=parse(fs.readFileSync(customPath,'utf8'));
for(const sourceSymbol of [hcs,supervisor,bus,limit,ldo]){const symbol=clone(sourceSymbol);symbol[1]=q(val(symbol[1]).split(':')[1]);custom.push(symbol);}
fs.writeFileSync(customPath,serial(custom)+'\n');
for(const p of pages)fs.writeFileSync(path.join(out,p.file),p.finish());
fs.writeFileSync(path.join(out,'e15-build-manifest.json'),JSON.stringify({revision:'E15-DRAFT',source,sheets:pages.map(p=>p.file),componentCount:[...components.keys()].filter(r=>!r.startsWith('#')).length,added:[...components.keys()].filter(r=>!r.startsWith('#')&&!initial.components.has(r)),pcbSynchronized:false},null,2)+'\n');
console.log('Generated',out,'sheets',pages.length,'components',components.size);
