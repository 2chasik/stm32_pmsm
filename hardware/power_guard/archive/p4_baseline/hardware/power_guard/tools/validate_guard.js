// Read-only P2 connectivity checks. NOT native KiCad ERC or protection qualification.
const path=require('path'),fs=require('fs');
const {analyze,parse,children}=require('../../controller/tools/schematic_static');
const {calculate,selfTest}=require('./calculate_guard');
const expected={
 U1:['LM74700QDBVRQ1',{1:'ISO_VCAP',2:'PGND',3:'PSU_POS_FUSED',4:'MOTOR_BUS',5:'ISO_GATE',6:'PSU_POS_FUSED'}],
 Q1:['CSD18540Q5B',{1:'PSU_POS_FUSED',2:'PSU_POS_FUSED',3:'PSU_POS_FUSED',4:'ISO_GATE',5:'MOTOR_BUS'}],
 Q2:['CSD18540Q5B',{1:'PGND',2:'PGND',3:'PGND',4:'BRAKE_GATE',5:'BRK_SW'}],
 J1:['PSU_INPUT_TBD',{1:'PSU_POS_FUSED',2:'PGND'}],J2:['BUS_OUTPUT_TBD',{1:'MOTOR_BUS',2:'PGND'}],J3:['EXTERNAL_BRAKE_R_TBD',{1:'MOTOR_BUS',2:'BRK_SW'}],
 D1:['FLYWHEEL_TBD',{1:'MOTOR_BUS',2:'BRK_SW'}],
 C1:['220nF 25V X7R',{1:'ISO_VCAP',2:'PSU_POS_FUSED'}],C2:['100nF 63V X7R',{1:'PSU_POS_FUSED',2:'PGND'}],C3:['100nF 63V X7R',{1:'MOTOR_BUS',2:'PGND'}],
 R1:['10R 1%',{1:'BRAKE_DRIVE',2:'BRAKE_GATE'}],R2:['100k 1%',{1:'BRAKE_GATE',2:'PGND'}],
 U2:['TPS7A1601DGNR',{1:'BIAS10',2:'BIAS_FB',3:'READY_REF',4:'PGND',5:'BIAS_EN',7:'PG_DELAY',8:'MOTOR_BUS',9:'PGND'}],
 U3:['LM4040A25IDBZR',{1:'VREF2V5',2:'PGND',3:'PGND'}],
 R10:['73.2k 0.1% 25ppm',{1:'BIAS10',2:'BIAS_FB'}],R11:['10k 0.1% 25ppm',{1:'BIAS_FB',2:'PGND'}],R12:['100k 1%',{1:'MOTOR_BUS',2:'BIAS_EN'}],R13:['100k 1%',{1:'BIAS_EN',2:'PGND'}],
 R14:['10k 1%',{1:'BIAS10',2:'VREF2V5'}],R15:['10k 0.1% 25ppm',{1:'VREF2V5',2:'READY_REF'}],R16:['10k 0.1% 25ppm',{1:'READY_REF',2:'PGND'}],
 C10:['10uF 63V X7R',{1:'MOTOR_BUS',2:'PGND'}],C11:['10uF 25V X7R',{1:'BIAS10',2:'PGND'}],C12:['100pF C0G 50V',{1:'PG_DELAY',2:'PGND'}],C13:['1nF C0G 50V',{1:'VREF2V5',2:'PGND'}],
 U4:['LM393BDR',{1:'BRAKE_REQ',2:'VREF2V5',3:'BRAKE_SUM',4:'PGND',5:'QUAL_LOW',6:'READY_REF',7:'INHIBIT',8:'BIAS10'}],
 U5:['UCC27517DBVR',{1:'BIAS10',2:'PGND',3:'BRAKE_REQ',4:'INHIBIT',5:'BRAKE_DRIVE'}],
 R20:['100k 0.1% 25ppm',{1:'MOTOR_BUS',2:'BRAKE_SUM'}],R21:['10.3k 0.1% 25ppm',{1:'BRAKE_SUM',2:'PGND'}],R22:['1M 0.1% 25ppm',{1:'BRAKE_DRIVE',2:'BRAKE_SUM'}],
 R23:['4.7k 1%',{1:'BIAS10',2:'BRAKE_REQ'}],R24:['10k 1%',{1:'BIAS10',2:'INHIBIT'}],R25:['75k 0.1% 25ppm',{1:'BIAS10',2:'QUAL_LOW'}],R26:['10k 0.1% 25ppm',{1:'QUAL_LOW',2:'PGND'}],
 C20:['100pF C0G 50V',{1:'BRAKE_SUM',2:'PGND'}],C21:['100nF 25V X7R',{1:'BIAS10',2:'PGND'}],C22:['1uF 25V X7R',{1:'BIAS10',2:'PGND'}]
};
const gates=[
 'Native KiCad load/ERC, symbol/footprint land-pattern review not performed',
 'Startup 3.7..5V comparator region, PG/reference ramp, cold-start and brownout unqualified',
 'Feedback voltage budgets / comparator delay / switching waveforms unqualified',
 'External brake resistor ohms/joules/watts/thermal cutoff and D1 unselected',
 'J1/J2/J3 rating, inrush, forward disconnect and fuse coordination not implemented/selected',
 'FET thermal/SOA, source reversed-polarity/cable/TVS transients unqualified',
 'MLCC effective capacitance/MPNs and high-current PCB/return routing not verified',
 'Open branch/fuse isolated joint regeneration and gravity hazard unresolved',
 '12V mode, physical tests and fabrication release not authorized/qualified'
];
function inspect(model){let assertions=0;const errors=[];const check=(ok,msg)=>{assertions++;if(!ok)errors.push(msg);};
 check(model.errors.length===0,'Parser: '+model.errors.join('; '));check(model.sheets.length===3,'Expected3 sheets');check(model.components.size===37,'Expected37 components');
 for(const [ref,[val,nets]]of Object.entries(expected)){const c=model.components.get(ref);check(!!c,'Missing '+ref);if(!c)continue;check(c.value===val,'Value '+ref);for(const [num,net]of Object.entries(nets))check(c.pins.find(p=>p.number===num)?.net===net,`${ref}.${num} must be ${net}`);
  check(c.pins.length===Object.keys(nets).length+(ref==='U2'?1:0),'Unexpected pin count '+ref);
  check(['J1','J2','J3','D1'].includes(ref)?c.footprint==='':!!c.footprint,'Candidate/TBD footprint contract '+ref);
 }
 check(model.components.get('U2')?.pins.find(p=>p.number==='6')?.type==='no_connect','U2.6 NC');
 for(const ref of model.components.keys())check(!!expected[ref],'Unexpected component '+ref);
 return {assertions,errors};
}
function run(dir=path.resolve(__dirname,'..'),tests=false){const model=analyze(dir,'power_guard.kicad_sch'),result=inspect(model),calculation=calculate();
 // Values above are pinned to calculator defaults: changing either requires review/evidence regeneration.
 const p=calculation.assumptions.parameters;
 if(p.schmittTopOhm!==100000||p.schmittBottomOhm!==10300||p.schmittFeedbackOhm!==1000000||p.biasTopOhm!==73200||p.biasBottomOhm!==10000||p.referenceFeedOhm!==10000||p.readyTopOhm!==10000||p.readyBottomOhm!==10000||p.qualifierTopOhm!==75000||p.qualifierBottomOhm!==10000)result.errors.push('Calculator/circuit values diverged');
 const mutations=[];
 if(tests){const mutate=(name,fn)=>{const copy={...model,components:new Map([...model.components].map(([r,c])=>[r,{...c,pins:c.pins.map(p=>({...p}))}]))};fn(copy);if(!inspect(copy).errors.length)throw Error('Undetected mutation '+name);mutations.push(name);};
 const pin=(m,r,n,net)=>m.components.get(r).pins.find(p=>p.number===n).net=net;
 mutate('charge pump wrongly to ground',m=>pin(m,'C1','2','PGND'));
 mutate('isolation FET source/drain reversed',m=>pin(m,'Q1','5','PSU_POS_FUSED'));
 mutate('PG pulled to 10V',m=>pin(m,'U2','3','BIAS10'));
 mutate('wrong UCC27517 pin map',m=>pin(m,'U5','1','INHIBIT'));
 mutate('positive feedback attached to comparator not driver',m=>pin(m,'R22','1','BRAKE_REQ'));
 mutate('comparator A polarity swapped',m=>pin(m,'U4','2','BRAKE_SUM'));
 mutate('reference grade silently downgraded',m=>m.components.get('U3').value='LM4040D25IDBZR');
 mutate('gate pulldown missing',m=>m.components.delete('R2'));
 mutate('startup lower divider missing',m=>m.components.delete('R16'));
 mutate('feedback resistor decade error',m=>m.components.get('R22').value='100k 0.1% 25ppm');
 }
 const lib=parse(fs.readFileSync(path.join(dir,'PowerGuard.kicad_sym'),'utf8'));if(children(lib,'symbol').length!==6)result.errors.push('Expected6 custom library symbols');
 return {status:result.errors.length||!calculation.allStaticChecksPassed?'FAIL':'PASS_STATIC_DRAFT_ONLY_NOT_PROTECTION_READY',revision:'P2-DRAFT',...result,sheets:model.sheets.length,components:model.components.size,namedNets:model.nets.size,mutations,calculationTests:tests?selfTest():null,calculation,openGates:gates};
}
module.exports={run,inspect};
if(require.main===module){const args=process.argv.slice(2);if(args.some(a=>!['--self-test','--strict'].includes(a)))throw Error('Usage: node validate_guard.js [--self-test] [--strict]');const r=run(undefined,args.includes('--self-test'));console.log(JSON.stringify(r,null,2));if(r.status==='FAIL'||args.includes('--strict'))process.exitCode=1;}
