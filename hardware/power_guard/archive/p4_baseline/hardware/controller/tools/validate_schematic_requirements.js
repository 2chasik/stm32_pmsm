// Independent pin-graph regression for E9. Read-only; does NOT run KiCad/ERC.
const fs = require('fs');
const path = require('path');
const {analyze,parse,children,child,value,pinPosition} = require('./schematic_static');
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const result = analyze(dir), errors = [...result.errors]; let checks = 0;
function check(ok, message) { checks++; if(!ok) errors.push(message); }
const pin = node => {const i=node.lastIndexOf('.');return result.components.get(node.slice(0,i))?.pins.find(p=>p.number===node.slice(i+1));};
function same(...nodes) { check(nodes.every(n=>pin(n)) && new Set(nodes.map(n=>pin(n)?.net)).size===1,'Expected same net: '+nodes.join(', ')); }
function net(name,...nodes) { check(nodes.every(n=>pin(n)?.net===name),name+': missing/wrong '+nodes.filter(n=>pin(n)?.net!==name).join(', ')); }
function exact(name,nodes) {const actual=[...(result.nets.get(name)?.nodes||[])].filter(n=>!n.startsWith('#'));check(JSON.stringify(actual.sort())===JSON.stringify(nodes.sort()),'Unexpected connections on '+name+': '+actual.join(', '));}
function val(ref,s) {check(result.components.get(ref)?.value===s,ref+' value must be '+s);}
// Regression inputs for rotation convention used by the graph builder.
for(const [angle,expected] of [[0,[10,16.19]],[90,[6.19,20]],[180,[10,23.81]],[270,[13.81,20]]]) check(JSON.stringify(pinPosition(parse(`(symbol (at 10 20 ${angle}))`),parse('(pin passive line (at 0 3.81 270))')))===JSON.stringify(expected),'Rotation '+angle);
net('GND','J5.1','D_TVS1.2','U1.15','U1.31','U1.47','U1.63','U1.27','U2.49','U2.2','U2.27','U2.35','U2.43','U2.34','U4.5','U4.13','U3.2','D2.1','R8.2');
net('+3.3V','U1.1','U1.16','U1.32','U1.48','U1.64','U3.3','U3.5','U4.11','U4.12','R13.1','R14.1','R302.2','R505.1');
net('+3.3VA','U1.28','U1.29','U2.26','C19.1','R506.1');
net('VMOT_RAW','J5.2','F1.1');
net('VMOT','F1.2','D_TVS1.1','U2.6','U2.7','U2.47','C14.1','C15.1','C17.2','C20.1','C_IN1.1','C_IN2.1');
for(const ref of ['C_BUS1','C_BUS4','C_BUS5','C_BUS6']) {net('VMOT',ref+'.1');net('GND',ref+'.2');val(ref,'120uF 50V HYBRID (+PIN1)');}
for(const [ph,high,low,shunt,pinH,pinL,pinS,pinP,pinN,rgH,rgL,cur,adc,r,c] of [
 ['U','Q1','Q2','R207',8,10,9,11,12,'R201','R202',25,8,'R10','C23'],
 ['V','Q3','Q4','R208',17,15,16,14,13,'R203','R204',24,9,'R11','C24'],
 ['W','Q5','Q6','R209',18,20,19,21,22,'R205','R206',23,10,'R12','C25']]) {
 net('VMOT',high+'.2');net('PHASE_'+ph,high+'.3',low+'.2','U2.'+pinS,'J2.'+({U:1,V:2,W:3}[ph]));
 same(low+'.3',shunt+'.1','U2.'+pinP);net('GND',shunt+'.2','U2.'+pinN);
 same(high+'.1',rgH+'.2');same(low+'.1',rgL+'.2');same('U2.'+pinH,rgH+'.1');same('U2.'+pinL,rgL+'.1');
 same('U2.'+cur,r+'.1');net('CUR_'+ph,r+'.2',c+'.1','U1.'+adc);net('GND',c+'.2');val(r,'100R');val(c,'1nF');val(shunt,'CRE2512-FZ-R002E-3');
}
for(const [name,mc,drv] of [['TIM1_CH1',42,37],['TIM1_CH1N',21,38],['TIM1_CH2',43,39],['TIM1_CH2N',24,40],['TIM1_CH3',44,41],['TIM1_CH3N',25,42]]) net(name,'U1.'+mc,'U2.'+drv);
exact('DRV_EN',['U1.59','U2.33','R8.1']);check(pin('U1.22').net==='U1.22','PC4 must be NC for ROM boot');val('R8','10k 1%');val('R7','4.7k 1%');
net('DRV_CS','U1.18','U2.32','R7.1');net('DRV_nFAULT','U1.23','U2.28','R9.1');
val('R6','2.2k 1%');
for(const ref of ['C_BUS2','C_BUS3','C_BUS7','C_BUS8','C_BUS9','C_BUS10']) {net('VMOT',ref+'.1');net('GND',ref+'.2');val(ref,['C_BUS3','C_BUS7','C_BUS9'].includes(ref)?'4.7uF 50V X7R':'100nF 50V');}
net('SPI1_MISO','U1.20','U2.29','R307.1','R6.1');same('R307.2','U4.3');net('SPI1_SCK','U1.19','U2.31','U4.2');net('SPI1_MOSI','U1.58','U2.30','U4.4');
net('ENC_CS','U1.14','U4.1','R306.2');same('U4.7','R303.1');same('U4.6','R304.1');same('U4.14','R305.1');net('ENC_A','U1.12','R303.2');net('ENC_B','U1.13','R304.2');net('ENC_Z','U1.51','R305.2');
net('CANH','U3.7','J3.1','D301.1','R301.1');net('CANL','U3.6','J3.2','D301.2','R301.2');net('GND','J3.3','D301.3');
net('CAN_TX','U1.35','U3.1');net('CAN_RX','U1.34','U3.4');exact('CAN_STB',['U1.60','U3.8','R302.1']);check(value(result.components.get('R301').ast,'dnp')==='yes','R301 must default DNP');check(!result.components.has('J4'),'Duplicate CAN J4 must remain absent');
same('R13.2','D2.2');same('R14.2','D3.2');net('STATUS_LED','U1.38','D3.1');
net('VBUS_SENSE','U1.11','R401.2','R402.1','C401.1');val('R401','150k 1%');val('R402','10k 1%');val('C401','10nF');
net('CPH','U2.4','C16.1');net('CPL','U2.3','C16.2');net('VCP','U2.5','C17.1');net('DVDD','U2.36','C18.1');
net('CB','U2.44','C21.1');net('SW','U2.45','C21.2','L1.1','D1.1');net('GND','D1.2','C18.2','C20.2');net('+3.3V','L1.2','C5.1','C22.1','R3.1');net('FB','U2.1','R3.2','R4.1');val('R3','33.2k 1%');val('R4','10k 1%');
net('SWDIO','J1.2','U1.49');net('SWCLK','J1.3','U1.50');net('NRST','J1.4','U1.7','C13.1','SW1.2');net('BOOT0','U1.61','R2.1','SW2.1');net('GND','R2.2');net('+3.3V','SW2.2');
exact('USB_DM',['U1.45','U502.7']);exact('USB_DP',['U1.46','U502.8']);
exact('USB_DM_PORT',['J6.A7','J6.B7','U501.1','U501.6','U502.2']);exact('USB_DP_PORT',['J6.A6','J6.B6','U501.3','U501.4','U502.1']);
exact('USB_VBUS',['J6.A4','J6.A9','J6.B4','J6.B9','C501.1','U501.5','R503.1']);
exact('USB_CC1',['J6.A5','R501.1']);exact('USB_CC2',['J6.B5','R502.1']);val('R501','5.1k 1%');val('R502','5.1k 1%');
net('GND','R501.2','R502.2','J6.SH','J6.A1','J6.A12','J6.B1','J6.B12','U501.2','U502.5','U502.9','Q501.2');
exact('USB_NO_VBUS',['U1.2','Q501.3','R505.2','U502.6']);exact('USB_VBUS_GATE',['Q501.1','R503.2','R504.1']);
exact('TEMP_BOARD',['U1.26','R507.2','C503.1']);exact('NTC_DIV',['R506.2','TH501.1','R507.1']);net('GND','TH501.2','C503.2');val('TH501','NCP18XH103F03RB');
const real=[...result.components.values()].filter(c=>!c.ref.startsWith('#'));check(real.length===114,'Expected 114 E9 symbol instances');
// Pad-number sets catch wrong package mapping; existence alone is insufficient.
const stock=process.env.KICAD10_FOOTPRINT_DIR || 'D:/Program Files/KiCad/10.0/share/kicad/footprints';
for(const c of real) {
 const [lib,name]=c.footprint.split(':'); const file=lib==='MotorDriver_Footprints'?path.join(dir,lib+'.pretty',name+'.kicad_mod'):path.join(stock,lib+'.pretty',name+'.kicad_mod');
 check(fs.existsSync(file),'Footprint missing: '+c.ref+' '+file);if(!fs.existsSync(file))continue;
 const pads=new Set(children(parse(fs.readFileSync(file,'utf8')),'pad').map(p=>p[1]).filter(n=>n && !(n==='MP' && ['J1','J3'].includes(c.ref)))); const nums=new Set(c.pins.map(p=>p.number));
 check([...nums].every(n=>pads.has(n))&&[...pads].every(n=>nums.has(n)),'Symbol/pad set mismatch: '+c.ref);
}
// This check is intentionally not an ERC stamp or a thermal/current qualification.
console.log(`${errors.length?'FAIL':'PASS'}: ${checks} schematic requirement/static assertions; ${result.sheets.length} sheets; ${real.length} component instances.`);
if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}
else console.log('LIMITATION: KiCad ERC, rendering, PCB synchronization, firmware and hardware tests are separate release gates.');
