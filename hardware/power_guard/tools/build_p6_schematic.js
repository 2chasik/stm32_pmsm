// P6 source-side protection candidate. New output only; no PCB writes.
const fs=require('fs'), path=require('path'), crypto=require('crypto');
const graph=require('../../controller/tools/schematic_static');
const source=path.resolve(process.argv[2]||'hardware/power_guard');
const out=path.resolve(process.argv[3]||'hardware/power_guard/verification/p6/candidate-final');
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
const initial=graph.analyze(source,'power_guard.kicad_sch'), components=new Map(), libs=new Map(), files=new Map();
for(const sh of initial.sheets){const ast=parse(sh.text);files.set(path.basename(sh.file),ast);for(const l of kids(kid(ast,'lib_symbols'),'symbol'))libs.set(val(l[1]),l);for(const a of kids(ast,'symbol')){const ref=val(prop(a,'Reference')[2]);if(!ref.startsWith('#'))components.set(ref,{ast:a,old:initial.components.get(ref),nets:Object.fromEntries(initial.components.get(ref).pins.map(p=>[p.number,p.net]))})}}
const rootId=val(kid(files.get('power_guard.kicad_sch'),'uuid')[1]);
function stockLib(id){if(libs.has(id))return libs.get(id);const [lib,name]=id.split(':');let ast=parse(fs.readFileSync(path.join(stock,lib+'.kicad_sym'),'utf8'));const all=new Map(kids(ast,'symbol').map(x=>[val(x[1]),x]));function resolve(n){let a=clone(all.get(n));if(!a)throw Error('No symbol '+id);const parent=kid(a,'extends');if(parent){let b=resolve(val(parent[1]));const properties=new Map(kids(b,'property').map(x=>[val(x[1]),x]));for(const p of kids(a,'property'))properties.set(val(p[1]),p);b=b.filter(x=>!Array.isArray(x)||!['property','embedded_fonts'].includes(x[0]));a=[...b,...properties.values()];}for(const b of kids(a,'symbol'))b[1]=q(val(b[1]).replace(/.*(_\d+_\d+)$/,name+'$1'));a[1]=q(id);return a}let result=resolve(name);libs.set(id,result);return result}
function add(ref,id,value,fp,nets){const lib=stockLib(id);const props=kids(lib,'property').filter(p=>!val(p[1]).startsWith('ki_')).map(clone);let a=['symbol',['lib_id',q(id)],['at','0','0','0'],['unit','1'],['in_bom','yes'],['on_board','yes'],['dnp','no'],['uuid',q(uid(ref))],...props];prop(a,'Reference')[2]=q(ref);prop(a,'Value')[2]=q(value);prop(a,'Footprint')[2]=q(fp);components.set(ref,{ast:a,nets})}

const passive=(ref,id,v,fp,n1,n2)=>add(ref,id,v,fp,{'1':n1,'2':n2});
function field(ref,name,value){const a=components.get(ref).ast;const p=prop(a,name);if(p)p[2]=q(value);else a.push(['property',q(name),q(value),['at','0','0','0'],['effects',['font',['size','1','1']]],['hide','yes']]);}

