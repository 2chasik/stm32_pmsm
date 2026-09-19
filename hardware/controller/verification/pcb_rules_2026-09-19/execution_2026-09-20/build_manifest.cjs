// Documentation evidence only. No KiCad project, schematic, PCB or IOC writes.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const dir=__dirname,root=path.resolve(dir,'../../../../..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8').replace(/^\uFEFF/,'');
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex');
const write=(n,x)=>fs.writeFileSync(path.join(dir,n),JSON.stringify(x,null,2)+'\n');
const e16Native=JSON.parse(fs.readFileSync(path.join(dir,'e16-native.json'),'utf8').replace(/^\uFEFF/,''));
const e16=e16Native.nets;
const bom=JSON.parse(read('hardware/controller/verification/e16/bom.json')).components;
const p7=JSON.parse(fs.readFileSync(path.join(dir,'p7-native.json'),'utf8').replace(/^\uFEFF/,''));
const groups=[
 ['B01','입력 보호·bulk','J5 F1 D_TVS1 C_IN1 C_IN2 C_BUS1 C_BUS4 C_BUS5 C_BUS6','M0'],
 ['B02','U상 전력·gate·shunt','Q1 Q2 R201 R202 R207 C_BUS2 C_BUS3','B01 B06 B10'],
 ['B03','V상 전력·gate·shunt','Q3 Q4 R203 R204 R208 C_BUS7 C_BUS8','B01 B06 B10'],
 ['B04','W상 전력·gate·shunt','Q5 Q6 R205 R206 R209 C_BUS9 C_BUS10','B01 B06 B10'],
 ['B05','모터 직납','J2','M0 B02 B03 B04'],
 ['B06','DRV·charge pump','U2 C14 C15 C16 C17 C18 C19 R6 R7 R9','B02 B03 B04 B07 B13 B17'],
 ['B07','buck','C20 C21 L1 D1 R3 R4 C22 C802 R5','B01 B06'],
 ['B08','MCU·디지털/아날로그 전원','U1 C1 C2 C3 C4 C5 C10 FB1 C6 C7 C8 C9','B09 B10 B11 B16 B17'],
 ['B09','HSE','Y1 R1 C11 C12','B08'],
 ['B10','3상 ADC 필터','R10 C23 R802 R11 C24 R803 R12 C25 R804','B02 B03 B04 B06 B08'],
 ['B11','버스·온도 측정','R401 R402 C401 R709 R506 TH501 R507 C503','B01 B08 B13'],
 ['B12','엔코더','U4 R306 R307 R303 R304 R305 C303 C304','M0 B07 B13'],
 ['B13','주변부 격리·VREF 스위치','U701 C701 U702 R701 C702 R702 R703 R704 R705 R706 R707 R708 U703 C703 R710 R711','B07 B08 B11 B12 B17'],
 ['B14','CAN','U3 J3 D301 R301 C301 C302 R302','M0 B08'],
 ['B15','USB 포트·데이터','J6 U501 U502 R501 R502 C501 C502 R503 R504 Q501 R505','M0 B08 B16 B17'],
 ['B16','USB 보호·LDO·전원 mux','U801 U802 R801 C801 U601 C601 C602 R604 U602 R601 R602 C603','B07 B08 B15'],
 ['B17','전원감시·arm latch','U603 C604 R605 R606 C608 U604 R607 C605 R608 R609 C610 U607 C609 TP601 U605 R603 C606 TP602 U606 R8 C607 TP603','B06 B08 B13 B15 B16'],
 ['B18','버튼·LED·SWD','SW1 C13 SW2 R2 J1 R13 D2 R14 D3','M0 B08 B09 B17']
].map(([id,title,refs,interfaces])=>({id,title,refs:refs.split(' '),coDesignWith:interfaces.split(' '),placementStatus:'not executed',routingStatus:'not executed'}));
function coverage(parts,blocks){const a=blocks.flatMap(b=>b.refs);const refs=parts.map(x=>x.ref);const missing=refs.filter(x=>!a.includes(x));const extra=a.filter(x=>!refs.includes(x));const duplicate=a.filter((x,i)=>a.indexOf(x)!==i);if(missing.length||extra.length||duplicate.length)throw Error(JSON.stringify({missing,extra,duplicate}));return{parts:refs.length,owned:a.length,missing:0,extra:0,duplicate:0}}
const jointCoverage=coverage(bom,groups);
coverage(e16Native.parts,groups);
const p7groups=[...new Set(p7.parts.map(x=>x.sheet))].map((sheet,i)=>({id:`P${i+1}`,title:sheet,refs:p7.parts.filter(x=>x.sheet===sheet).map(x=>x.ref),placementStatus:'not executed',routingStatus:'not executed'}));
const p7Coverage=coverage(p7.parts,p7groups);
const endpoints=[];
function ep(board,id,net,...pins){const source=board==='E16'?e16:p7.nets;const n=source.find(x=>x.name===net);if(!n||pins.some(p=>!n.pins.includes(p)))throw Error('Invalid endpoint '+id+' '+net+' '+pins.join(','));endpoints.push({board,id,net,pins});}
ep('E16','input-before-fuse','VMOT_RAW','J5.2','F1.1');
ep('E16','input-after-fuse','VMOT','F1.2','D_TVS1.1','C_IN1.1','C_BUS1.1');
ep('E16','input-return','GND','J5.1','D_TVS1.2','C_BUS1.2');
ep('E16','vdrain-sense','VMOT','U2.7','Q1.2');
ep('E16','usb-input-discharge','USB_VBUS','R801.1','J6.A4','U801.1');
ep('E16','usb-input-discharge-return','GND','R801.2','J6.A1');
ep('E16','usb-limit-enable','USB_REV_SAFE','U801.6','U801.3','U802.1','U802.3','U802.5','C801.1');
const phases=[['U','Q1','Q2','R201','R202','R207','C_BUS3','C_BUS2',8,9,10,11,12,25,1],['V','Q3','Q4','R203','R204','R208','C_BUS7','C_BUS8',17,16,15,14,13,24,2],['W','Q5','Q6','R205','R206','R209','C_BUS9','C_BUS10',18,19,20,21,22,23,3]];
for(const [ph,qh,ql,rh,rl,sh,c1,c2,gh,hs,gl,sp,sn,so,jp]of phases){
 ep('E16',ph+'-local-supply','VMOT',c1+'.1',c2+'.1',qh+'.2');
 ep('E16',ph+'-phase','PHASE_'+ph,qh+'.3',ql+'.2','U2.'+hs,'J2.'+jp);
 ep('E16',ph+'-source-power-and-sense','SP'+({U:'A',V:'B',W:'C'}[ph]),ql+'.3',sh+'.1','U2.'+sp);
 ep('E16',ph+'-kelvin-low','GND',sh+'.2','U2.'+sn,c1+'.2',c2+'.2');
 ep('E16',ph+'-gate-high-driver','GH'+({U:'A',V:'B',W:'C'}[ph]),'U2.'+gh,rh+'.1');
 ep('E16',ph+'-gate-high-local','Net-('+qh+'-G)',rh+'.2',qh+'.1');
 ep('E16',ph+'-gate-low-driver','GL'+({U:'A',V:'B',W:'C'}[ph]),'U2.'+gl,rl+'.1');
 ep('E16',ph+'-gate-low-local','Net-('+ql+'-G)',rl+'.2',ql+'.1');
 ep('E16',ph+'-csa-output','SO'+({U:'A',V:'B',W:'C'}[ph]),'U2.'+so,'R'+({U:10,V:11,W:12}[ph])+'.1');
}
ep('E16','charge-cph','CPH','U2.4','C16.1');ep('E16','charge-cpl','CPL','U2.3','C16.2');
ep('E16','charge-vcp','VCP','U2.5','C17.1');ep('E16','charge-vm','VMOT','U2.6','U2.7','C17.2');
ep('E16','buck-switch','SW','U2.45','D1.1','L1.1','C21.2');
ep('E16','buck-boot','CB','U2.44','C21.1');
ep('E16','buck-return','GND','U2.43','D1.2','C20.2','C22.2');
ep('E16','buck-output','BUCK_3V3','L1.2','C22.1','C802.1','R3.1');
ep('E16','buck-feedback','FB','R3.2','R4.1','U2.1');
ep('E16','ldo-input','USB_LDO_IN','U802.6','C601.1','U601.1','U601.3');
ep('E16','ldo-output','USB_3V3','U601.5','C602.1','U602.6');
ep('E16','mux-dc','BUCK_3V3','U602.3','U602.5','C603.1');
ep('E16','mux-out','+3.3V','U602.2','U602.7','U1.16');
ep('E16','vref-switch','DRV_VREF','U703.6','U2.26','C19.1','R506.1');
ep('E16','arm-enable','DRV_EN','U606.4','R8.1','TP603.1','U2.33');
ep('E16','usb-plus-port','USB_DP_PORT','J6.A6','J6.B6','U501.3','U501.4','U502.1');
ep('E16','usb-minus-port','USB_DM_PORT','J6.A7','J6.B7','U501.1','U501.6','U502.2');
ep('E16','usb-plus-mcu','USB_DP','U502.8','U1.46');
ep('E16','usb-minus-mcu','USB_DM','U502.7','U1.45');
ep('E16','encoder-local-supply','BUCK_3V3','U4.11','U4.12','C303.1','C304.1');
ep('E16','bus-raw','VBUS_DIV_RAW','R401.2','R402.1','U701.11');
ep('E16','bus-adc','VBUS_SENSE','U701.9','C401.1','R709.1','U1.11');
ep('E16','hse-in','OSC_IN','U1.5','C11.1','Y1.1');
ep('E16','hse-drive','OSC_MCU_OUT','U1.6','R1.2');
ep('E16','hse-out','OSC_OUT','R1.1','C12.1','Y1.2');
ep('P7','p7-raw','PSU_RAW','J1.1','F0.1');
ep('P7','p7-isolation-source','PSU_POS_FUSED','F0.2','Q1.1','Q1.2','Q1.3');
ep('P7','p7-sense-plus','INPUT_X','Q1.5','R30.1','U6.2');
ep('P7','p7-sense-minus','HS_SENSE','R30.2','Q3.5','U6.1');
ep('P7','p7-brake-switch','BRK_SW','J3.2','Q2.5','D1.1','D1.3');
ep('P7','p7-brake-supply','MOTOR_BUS','J3.1','D1.2','Q3.1','Q3.2','Q3.3');
ep('P7','p7-brake-return','PGND','Q2.1','Q2.2','Q2.3','J1.2');
for(let i=1;i<=6;i++)ep('P7','p7-branch-'+i,`B${i}_OUT`,`F${i}.2`,`J${i}00.1`,`D${i}03.1`,`D${i}03.3`);
const batches=[
 {id:'A0',nets:['STATUS_LED'],layers:['F.Cu'],maxViasPerNet:0,maxPathMm:40},
 {id:'A1',nets:['CAN_TX','CAN_RX','CAN_STB'],layers:['F.Cu','B.Cu'],maxViasPerNet:2,maxPathMm:40},
 {id:'A2',nets:['SWDIO','SWCLK'],layers:['F.Cu','B.Cu'],maxViasPerNet:2,maxPathMm:35},
 {id:'A3',nets:['ENC_A','ENC_B','ENC_Z','ENC_CS'],layers:['F.Cu','B.Cu'],maxViasPerNet:2,maxPathMm:35},
 {id:'A4',nets:['TIM1_CH1','TIM1_CH1N','TIM1_CH2','TIM1_CH2N','TIM1_CH3','TIM1_CH3N'],layers:['F.Cu'],maxViasPerNet:0,maxPathMm:25}
].map(b=>({...b,widthMm:0.2,clearanceMm:0.2,viaDiameterDrillMm:[0.6,0.3],status:'conditional candidate; native round-trip not tested',prerequisites:['stable placements and boundary ports','critical routes and reference return accepted','exact net alias mapping checked after E16 sync','only allowlisted unprotected branches mutable'],endpoints:b.nets.map(name=>{const n=e16.find(x=>x.name===name);if(!n)throw Error('Unknown net '+name);return n})}));
const allow=batches.flatMap(b=>b.nets);if(new Set(allow).size!==allow.length)throw Error('duplicate autoroute allowlist');
const netPolicy=e16.map(n=>({...n,policy:n.name.startsWith('unconnected-')?'NC_DISALLOW':allow.includes(n.name)?'CONDITIONAL_'+batches.find(b=>b.nets.includes(n.name)).id:'MANUAL_PROTECTED'}));
const limits={input:'native pin/net source is logical truth; PCB alias and physical pad mapping requires a later native comparison',cadNotModified:true,routerNotRun:true,geometryTestsNotImplementedByThisManifest:true,designTargetsNotQualification:true};
write('execution-manifest.json',{date:'2026-09-20',scope:limits,sources:{e16Xml:sha('hardware/controller/verification/e16/native/netlist.xml'),e16Bom:sha('hardware/controller/verification/e16/bom.json'),p7Xml:sha('hardware/power_guard/verification/p7/native-final/netlist.xml')},jointCoverage,p7Coverage,jointBlocks:groups,p7Blocks:p7groups,endpointContracts:endpoints,autorouteBatches:batches,netPolicy,p7RoutingPolicy:'All 88 components and all P7 nets manual/protected; no P7 autoroute batch defined',checks:{endpointContracts:endpoints.length,conditionalNets:allow.length,manualNets:netPolicy.filter(x=>x.policy==='MANUAL_PROTECTED').length,ncNets:netPolicy.filter(x=>x.policy==='NC_DISALLOW').length}});
fs.writeFileSync(path.join(dir,'part-index.md'),'# 문서용 부품 소속표\n\n실제 배치/라우팅 결과가 아니다. 현행 작업 지침은 PCB_CONSTRAINTS 제14절과 ROUTING_PLAN 제6절이다.\n\n| 블록 | 이름 | 소유 부품 | 함께 검토할 블록 |\n|---|---|---|---|\n'+groups.map(b=>`| ${b.id} | ${b.title} | ${b.refs.join(', ')} | ${b.coDesignWith.join(', ')} |`).join('\n')+'\n\n## 외부 P7 — 참조번호는 관절 보드와 별개\n\n| 블록 | 시트 | 소유 부품 |\n|---|---|---|\n'+p7groups.map(b=>`| ${b.id} | ${b.title} | ${b.refs.join(', ')} |`).join('\n')+'\n');
console.log(JSON.stringify({jointCoverage,p7Coverage,endpointContracts:endpoints.length,conditionalNets:allow.length,manualNets:netPolicy.filter(x=>x.policy==='MANUAL_PROTECTED').length,ncNets:netPolicy.filter(x=>x.policy==='NC_DISALLOW').length}));
