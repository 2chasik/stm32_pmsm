// E10 schematic draft: preserved E9 component identities + reviewed power-path delta.
// Generates a NEW directory only. Never writes a board or an open schematic.
const fs=require('fs'), path=require('path'), crypto=require('crypto');
const graph=require('./schematic_static');
const source=path.resolve(process.argv[2]||'hardware/controller/verification/s3/candidate11');
const out=path.resolve(process.argv[3]||'hardware/controller/verification/e10/candidate');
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
add('U601','Regulator_Linear:TPS7A20xxxDBV','TPS7A2033PDBVR','Package_TO_SOT_SMD:SOT-23-5',{'1':'USB_VBUS','2':'GND','3':'USB_VBUS','4':null,'5':'USB_3V3'});
add('U602','Power_Management:TPS2116DRL','TPS2116DRLR','Package_TO_SOT_SMD:SOT-583-8',{'1':'GND','2':'+3.3V','3':'BUCK_3V3','4':'MUX_PR1','5':'BUCK_3V3','6':'USB_3V3','7':'+3.3V','8':null});
add('U603','74xGxx:74LVC1G97','SN74LVC1G97DCKR','Package_TO_SOT_SMD:SOT-363_SC-70-6',{'1':'GND','2':'GND','3':'MCU_DRV_EN','4':'DRV_EN','5':'BUCK_3V3','6':'USB_NO_VBUS'});
const passive=(ref,id,v,fp,n1,n2)=>add(ref,id,v,fp,{'1':n1,'2':n2});
for(const [ref,v,n] of [['C601','1uF 16V X7R','USB_VBUS'],['C602','4.7uF 10V X7R','USB_3V3'],['C603','100nF 16V X7R','BUCK_3V3'],['C604','100nF 16V X7R','BUCK_3V3']])passive(ref,'Device:C',v,'Capacitor_SMD:C_0603_1608Metric',n,'GND');
for(const [ref,v,n1,n2] of [['R601','182k 1%','BUCK_3V3','MUX_PR1'],['R602','100k 1%','MUX_PR1','GND'],['R603','10k 1%','MCU_DRV_EN','GND'],['R604','100k 1%','USB_3V3','GND']])passive(ref,'Device:R',v,'Resistor_SMD:R_0603_1608Metric',n1,n2);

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
 const width=this.paper==='A3'?420:297;this.text('STM32 PMSM / E10 — SCHEMATIC REVIEW',12,13,2);this.text(this.title,12,19,1.35);this.line(12,26,width-12,26);
 return `(kicad_sch (version 20260306) (generator "eeschema") (generator_version "10.0") (uuid "${this.id}") (paper "${this.paper}")\n(title_block (title ${JSON.stringify(this.title)}) (date "2026-09-19") (rev "E10-DRAFT") (company "STM32 PMSM joint controller") (comment 1 "SCHEMATIC REVIEW — NOT FABRICATION RELEASE"))\n(lib_symbols\n${[...this.usedLibs].map(id=>serial(libs.get(id))).join('\n')}\n)\n${this.parts.map(c=>serial(c.ast)).join('\n')}\n${this.draw.join('\n')}\n${this.file==='stm32G474.kicad_sch'?'(sheet_instances (path "/" (page "1")))':''}\n(embedded_fonts no))\n`}
}
const overview=new Sheet('stm32G474.kicad_sch','01 / System map and review boundaries');
const dc=new Sheet('power_input.kicad_sch','02 / DC input, protection and bus measurement');
const power=new Sheet('logic_power.kicad_sch','03 / DC + USB logic power and service interlock');
const mcu=new Sheet('mcu.kicad_sch','04 / MCU, clocks, debug and analog acquisition','A3');
const drv=new Sheet('driver.kicad_sch','05 / DRV8323RS, local supplies and DC buck','A3');
const stage=new Sheet('power_stage.kicad_sch','06 / Three-phase bridge and Kelvin current sensing','A3');
const enc=new Sheet('encoder.kicad_sch','07 / AS5047P motor-shaft encoder');
const can=new Sheet('interfaces.kicad_sch','08 / CAN physical interface');
const usb=new Sheet('usb_service.kicad_sch','09 / USB-C data, ESD and VBUS detection');