const pages=[];
class Sheet {
 constructor(file,title,paper='A4'){this.file=file;this.title=title;this.paper=paper;this.id=file==='power_guard.kicad_sch'?rootId:uid(file);this.instanceId=uid(file+':instance');this.parts=[];this.draw=[];this.handled=new Set();this.seq=0;this.usedLibs=new Set();pages.push(this)}
 idFor(kind){return uid(this.file+':'+kind+':'+this.seq++)}
 text(t,x,y,size=1.2){this.draw.push(`(text ${JSON.stringify(t)} (at ${x} ${y} 0) (effects (font (size ${size} ${size})) (justify left top)) (uuid "${this.idFor('text')}"))`)}
 line(x1,y1,x2,y2){this.draw.push(`(polyline (pts (xy ${x1} ${y1}) (xy ${x2} ${y2})) (stroke (width 0.254) (type default)) (uuid "${this.idFor('line')}"))`)}
 section(t,x,y,w){this.text(t,x,y,1.65);this.line(x,y+5,x+w,y+5)}
 place(ref,x,y,angle=0,display){x=snap(x);y=snap(y);let c=components.get(ref);if(!c)throw Error('Missing '+ref);if(c.sheet)throw Error('Duplicate placement '+ref);c.sheet=this;c.x=x;c.y=y;c.angle=angle;this.parts.push(c);let a=c.ast;const id=val(kid(a,'lib_id')[1]);this.usedLibs.add(id);c.lib=libs.get(id)||stockLib(id);a=a.filter(z=>!Array.isArray(z)||!['at','mirror','instances','fields_autoplaced'].includes(z[0]));a.push(['at',String(x),String(y),String(angle)],['instances',['project',q('power_guard'),['path',q('/'+rootId+(this.id===rootId?'':'/'+this.instanceId)),['reference',q(ref)],['unit','1']]]]);c.ast=a;c.ref=ref;c.pins=[];
 for(const body of kids(c.lib,'symbol'))for(const p of kids(body,'pin')){let [px,py,pa]=kid(p,'at').slice(1).map(Number),r=angle*Math.PI/180;let pos=[rnd(x+px*Math.cos(r)-py*Math.sin(r)),rnd(y-px*Math.sin(r)-py*Math.cos(r))];let num=val(kid(p,'number')[1]);c.pins.push({num,pos,angle:(pa+angle)%360,net:c.nets[num],type:p[1]})}
 // KiCad reads fields in order; placement must precede their absolute positions.
 a.splice(a.indexOf(kid(a,'at')),1);a.splice(2,0,['at',String(x),String(y),String(angle)]);
 const small=/^(R|C|L|FB|D|TH|Y|Q)/.test(ref)&&!id.startsWith('P6Guard:')&&!ref.startsWith('Q');let nameY=small?(angle===90||angle===270||ref.startsWith('D')?y-5:y-2):Math.min(...c.pins.map(p=>p.pos[1]))-12;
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
 const width=this.paper==='A3'?420:297;this.text('STM32 PMSM / P6 — SCHEMATIC REVIEW',12,13,2);this.text(this.title,12,19,1.35);this.line(12,26,width-12,26);
 return `(kicad_sch (version 20260306) (generator "eeschema") (generator_version "10.0") (uuid "${this.id}") (paper "${this.paper}")\n(title_block (title ${JSON.stringify(this.title)}) (date "2026-09-19") (rev "P6-DRAFT") (company "PMSM external distribution and brake") (comment 1 "SCHEMATIC REVIEW — NOT FABRICATION RELEASE"))\n(lib_symbols\n${[...this.usedLibs].map(id=>serial(libs.get(id))).join('\n')}\n)\n${this.parts.map(c=>serial(c.ast)).join('\n')}\n${this.draw.join('\n')}\n${this.file==='power_guard.kicad_sch'?'(sheet_instances (path "/" (page "1")))':''}\n(embedded_fonts no))\n`}
}