dc.section('Protected DC input',20,32,255);dc.place('J5',45,64,180,'XT60PW-M30.G.Y');dc.place('F1',95,60.96,90,'30A — REVIEW');dc.place('D_TVS1',145,82,270,'SMCJ28A');dc.place('C_IN1',195,82,0,'4.7uF / 50V');dc.place('C_IN2',240,82,0,'100nF / 50V');
dc.rail(['F1.2','D_TVS1.1','C_IN1.1','C_IN2.1'],'VMOT',72);dc.rail(['J5.1','D_TVS1.2','C_IN1.2','C_IN2.2'],'GND',94);dc.connect(['J5.2','F1.1']);dc.wire([71.12,60.96],[71.12,55.88]);dc.junction([71.12,60.96]);dc.label('VMOT_RAW',[71.12,55.88]);
dc.section('Bus voltage to MCU ADC (PC3)',20,115,160);dc.place('R401',60,141,0,'150k / 1%');dc.place('R402',60,166,0,'10k / 1%');dc.place('C401',115,166,0,'10nF');dc.link(['R401.2','R402.1'],'VBUS_SENSE');dc.rail(['R402.2','C401.2'],'GND',180);
dc.text('24.0V planned / 12V initial test. Divider: VADC = VMOT / 16.\nF1, TVS, external clamp and regeneration protection remain unqualified.\nDo not interpret 30A fuse marking as a motor or PCB current rating.',180,122,1.05);

power.section('USB conversion — separate from DC buck',20,32,255);power.place('U601',83.82,60.96,0);power.place('C601',40.64,78.74,0,'1uF / 16V');power.place('C602',132.08,78.74,0,'4.7uF / 10V');power.place('R604',172.72,78.74,0,'100k bleed');
power.section('DC priority and reverse-current blocking',20,99,255);power.place('U602',139.7,139.7);power.place('R601',45.72,127,0,'182k / 1%');power.place('R602',45.72,152.4,0,'100k / 1%');power.place('C603',88.9,152.4,0,'100nF');power.link(['R601.2','R602.1'],'MUX_PR1');power.text('VIN1 = DC buck / VIN2 = USB LDO\nNominal DC threshold: 2.82V\nC5 on MCU sheet is SYS bulk.\nNo USB connection to VMOT.',198,120,1.05);
power.text('USB service only: no motor drive. Interlock is on driver sheet.\nVerify VBUS current, inrush, suspend, handover and reverse leakage on prototype.',20,183,1.05);

mcu.section('MCU and assigned signal interfaces',20,32,175);mcu.place('U1',100.33,106.68);
mcu.section('RESET / BOOT / SWD',205,32,195);mcu.place('SW1',228.6,60.96,0,'RESET');mcu.place('C13',228.6,88.9,0,'100nF');mcu.place('SW2',292.1,60.96,0,'BOOT');mcu.place('R2',292.1,88.9,0,'10k');mcu.place('J1',365.76,66.04,0,'SWD holes: 3V3 / IO / CLK / NRST / GND');
mcu.section('HSE / status indication',205,112,195);mcu.place('Y1',236.22,137.16,0,'8MHz / CL 8pF');mcu.place('R1',215.9,157.48,90,'0R tune');mcu.place('C11',259.08,144.78,0,'10pF tune');mcu.place('C12',292.1,144.78,0,'10pF tune');mcu.place('R13',332.74,137.16,90,'1k');mcu.place('D2',365.76,137.16,180,'POWER');mcu.link(['R13.2','D2.2'],'LED_PWR_A');mcu.place('R14',332.74,162.56,90,'1k');mcu.place('D3',365.76,162.56,180,'STATUS');mcu.link(['R14.2','D3.2'],'LED_STATUS_A');
mcu.section('Digital decoupling — place one 100nF at each VDD',20,176,175);['C1','C2','C3','C4','C5','C10'].forEach((r,i)=>mcu.place(r,35.56+i*25.4,200.66,0,r==='C5'?'10uF':'100nF'));mcu.rail(['C1','C2','C3','C4','C5','C10'].map(r=>r+'.1'),'+3.3V',190.5);mcu.rail(['C1','C2','C3','C4','C5','C10'].map(r=>r+'.2'),'GND',213.36);
mcu.section('Quiet analog rail — ADC/VREF and DRV reference',205,176,195);mcu.place('FB1',223.52,190.5,90,'BLM18AG601');['C6','C7','C8','C9'].forEach((r,i)=>mcu.place(r,264.16+i*30.48,200.66,0,['C6','C8'].includes(r)?'100nF':'1uF'));mcu.rail(['C6','C7','C8','C9'].map(r=>r+'.1'),'+3.3VA',190.5);mcu.rail(['C6','C7','C8','C9'].map(r=>r+'.2'),'GND',213.36);
mcu.section('Phase current anti-alias filters',20,225,220);for(let i=0;i<3;i++){let x=40.64+i*68.58;let r='R'+(10+i),c='C'+(23+i);mcu.place(r,x,243.84,90,'100R');mcu.place(c,x+20.32,254,0,'1nF');mcu.link([r+'.2',c+'.1'],'CUR_'+['U','V','W'][i]);}
mcu.section('Board temperature (PB2)',260,217,140);mcu.place('R506',274.32,238.76,0,'10k');mcu.place('TH501',312.42,238.76,0,'10k NTC');mcu.place('R507',353.06,237.49,90,'1k');mcu.place('C503',381,241.3,0,'100nF');mcu.link(['R507.2','C503.1'],'TEMP_BOARD');

drv.section('Gate driver and sense connections',20,32,200);drv.place('U2',119.38,106.68);
drv.section('VM / VIN local bypass',230,32,175);['C14','C15','C20'].forEach((r,i)=>drv.place(r,251.46+i*50.8,60.96,0,({C14:'100nF / 50V',C15:'10uF / 50V',C20:'2.2uF / 50V'})[r]));drv.rail(['C14.1','C15.1','C20.1'],'VMOT',48.26);drv.rail(['C14.2','C15.2','C20.2'],'GND',76.2);
drv.section('Charge pump / internal LDO / VREF',230,86,175);['C16','C17','C18','C19'].forEach((r,i)=>drv.place(r,243.84+i*43.18,114.3,0,({C16:'47nF / 50V',C17:'1uF / 50V',C18:'1uF / DVDD',C19:'100nF / VREF'})[r]));
drv.section('DC-only buck — output isolated from service rail',230,150,175);drv.place('C21',251.46,172.72,90,'100nF / CB');drv.place('L1',302.26,172.72,90,'22uH / LPS4018');drv.place('D1',251.46,203.2,270,'SS2FH6');drv.place('R3',345.44,180.34,0,'33.2k / 1%');drv.place('R4',345.44,205.74,0,'10k / 1%');drv.place('C22',383.54,195.58,0,'10uF / 16V');drv.link(['R3.2','R4.1'],'FB');
drv.section('Defined logic defaults',20,175,195);for(const [i,r] of ['R5','R6','R7','R9'].entries())drv.place(r,38.1+i*45.72,200.66,0,({R5:'100k / nSHDN',R6:'2.2k / MISO',R7:'4.7k / CS',R9:'4.7k / FAULT'})[r]);
drv.section('USB service hardware inhibit',20,219,200);drv.place('U603',104.14,254);drv.place('R603',43.18,254,0,'10k / MCU EN');drv.place('R8',162.56,254,0,'10k / DRV EN');drv.place('C604',208.28,254,0,'100nF');drv.text('Y = IN2 AND IN0 (IN1 = GND). USB present forces DRV_EN LOW.\nDC buck powers the gate. USB removal can re-enable it if MCU EN is HIGH. Firmware latch required.',235,242,1.1);