const R='Resistor_SMD:R_0603_1608Metric',C='Capacitor_SMD:C_0603_1608Metric';
const set=(ref,key,v)=>prop(components.get(ref).ast,key)[2]=q(v);
const net=(r,p,n)=>components.get(r).nets[p]=n;
const baseSymbol=ref=>val(kid(components.get(ref).ast,'lib_id')[1]);
function custom(name,pins,w=12.7,h=15.24){
 const id='P6Guard:'+name;
 const sym=parse('(symbol "'+id+'" (pin_names (offset 1.27)) (in_bom yes) (on_board yes) '+
 ['Reference','Value','Footprint','Datasheet'].map((p,i)=>'(property "'+p+'" '+JSON.stringify(['U',name,'',''][i])+' (at 0 0 0) (effects (font (size 1 1))))').join(' ')+
 '(symbol "'+name+'_0_1" (rectangle (start '+(-w)+' '+h+') (end '+w+' '+(-h)+') (stroke (width 0.254) (type default)) (fill (type background)))) '+
 '(symbol "'+name+'_1_1" '+pins.map(([n,name,type,x,y,a])=>'(pin '+type+' line (at '+x+' '+y+' '+a+') (length 5.08) (name '+JSON.stringify(name)+' (effects (font (size 1 1)))) (number "'+n+'" (effects (font (size 1 1)))))').join(' ')+'))');
 libs.set(id,sym);return id;
}
const windowId=custom('TPS3700DDC',[[1,'OUTA','open_collector',17.78,7.62,180],[2,'GND','power_in',0,-20.32,90],[3,'INA+','input',-17.78,7.62,0],[4,'INB-','input',-17.78,-7.62,0],[5,'VDD','power_in',0,20.32,270],[6,'OUTB','open_collector',17.78,-7.62,180]]);
const diodeId=custom('STPS30M60SG',[[1,'A','passive',-17.78,5.08,0],[3,'A','passive',-17.78,-5.08,0],[2,'K','passive',17.78,0,180]],12.7,10.16);
const diode=(ref,k,a)=>add(ref,diodeId,'STPS30M60SG-TR','Package_TO_SOT_SMD:TO-263-2',{'1':a,'3':a,'2':k});
// Reverse-safe bias regulator. Its weak PWRGD pin drives a buffer, not the brake node.
const ldoPins=[[13,'IN','power_in',-22.86,22.86,0],[14,'IN','power_in',-22.86,17.78,0],[11,'~{SHDN}','input',-22.86,7.62,0],[10,'CT','passive',-22.86,-7.62,0],[5,'ADJ','input',22.86,-7.62,180],[7,'PWRGD','open_collector',22.86,7.62,180],[3,'OUT','power_out',22.86,22.86,180],[4,'OUT','power_out',22.86,17.78,180]];
for(const [i,n] of [1,6,8,9,16,17].entries())ldoPins.push([n,'GND','power_in',-12.7+i*5.08,-35.56,90]);
for(const [i,n] of [2,12,15].entries())ldoPins.push([n,'NC','no_connect',-22.86,-17.78-i*5.08,0]);
ldoPins.find(p=>p[0]===4)[2]='passive'; // Same internal output as pin 3, not a second source.
const ldoId=custom('LT3013EFE',ldoPins,17.78,30.48);
const ldoUuid=kid(components.get('U2').ast,'uuid')[1];
add('U2',ldoId,'LT3013EFE#PBF','Package_SO:TSSOP-16-1EP_4.4x5mm_P0.65mm',{'1':'PGND','2':null,'3':'BIAS10','4':'BIAS10','5':'BIAS_FB','6':'PGND','7':'BIAS_PG','8':'PGND','9':'PGND','10':'PG_DELAY','11':'BIAS_EN','12':null,'13':'MOTOR_BUS','14':'MOTOR_BUS','15':null,'16':'PGND','17':'PGND'});
kid(components.get('U2').ast,'uuid')[1]=ldoUuid;
set('R10','Value','70.6k 0.1% 25ppm');
add('U8','74xGxx:74LVC1G07','SN74LVC1G07DBVR','Package_TO_SOT_SMD:SOT-23-5',{'1':null,'2':'BIAS_PG','3':'PGND','4':'BRAKE_REQ','5':'VREF2V5'});
passive('R43','Device:R','68k 1%',R,'VREF2V5','BIAS_PG');
set('R14','Value','6.8k 1%');
passive('C41','Device:C','100nF 16V X7R',C,'VREF2V5','PGND');
const c11Uuid=kid(components.get('C11').ast,'uuid')[1];
passive('C11','Device:C_Polarized','EEUFR1E470 47uF 25V','Capacitor_THT:CP_Radial_D5.0mm_P2.00mm','BIAS10','PGND');kid(components.get('C11').ast,'uuid')[1]=c11Uuid;field('C11','MPN','EEUFR1E470');
const fetId=baseSymbol('Q3');
for(const ref of ['Q1','Q2']){
 const old=components.get(ref),nets=old.nets,uuid=kid(old.ast,'uuid');
 add(ref,fetId,'PSMN4R8-100YSE','Package_TO_SOT_SMD:LFPAK56',nets);kid(components.get(ref).ast,'uuid')[1]=uuid[1];
}
set('Q3','Footprint','Package_TO_SOT_SMD:LFPAK56');
for(const r of ['Q1','Q2','Q3']){field(r,'MPN','PSMN4R8-100YSE');field(r,'FootprintStatus','SOT1023 vs stock SOT669 land-pattern must be qualified before PCB release');}
set('C30','Value','10nF C0G 50V');
set('R23','Value','12k 1%');set('R20','Value','101k 0.1% 25ppm');
set('C12','Value','100nF C0G 50V');set('C12','Footprint','Capacitor_SMD:C_0805_2012Metric');
passive('R27','Device:R','8.2k 1%',R,'BRAKE_REQ','PGND');
add('U7',windowId,'TPS3700DDCR','Package_TO_SOT_SMD:SOT-23-6',{'1':'BRAKE_REQ','2':'PGND','3':'REF_WIN_UV','4':'REF_WIN_OV','5':'BIAS10','6':'BRAKE_REQ'});
passive('R40','Device:R','54.9k 0.1% 25ppm',R,'VREF2V5','REF_WIN_UV');
passive('R41','Device:R','825R 0.1% 25ppm',R,'REF_WIN_UV','REF_WIN_OV');
passive('R42','Device:R','10k 0.1% 25ppm',R,'REF_WIN_OV','PGND');
passive('C40','Device:C','100nF 25V X7R',C,'BIAS10','PGND');
// Select input/output transient devices; physical overshoot remains a PCB/bench acceptance.
const d4uuid=kid(components.get('D4').ast,'uuid')[1];
passive('D4','Device:D_TVS','SMCJ26A-E3/57T','Diode_SMD:D_SMC','INPUT_X','PGND');kid(components.get('D4').ast,'uuid')[1]=d4uuid;
for(const [r,k,a] of [['D5','MOTOR_BUS','PGND'],['D1','MOTOR_BUS','BRK_SW']]){const id=kid(components.get(r).ast,'uuid')[1];diode(r,k,a);kid(components.get(r).ast,'uuid')[1]=id;}
set('R30','Value','4mR 1% 3W');field('R30','MPN','WSLP2512R0040FEA');
const terminal='TerminalBlock_Phoenix:TerminalBlock_Phoenix_MKDS-3-2-5.08_1x02_P5.08mm_Horizontal';
for(const r of ['J1','J2','J3']){set(r,'Footprint',terminal);set(r,'Value','MKDS 3/2-5.08 / 1711725');field(r,'MPN','1711725');}
set('J4','Footprint','Connector_PinHeader_2.54mm:PinHeader_1x02_P2.54mm_Vertical');set('J4','Value','RUN dry-contact / 2.54mm');
set('J5','Footprint','Connector_PinHeader_2.54mm:PinHeader_1x03_P2.54mm_Vertical');set('J5','Value','DIAGNOSTIC ONLY / 3.3V');
passive('F0','Device:Fuse','3403.0286.23 16A T','P6_Footprints:Fuse_Schurter_UMT-H','PSU_RAW','PSU_POS_FUSED');net('J1','1','PSU_RAW');
// Each branch has a forward current limit/latch and a separate reverse diode.
// Reverse diode spans the source fuse too, preserving a regen path if that fuse opens.
const branches=[];
for(let i=1;i<=6;i++){
 const b=100*i,n=s=>'B'+i+'_'+s,parts=[],push=(r)=>{parts.push(r);return r;};
 const pa=(j,v,x,y,fp=R)=>{const ref='R'+(b+j);passive(ref,'Device:R',v,fp,x,y);push(ref);return ref;};
 const pc=(j,v,x,fp=C)=>{const ref='C'+(b+j);passive(ref,'Device:C',v,fp,x,'PGND');push(ref);return ref;};
 passive(push('F'+i),'Device:Fuse','3403.0284.23 10A T','P6_Footprints:Fuse_Schurter_UMT-H','MOTOR_BUS',n('IN'));
 pa(0,'4mR 1% 3W',n('IN'),n('SENSE'),'Resistor_SMD:R_2512_6332Metric');field('R'+b,'MPN','WSLP2512R0040FEA');
 add(push('U'+b),baseSymbol('U6'),'LM5069MM-1/NOPB','Package_SO:MSOP-10_3x3mm_P0.5mm',{'1':n('SENSE'),'2':n('IN'),'3':n('UV'),'4':n('OV'),'5':'PGND','6':n('TIMER'),'7':n('PWR'),'8':n('PGD'),'9':n('OUT'),'10':n('GATE')});
 add(push('Q'+b),fetId,'PSMN4R8-100YSE','Package_TO_SOT_SMD:LFPAK56',{'1':n('OUT'),'2':n('OUT'),'3':n('OUT'),'4':n('GATE'),'5':n('SENSE')});
 pa(1,'33k 1%',n('PWR'),'PGND');pc(0,'10nF C0G 50V',n('TIMER'));
 pc(1,'100nF C0G 100V',n('SLEW'),'Capacitor_SMD:C_1210_3225Metric');
 passive(push('D'+(b+1)),'Device:D','1N4148W-7-F','Diode_SMD:D_SOD-123',n('SLEW'),n('GATE'));
 pa(2,'1k 1%',n('GATE'),n('BASE'));
 add(push('Q'+(b+1)),baseSymbol('Q4'),'MMBT5401LT1G','Package_TO_SOT_SMD:SOT-23',{'1':n('BASE'),'2':n('SLEW'),'3':'PGND'});
 pa(3,'100k 0.1% 25ppm',n('IN'),n('UV'));pa(4,'43.2k 0.1% 25ppm',n('UV'),'PGND');
 pa(5,'100k 0.1% 25ppm',n('IN'),n('OV'));pa(6,'9.53k 0.1% 25ppm',n('OV'),'PGND');
 pa(7,'10k 1%','DIAG_3V3',n('PGD'));pc(2,'100nF 63V X7R',n('IN'),'Capacitor_SMD:C_0805_2012Metric');
 diode(push('D'+(b+2)),n('OUT'),'PGND');diode(push('D'+(b+3)),'MOTOR_BUS',n('OUT'));
 add(push('J'+b),'Connector_Generic:Conn_01x02','MKDS 3/2-5.08 / 1711725',terminal,{'1':n('OUT'),'2':'PGND'});
 // Pulling UV LOW resets that branch; released operation is from its own input.
 add(push('SW'+i),'Switch:SW_Push','BRANCH RESET','Button_Switch_SMD:SW_SPST_TL3342',{'1':n('UV'),'2':'PGND'});
 branches.push({i,b,parts});
}
const overview=new Sheet('power_guard.kicad_sch','01 / Distribution overview and boundaries','A3');
const sourcePower=new Sheet('source_power.kicad_sch','02 / Source isolation, common bus and brake switch','A3');
const bias=new Sheet('brake_bias.kicad_sch','03 / Brake supply, reference and delayed power-good','A3');
const brake=new Sheet('brake_control.kicad_sch','04 / Brake hysteresis and independent reference window','A3');
const input=new Sheet('input_control.kicad_sch','05 / Common input slew and latch-off protection','A3');
// Keep existing blocks on their established functional sheets, with larger spacing.
const arrange=(sh,refs,y0=53,cols=5)=>refs.forEach((r,i)=>sh.place(r,40.64+(i%cols)*76.2,y0+Math.floor(i/cols)*48.26,0));
arrange(sourcePower,['J1','F0','U1','Q1','J2','C1','C2','C3','Q2','J3','R1','R2','D1'],57.15,5);
sourcePower.text('PSU_RAW -> F0 -> ideal diode Q1 -> R30/Q3 -> MOTOR_BUS -> six protected outputs.\nQ1 is 100V; U1 differential limit still constrains reverse-source + surge combination.\nJ2 is a test/common-bus access point, NOT an unprotected joint output.\nJ3 connects the external brake resistor; energy/rating requires the defined load envelope.',20,209,1.1);
bias.place('U2',76.2,106.68);
bias.rail(['U2.1','U2.6','U2.8','U2.9','U2.16','U2.17'],'PGND',147.32);
['R10','R11','R12','R13','C10','C11','C12','U3','R14','C13','R15','R16','U8','R43','C41'].forEach((r,i)=>bias.place(r,180.34+i%4*55.88,71.12+Math.floor(i/4)*48.26));
bias.text('LT3013 tolerates reverse OUT-to-IN voltage. PG buffered by U8.\n68k PG pull-up limits sink current below 50uA. C12 delay nominal 53ms.\nBrake must be ready before motion; cold-start regeneration is unqualified.',20,253,1.1);
arrange(brake,['U4','U5','R20','R21','R22','R23','R24','R25','R26','R27','C20','C21','C22','U7','C40','R40','R41','R42'],60.96,5);
brake.text('TPS3700 uses its own 400mV reference: both outputs clamp BRAKE_REQ.\nPG delay is nominal 53ms; complete ramp timing still requires validation.\nR20=101k adds low-reference margin. R23/R27 limit BRAKE_REQ voltage.',20,252,1.05);
arrange(input,['U6','Q3','R30','R31','C30','D3','C31','R36','Q4','C32','D2','R32','J4','R33','R34','R35','C33','D4','D5','J5','R37'],60.96,5);
input.text('C30=10nF; R30=4mR; reduced fault exposure. Normal charging uses the slew path.\n95C mounting-base limit is a design constraint, NOT a measured result.',175,256,1.05);
for(const {i,b,parts} of branches){
 const sh=new Sheet('branch_'+i+'.kicad_sch',String(5+i).padStart(2,'0')+' / Joint '+i+' source-side protection','A3');
 arrange(sh,parts,60.96,5);
 const flag='#BRANCH_PWR'+i;add(flag,'power:PWR_FLAG','PWR_FLAG','',{'1':'B'+i+'_IN'});sh.place(flag,38.1,260.35);kid(components.get(flag).ast,'in_bom')[1]='no';kid(components.get(flag).ast,'on_board')[1]='no';
 sh.text('4mR + LM5069-1: nominal 13.75A forward limit; no automatic fault retry.\nRESET pulls UV low. 10A/100ms peak is below the minimum current-limit threshold.\nD'+(b+3)+' returns regeneration to MOTOR_BUS across the source fuse/FET.\n1.5mm2 pair <=1.5m to this joint; 6A RMS operating budget. Fuses are backup protection.\nCurrent-limit/timer/SOA, source interaction and negative-clamp transient must pass validation.',175,249,1.0);
}
const map=overview;
for(let i=1;i<pages.length;i++){
 const p=pages[i],x=20+(i-1)%3*132,y=40+Math.floor((i-1)/3)*39;
 overview.draw.push(`(sheet (at ${x} ${y}) (size 116 20) (stroke (width 0.254) (type default)) (fill (color 0 0 0 0)) (uuid "${p.instanceId}") (property "Sheetname" ${JSON.stringify(p.title)} (at ${x} ${y-1} 0) (effects (font (size 1.05 1.05)) (justify left bottom))) (property "Sheetfile" "${p.file}" (at ${x} ${y+21} 0) (effects (font (size 1 1)) (justify left top))) (instances (project "power_guard" (path "/${rootId}" (page "${i+1}")))))`);
}
map.text('DESIGN CANDIDATE: external PCB not created. Branches are populated as needed.\nNormal reverse current has a path to the common brake while cables/fuses remain continuous.\nAn opened joint-board fuse/cable can isolate a generating motor: local energy protection unresolved.\nNo claim of safety-rated stop, single-fault tolerance, USB compliance or manufacturing readiness.',20,219,1.15);
for(const [i,n] of ['PSU_RAW','PSU_POS_FUSED','INPUT_X','MOTOR_BUS','PGND','VREF2V5'].entries()){
 const ref='#P6FLG'+i;add(ref,'power:PWR_FLAG','PWR_FLAG','',{'1':n});map.place(ref,38.1+i*68.58,205.74);kid(components.get(ref).ast,'in_bom')[1]='no';kid(components.get(ref).ast,'on_board')[1]='no';
}
for(const p of pages)for(const c of p.parts)for(const pin of c.pins){
 const node=c.ref+'.'+pin.num;if(p.handled.has(node)||pin.net==null||pin.net===node||pin.angle%180===0)continue;
 const rad=pin.angle*Math.PI/180,elbow=[pin.pos[0],rnd(pin.pos[1]+5.08*Math.sin(rad))],end=[elbow[0]+7.62,elbow[1]];
 p.wire(pin.pos,elbow);p.wire(elbow,end);p.label(pin.net,end);p.handled.add(node);
}
for(const [r,c] of components)if(!c.sheet)throw Error('Not placed '+r);
fs.mkdirSync(out,{recursive:true});
for(const n of ['power_guard.kicad_pro','PowerGuard.kicad_sym','InputGuard.kicad_sym','sym-lib-table'])fs.copyFileSync(path.join(source,n),path.join(out,n));
let sym=['kicad_symbol_lib',['version','20241209'],['generator',q('kicad_symbol_editor')]];
for(const [id,l] of libs)if(id.startsWith('P6Guard:')){const a=clone(l);a[1]=q(id.split(':')[1]);sym.push(a);}
fs.writeFileSync(path.join(out,'P6Guard.kicad_sym'),serial(sym)+'\n');
let table=parse(fs.readFileSync(path.join(out,'sym-lib-table'),'utf8'));table.push(['lib',['name',q('P6Guard')],['type',q('KiCad')],['uri',q('${KIPRJMOD}/P6Guard.kicad_sym')],['options',q('')],['descr',q('P6 full physical pin maps')]]);fs.writeFileSync(path.join(out,'sym-lib-table'),serial(table)+'\n');
fs.mkdirSync(path.join(out,'P6_Footprints.pretty'));
fs.copyFileSync('hardware/controller/verification/e14/candidate/MotorDriver_Footprints.pretty/Fuse_Schurter_UMT-H.kicad_mod',path.join(out,'P6_Footprints.pretty/Fuse_Schurter_UMT-H.kicad_mod'));
fs.writeFileSync(path.join(out,'fp-lib-table'),'(fp_lib_table (version 7) (lib (name "P6_Footprints") (type "KiCad") (uri "${KIPRJMOD}/P6_Footprints.pretty") (options "") (descr "P6 local footprints")))\n');
for(const p of pages)fs.writeFileSync(path.join(out,p.file),p.finish());
fs.writeFileSync(path.join(out,'p6-build-manifest.json'),JSON.stringify({revision:'P6-DRAFT',parts:[...components.keys()].filter(r=>!r.startsWith('#')).length,sheets:pages.length,source,manufacturingReady:false},null,2)+'\n');
console.log(JSON.stringify({out,sheets:pages.length,parts:[...components.keys()].filter(r=>!r.startsWith('#')).length}));