for(let i=0;i<3;i++){const ph=['U','V','W'][i],x=76.2+i*116.84;stage.section(ph+' phase / high and low side',x-55,34,107);stage.place('Q'+(1+2*i),x,78.74,0,'CSD18540Q5B');stage.place('Q'+(2+2*i),x,124.46,0,'CSD18540Q5B');stage.place('R'+(201+2*i),x-38.1,76.2,90,'0R tune');stage.place('R'+(202+2*i),x-38.1,121.92,90,'0R tune');stage.place('R'+(207+i),x,160.02,0,'2mR / 3W');const caps=[['C_BUS2','C_BUS3'],['C_BUS8','C_BUS7'],['C_BUS10','C_BUS9']][i];caps.forEach((r,j)=>stage.place(r,x-25.4+j*45.72,205.74,0,j?'4.7uF / 50V':'100nF / 50V'));stage.rail(caps.map(r=>r+'.1'),'VMOT',193.04);stage.rail(caps.map(r=>r+'.2'),'GND',218.44);}
stage.section('Bulk storage and motor connection',20,234,380);['C_BUS1','C_BUS4','C_BUS5','C_BUS6'].forEach((r,i)=>stage.place(r,45.72+i*66.04,256.54,0,'120uF / 50V'));stage.rail(['C_BUS1.1','C_BUS4.1','C_BUS5.1','C_BUS6.1'],'VMOT',246.38);stage.rail(['C_BUS1.2','C_BUS4.2','C_BUS5.2','C_BUS6.2'],'GND',269.24);stage.place('J2',363.22,254,0,'U / V / W solder pads');

enc.section('Motor-axis sensor / 3.3V mode',20,32,255);enc.place('U4',96.52,83.82);enc.place('R306',35.56,127,0,'10k / CS');enc.place('R307',48.26,81.28,90,'100R');enc.place('R303',157.48,66.04,90,'100R / A');enc.place('R304',157.48,83.82,90,'100R / B');enc.place('R305',157.48,101.6,90,'100R / Z');enc.place('C303',93.98,137.16,0,'100nF');enc.place('C304',139.7,137.16,0,'1uF');enc.rail(['C303.1','C304.1'],'+3.3V',124.46);enc.rail(['C303.2','C304.2'],'GND',149.86);enc.text('VDD and VDD3V3 both on system 3.3V. TEST is grounded.\nSPI mode 1, independent CS. MISO output arbitration is required.\nABI supplies fast position; SPI absolute-angle/parity validation is firmware work.\nMagnet alignment, gap and motor electrical zero require physical measurement.',20,166,1.15);

can.section('Single CAN port / default standby',20,32,255);can.place('U3',83.82,73.66);can.place('J3',228.6,71.12,0,'CANH / CANL / GND');can.place('D301',180.34,106.68,0,'ESD2CANFD24');can.place('R301',205.74,137.16,0,'120R / DNP');can.place('C301',50.8,124.46,0,'100nF VCC');can.place('C302',96.52,124.46,0,'100nF VIO');can.place('R302',142.24,139.7,0,'10k standby');can.rail(['C301.1','C302.1'],'+3.3V',111.76);can.rail(['C301.2','C302.2'],'GND',137.16);can.text('R301 is not fitted by default. Fit termination at the two bus ends only.\nR302 pulls STB high during reset / ROM DFU. PB7 enables normal operation.\nKeep connector-to-ESD return short. CAN cable and data rate remain to be qualified.',20,170,1.1);

usb.section('USB-C / ESD / hardware data disconnect',20,32,255);usb.place('J6',35.56,71.12);usb.place('U501',121.92,73.66);usb.place('U502',210.82,73.66);usb.place('R501',55.88,114.3,0,'5.1k / CC1');usb.place('R502',96.52,114.3,0,'5.1k / CC2');usb.place('C501',137.16,114.3,0,'100nF / VBUS');usb.place('C502',233.68,119.38,0,'100nF / 3V3');
usb.section('VBUS presence — active-low USB_NO_VBUS',20,144,255);usb.place('R503',45.72,166.37,90,'10k');usb.place('R504',93.98,173.99,0,'1M');usb.place('Q501',142.24,172.72,0,'2N7002');usb.place('R505',167.64,166.37,0,'10k');usb.text('VBUS also feeds U601 on logic-power sheet. No PD or motor power.\nUSB_NO_VBUS=LOW connects data and inhibits the gate driver.',20,193,1.0);

for(let i=1;i<pages.length;i++){const p=pages[i],col=(i-1)%2,row=Math.floor((i-1)/2),x=20+col*137,y=40+row*33;overview.draw.push(`(sheet (at ${x} ${y}) (size 116 20) (stroke (width 0.254) (type default)) (fill (color 0 0 0 0)) (uuid "${p.instanceId}") (property "Sheetname" ${JSON.stringify(p.title)} (at ${x} ${y-1} 0) (effects (font (size 1.15 1.15)) (justify left bottom))) (property "Sheetfile" "${p.file}" (at ${x} ${y+21} 0) (effects (font (size 1 1)) (justify left top))) (instances (project "stm32G474" (path "/${rootId}" (page "${i+1}")))))`)}
overview.text('Power: J5 / VMOT -> DRV buck -> BUCK_3V3 -> U602 -> +3.3V\nService: J6 / USB_VBUS -> U601 -> USB_3V3 -> U602 -> +3.3V\nUSB present: motor driver inhibited in hardware. Updates use ROM DFU / SWD.\nDRAFT: PCB sync, power transitions, USB current/suspend, thermal and EMC tests are pending.',20,178,1.1);
// Explicit local connections keep functional circuits readable across sheets.
for(let i=0;i<3;i++){
 const hi='Q'+(1+2*i),lo='Q'+(2+2*i),rgH='R'+(201+2*i),rgL='R'+(202+2*i),rs='R'+(207+i);
 stage.connect([hi+'.3',lo+'.2'],'PHASE_'+['U','V','W'][i]);
 stage.connect([lo+'.3',rs+'.1'],['SPA','SPB','SPC'][i]);
 stage.connect([rgH+'.2',hi+'.1']);stage.connect([rgL+'.2',lo+'.1']);
}
power.rail(['C601.1','U601.1','U601.3'],'USB_VBUS',48.26);
power.rail(['C602.1','R604.1','U601.5'],'USB_3V3',48.26);
power.rail(['C601.2','C602.2','R604.2','U601.2'],'GND',91.44);
dc.connect(['C401.1','R402.1']);
for(const [i,net] of ['GND','VMOT','USB_VBUS','BUCK_3V3','+3.3VA'].entries()){
 const ref='#FLG'+(601+i);add(ref,'power:PWR_FLAG','PWR_FLAG','',{'1':net});overview.place(ref,25.4+i*31.75,170.18);overview.handled.add(ref+'.1');overview.wire([25.4+i*31.75,170.18],[30.48+i*31.75,170.18]);overview.label(net,[30.48+i*31.75,170.18]);
 for(const p of kids(components.get(ref).ast,'property'))if(!kid(p,'hide'))p.push(['hide','yes']);
 kid(components.get(ref).ast,'in_bom')[1]='no';kid(components.get(ref).ast,'on_board')[1]='no';
}
const blocks=['J5 -> fuse / TVS / local bypass\nVMOT measurement -> MCU PC3','USB 5V -> 3.3V LDO / power mux\nDC priority / reverse-current blocking','G474 / RESET / BOOT / SWD / 8MHz\n3-phase current / bus voltage / temperature','6 PWM / SPI / fault / current amplifier\nDC buck / USB service enable inhibit','3 identical half-bridges / 2mR shunts\nDC-link bypass / motor U-V-W solder pads','SPI absolute angle + ABI feedback\n3.3V operation / independent chip select','CANH / CANL / GND / ESD\nDefault standby / optional end termination','USB-C / CC resistors / ESD / data switch\nVBUS detection / ROM DFU service'];
for(let i=0;i<8;i++)overview.text(blocks[i],24+i%2*137,45+Math.floor(i/2)*33,1.3);
for(const [ref,c] of components)if(!c.sheet)throw Error('Not placed: '+ref);
fs.mkdirSync(out,{recursive:true});
for(const n of ['stm32G474.kicad_pro','stm32G474.kicad_dru','sym-lib-table','fp-lib-table','MotorDriver_Custom.kicad_sym','MotorDriver_Footprints.pretty'])fs.cpSync(path.join(source,n),path.join(out,n),{recursive:true});
for(const p of pages)fs.writeFileSync(path.join(out,p.file),p.finish());
fs.writeFileSync(path.join(out,'e10-build-manifest.json'),JSON.stringify({revision:'E10-DRAFT',source,sheets:pages.map(p=>p.file),componentCount:[...components.keys()].filter(r=>!r.startsWith('#')).length,added:[...components.keys()].filter(r=>!r.startsWith('#')&&!initial.components.has(r)),pcbSynchronized:false},null,2)+'\n');
console.log('Generated',out,'sheets',pages.length,'components',components.size);
