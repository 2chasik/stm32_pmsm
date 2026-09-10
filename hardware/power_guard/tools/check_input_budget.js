'use strict';
// P4 read-only inventory and input-power ALLOCATIONS. No physical actions.
const assert = require('node:assert/strict'), path = require('node:path');
const { analyze } = require('../../controller/tools/schematic_static');

function capacitanceF(value) {
  const match = value.match(/^(\d+(?:\.\d+)?)\s*([pnuµ]?)F\b/i);
  if (!match) throw Error('Unrecognized capacitance: ' + value);
  const multipliers = { p: 1e-12, n: 1e-9, u: 1e-6, 'µ': 1e-6, '': 1 };
  const result = Number(match[1]) * multipliers[match[2].toLowerCase()];
  assert.ok(Number.isFinite(result) && result > 0, 'Capacitance must be finite and positive');
  return result;
}

function directCaps(model, rail, ground) {
  return [...model.components.values()].filter(c => c.ref.startsWith('C') && c.pins.length === 2
    && c.pins.some(p => p.net === rail) && c.pins.some(p => p.net === ground))
    .map(c => ({ ref: c.ref, value: c.value, capacitanceF: capacitanceF(c.value),
      kind: /HYBRID/.test(c.value) ? 'hybrid' : 'ceramic_unselected_mpn' }));
}
const sum = list => list.reduce((n, c) => n + c.capacitanceF, 0);
const expectedJointCaps = ['C14','C15','C20','C_IN1','C_IN2',
  ...Array.from({length:10}, (_,i)=>'C_BUS'+(i+1))];
const logicDevices = {
  U1: { value:'STM32G474RET3', pins:{
    1:'+3.3V',15:'GND',16:'+3.3V',27:'GND',28:'+3.3VA',29:'+3.3VA',
    31:'GND',32:'+3.3V',47:'GND',48:'+3.3V',63:'GND',64:'+3.3V' } },
  U3: { value:'TCAN3413DR', pins:{2:'GND',3:'+3.3V',5:'+3.3V',8:'CAN_STB'} },
  U4: { value:'AS5047P-ATSM', pins:{5:'GND',11:'+3.3V',12:'+3.3V',13:'GND'} },
  U502: { value:'TS3USB221ARSER', pins:{5:'GND',6:'USB_NO_VBUS',9:'GND',10:'+3.3V'} },
};
const logicResistorNets = {
  R13:['+3.3V','R13.2|D2.2'], R14:['+3.3V','R14.2|D3.2'],
  R6:['SPI1_MISO','+3.3V'], R7:['DRV_CS','+3.3V'], R9:['DRV_nFAULT','+3.3V'],
  R306:['+3.3V','ENC_CS'], R302:['CAN_STB','+3.3V'], R505:['+3.3V','USB_NO_VBUS'],
  R506:['+3.3VA','NTC_DIV'], R8:['DRV_EN','GND'], R2:['BOOT0','GND'],
  R3:['+3.3V','FB'], R4:['FB','GND'],
};
const hybridRefs = ['C_BUS1','C_BUS4','C_BUS5','C_BUS6'];
const hybridDatasheet = 'https://industrial.panasonic.com/cdbs/www-data/pdf/ABE0000/ast-ind-176392.pdf';

function expectPins(model, ref, expected) {
  const c=model.components.get(ref);
  assert.ok(c, 'Missing modeled component '+ref);
  for(const [number,net] of Object.entries(expected)) {
    const pin=c.pins.find(p=>p.number===number);
    assert.ok(pin, 'Missing modeled pin '+ref+'.'+number);
    assert.equal(pin.net,net,'Modeled pin net '+ref+'.'+number);
  }
}

function property(c, name) {
  const fields=c.ast.filter(x=>Array.isArray(x)&&x[0]==='property'&&x[1]===name);
  assert.equal(fields.length,1,'Exactly one '+name+' property required for '+c.ref);
  return fields[0][2];
}

function inspect(joint, guard) {
  assert.deepEqual(joint.errors, []); assert.deepEqual(guard.errors, []);
  const jointCaps = directCaps(joint, 'VMOT', 'GND');
  const guardCaps = directCaps(guard, 'MOTOR_BUS', 'PGND');
  assert.deepEqual(jointCaps.map(c=>c.ref).sort(), [...expectedJointCaps].sort(), 'Direct bus inventory changed');
  assert.deepEqual(guardCaps.map(c=>c.ref).sort(), ['C10','C3'], 'Shared downstream input caps changed');
  assert.equal(joint.components.get('U2').value, 'DRV8323RSRGZR');
  assert.equal(joint.components.get('R5').value, '100k 1%');
  assert.deepEqual(joint.components.get('R5').pins.map(p=>p.net).sort(), ['VMOT','nSHDN'].sort());
  assert.deepEqual(joint.components.get('R8').pins.map(p=>p.net).sort(), ['DRV_EN','GND'].sort());
  assert.equal(joint.components.get('R8').value, '10k 1%');
  for(const pin of ['6','7','47']) assert.equal(joint.components.get('U2').pins.find(p=>p.number===pin).net,'VMOT');
  assert.equal(joint.components.get('U2').pins.find(p=>p.number==='48').net,'nSHDN');
  expectPins(joint,'U2',{1:'FB',2:'GND',26:'+3.3VA',27:'GND',33:'DRV_EN',35:'GND',43:'GND',49:'GND'});
  for(const [ref,device] of Object.entries(logicDevices)) {
    assert.equal(joint.components.get(ref)?.value,device.value,'Logic load model value '+ref);
    expectPins(joint,ref,device.pins);
  }
  for(const [ref,value] of Object.entries({R13:'1k',R14:'1k',R6:'2.2k 1%',R7:'4.7k 1%',R9:'4.7k 1%',
    R306:'10k',R302:'10k',R505:'10k 1%',R506:'10k 1%',R2:'10k 1%',R3:'33.2k 1%',R4:'10k 1%'})) {
    assert.equal(joint.components.get(ref).value,value,'Logic load model value '+ref);
  }
  for(const [ref,nets] of Object.entries(logicResistorNets)) {
    assert.deepEqual(joint.components.get(ref).pins.map(p=>p.net).sort(),[...nets].sort(),
      'Logic load model nets '+ref);
  }
  for(const ref of hybridRefs) {
    const c=joint.components.get(ref);
    assert.equal(c.value,'120uF 50V HYBRID (+PIN1)','Hybrid value '+ref);
    assert.match(property(c,'Description'),/\bPanasonic\s+EEHZV1H121P\b/,'Hybrid MPN evidence '+ref);
    assert.equal(property(c,'Datasheet'),hybridDatasheet,'Hybrid datasheet evidence '+ref);
    expectPins(joint,ref,{1:'VMOT',2:'GND'});
  }
  return { jointCaps, guardCaps };
}

function calculateInventory(inventory) {
  const hybridOneF = sum(inventory.jointCaps.filter(c=>c.kind==='hybrid'));
  const ceramicOneF = sum(inventory.jointCaps.filter(c=>c.kind!=='hybrid'));
  const sharedF = sum(inventory.guardCaps), count = 6;
  const nominalF = count * (hybridOneF + ceramicOneF) + sharedF;
  const initialPlus20F = nominalF * 1.2;
  // Panasonic ZV initial +/-20% at20C/120Hz; endurance +/-30% of initial.
  // Multiplying these plus an MLCC temperature allocation is a SCREEN, not an
  // in-service all-temperature measured bound. MPNs/added capacitance still open.
  const initialAndCeramicTempAllocationF = count * hybridOneF * 1.2
    + (count * ceramicOneF + sharedF) * 1.2 * 1.15;
  const enduranceSensitivityF = count * hybridOneF * 1.2 * 1.3
    + (count * ceramicOneF + sharedF) * 1.2 * 1.15;
  const studyBudgetF = 0.005;
  assert.ok(studyBudgetF > enduranceSensitivityF, 'Candidate C budget exceeded');
  return { jointCount: count, directJointCount: inventory.jointCaps.length,
    hybridOneF, ceramicOneF, directOneF: hybridOneF+ceramicOneF, sharedF,
    nominalF, initialPlus20F, initialAndCeramicTempAllocationF,
    enduranceSensitivityF, studyBudgetF, remainingStudyBudgetF: studyBudgetF-enduranceSensitivityF,
    physicalCapacitanceVerified: false,
    note: '5mF is a calculation budget, NOT an added capacitor or confirmed total maximum. New downstream capacitors consume this budget. Upstream caps and regulated outputs are separate.',
  };
}

function inputPower({logicA=0.25, efficiencyAllocation=0.65, jointCount=6, vmV=28,
  awake=false, sharedW=0.3}={}) {
  for(const [name,n] of Object.entries({logicA,efficiencyAllocation,jointCount,vmV,sharedW})) {
    assert.ok(Number.isFinite(n)&&n>0, name+' must be finite and positive');
  }
  assert.ok(efficiencyAllocation<=1 && Number.isSafeInteger(jointCount));
  assert.equal(typeof awake,'boolean');
  const railV=0.782*(1+33200*1.01/(10000*.99));
  const convertedLogicW = jointCount * logicA * railV / efficiencyAllocation;
  // Sleep50uA is specified at24V/125C; using100uA at28V is an allocation.
  // Awake14mA max is specified at24V, using18mA at28V is an allocation.
  // 2mA/joint covers static raw-bus branches and buck extra current as a budget,
  // not a converter startup-peak bound. Shared0.3W is likewise unqualified.
  const directVmAperJoint = awake ? 0.018 : 0.0001;
  const rawBranchAperJoint = 0.002;
  const rawInputW=jointCount*vmV*(directVmAperJoint+rawBranchAperJoint);
  const totalW=convertedLogicW+rawInputW+sharedW;
  return { logicAperJoint:logicA, jointCount, railV, efficiencyAllocation, vmV, awake,
    sharedW, convertedLogicW, directVmAperJoint, rawBranchAperJoint, rawInputW, totalW,
    roundedStudyLoadW:awake?12:9,
    coveredByRoundedStudyLoad:totalW<=(awake?12:9),
    measured:false, guaranteedMaximum:false };
}

function logicBill() {
  const railV=inputPower().railV;
  const passiveGroups=[
    {refs:['R13','R14'],ohm:1000,note:'LED Vf=0 bound; no actual LED power claim'},
    {refs:['R6'],ohm:2200,note:'MISO held low'},
    {refs:['R7','R9'],ohm:4700,note:'CS and nFAULT held low'},
    {refs:['R306','R302','R505','R506','R8','R2'],ohm:10000,note:'Worst DC polarities; NTC tending to zero. Not all simultaneous during boot'},
  ].map(g=>({...g,currentA:g.refs.length*railV/(g.ohm*.99)}));
  const feedbackDividerA=railV/((33200+10000)*.99);
  const passiveA=passiveGroups.reduce((s,g)=>s+g.currentA,feedbackDividerA);
  const items=[
    {id:'MCU_base',currentA:.056,basis:'STM32 170MHz Boost/Flash cache ON,prefetch OFF, peripherals disabled,125C maximum'},
    {id:'MCU_all_digital_peripherals',currentA:369e-6*170,basis:'TYPICAL coefficient screening, not maximum; all digital enabled is wider than current IOC'},
    {id:'ADC1_ADC2_analog',currentA:2*(730e-6+140e-6),basis:'Per ADC VDDA+VREF at4Msps single-ended, maximum row; activity/configuration conditional'},
    {id:'AS5047P',currentA:.015,basis:'15mA maximum internal supply current, external output loads separate'},
    {id:'TCAN3413_VCC_VIO',currentA:.0603,basis:'60mA VCC at50ohm dominant +0.3mA VIO from60ohm test; conservative mixed-condition screen'},
    {id:'USB_switch',currentA:30e-6,basis:'TS3USB221A enabled maximum; USBLC6 is USB VBUS side, not3.3V'},
    {id:'DRV_VREF',currentA:.003,basis:'ALLOCATION at3.3V derived from3mA max specified atVREF5V; not guaranteed atour voltage'},
    {id:'resistors',currentA:passiveA,basis:'R−1% allocation, LED Vf0, short/hotNTC, DC signal states'},
  ];
  const totalA=items.reduce((s,i)=>s+i.currentA,0);
  return {items,passiveGroups,feedbackDividerA,totalA,allocationA:.25,
    unverifiedRemainderA:.25-totalA,
    isGuaranteedMaximum:false,
    exclusions:'HSE/I/O/output-load dynamics, typical-vs-maximum digital spread, exact temperature/configuration, internal pulls and startup peak remain in unverified remainder, not proven bounded.'};
}

function run(repo=path.resolve(__dirname,'../../..')) {
  const joint=analyze(path.join(repo,'hardware/controller'));
  const guard=analyze(path.join(repo,'hardware/power_guard'),'power_guard.kicad_sch');
  const inventory=inspect(joint,guard), capacitance=calculateInventory(inventory);
  const regulatedCaps=[...directCaps(joint,'+3.3V','GND'),...directCaps(joint,'+3.3VA','GND')];
  const upstreamCaps=directCaps(guard,'PSU_POS_FUSED','PGND');
  return {status:'PASS_INVENTORY_AND_ALLOCATIONS_ONLY_NOT_HARDWARE_READY',inventory,capacitance,
    regulatedOutput:{caps:regulatedCaps,oneBoardNominalF:sum(regulatedCaps),
      sixBoardEnergyAt3V431WithPlus20J:0.5*sum(regulatedCaps)*6*1.2*inputPower().railV**2,
      note:'Not parallel input capacitance. Buck soft-start peak/energy and other low rails need a dynamic model.'},
    upstreamCaps,
    logicBill:logicBill(),powerAllocations:[inputPower(),inputPower({awake:true})],
    efficiencySensitivity:[.60,.65,.75,.85].map(efficiencyAllocation=>inputPower({efficiencyAllocation})),
    startupContract:{drvMustRemainAsleepUntilInputQualified:true, implemented:false,
      note:'Current R8 pulldown and initial IOC LOW are compatible but not firmware implementation. DRV_EN LOW does NOT shut down the independent LMR16006X buck.'},
    openGates:['Exact MLCC MPNs/temperature/aging, added downstream caps and actual capacitance',
      'Actual MCU/analog/I/O activity, converter efficiency/startup peak and total standby measurement',
      'Input controller current/power/timer/FET SOA and reverse/ground/clamp coordination',
      'Input-ready/DRV wake/ARM contract implementation; native CAD/physical qualification'],
  };
}

function selfTest(repo=path.resolve(__dirname,'../../..')) {
  const results=[],test=(name,fn)=>{fn();results.push({name,pass:true});};
  const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);
  const r=run(repo),c=r.capacitance;
  test('actual E9 and P2 inventory contracts',()=>assert.equal(c.directJointCount,15));
  test('joint nominal input capacitance',()=>near(c.directOneF,511.5e-6));
  test('hybrid capacitance',()=>near(c.hybridOneF,480e-6));
  test('ceramic capacitance',()=>near(c.ceramicOneF,31.5e-6));
  test('shared downstream not upstream',()=>near(c.sharedF,10.1e-6));
  test('six boards plus shared nominal',()=>near(c.nominalF,3079.1e-6));
  test('initial tolerance case',()=>near(c.initialPlus20F,3694.92e-6));
  test('endurance and ceramic-temperature sensitivity',()=>near(c.enduranceSensitivityF,4767.558e-6));
  test('5mF study has headroom but not a confirmed maximum',()=>{assert.ok(c.remainingStudyBudgetF>0);assert.equal(c.physicalCapacitanceVerified,false);});
  test('regulated output is not lumped into bus inventory',()=>{assert.ok(r.regulatedOutput.oneBoardNominalF>20e-6);assert.ok(!r.inventory.jointCaps.some(c=>c.ref==='C17'||c.ref==='C21'||c.ref==='C22'));});
  test('asleep and awake load allocations',()=>{assert.ok(inputPower().coveredByRoundedStudyLoad);assert.ok(inputPower({awake:true}).coveredByRoundedStudyLoad);});
  test('lower efficiency increases input load',()=>assert.ok(inputPower({efficiencyAllocation:.6}).totalW>inputPower().totalW));
  test('input power is not rated as phase current',()=>assert.equal(inputPower().guaranteedMaximum,false));
  test('firmware contract not implemented by labels',()=>assert.equal(r.startupContract.implemented,false));
  test('F/uF/nF parser',()=>{near(capacitanceF('120uF 50V'),120e-6);near(capacitanceF('100nF'),1e-7);near(capacitanceF('10pF'),1e-11);});
  test('reject unknown capacitance',()=>assert.throws(()=>capacitanceF('120')));
  test('reject zero capacitance',()=>assert.throws(()=>capacitanceF('0uF')));
  test('reject impossible efficiency',()=>assert.throws(()=>inputPower({efficiencyAllocation:1.1})));
  test('reject NaN power input',()=>assert.throws(()=>inputPower({logicA:NaN})));
  test('reject fractional joint count',()=>assert.throws(()=>inputPower({jointCount:1.5})));
  test('larger cap fails existing budget instead of hiding change',()=>assert.throws(()=>calculateInventory({jointCaps:[{kind:'hybrid',capacitanceF:.001}],guardCaps:[]})));
  test('itemized logic screening and remaining allocation',()=>{near(logicBill().totalA,.21093987704434664);assert.ok(logicBill().unverifiedRemainderA>0);});
  test('mixed typical and maximum bill is not a guaranteed maximum',()=>assert.equal(logicBill().isGuaranteedMaximum,false));
  test('60percent efficiency is not hidden inside9W budget',()=>assert.equal(inputPower({efficiencyAllocation:.6}).coveredByRoundedStudyLoad,false));
  // Mutate analyzed objects only: never write modified schematics to disk.
  const joint=analyze(path.join(repo,'hardware/controller'));
  const guard=analyze(path.join(repo,'hardware/power_guard'),'power_guard.kicad_sch');
  const rejectMutation=(mutate,message)=>{
    const changed={...joint,components:new Map([...joint.components].map(([ref,c])=>[ref,structuredClone(c)]))};
    mutate(changed);
    assert.throws(()=>inspect(changed,guard),message);
  };
  for(const [ref,device] of Object.entries(logicDevices)) {
    test('reject changed '+ref+' part identity',()=>rejectMutation(m=>{
      m.components.get(ref).value='UNREVIEWED_REPLACEMENT';
    },new RegExp('Logic load model value '+ref)));
    test('reject changed '+ref+' modeled power/control connections',()=>{
      for(const number of Object.keys(device.pins)) rejectMutation(m=>{
        m.components.get(ref).pins.find(p=>p.number===number).net='UNREVIEWED_RAIL';
      },new RegExp('Modeled pin net '+ref+'\\.'+number));
    });
  }
  test('reject changed DRV VREF rail',()=>rejectMutation(m=>{
    m.components.get('U2').pins.find(p=>p.number==='26').net='VMOT';
  },/Modeled pin net U2\.26/));
  for(const ref of Object.keys(logicResistorNets)) {
    test('reject changed '+ref+' modeled resistor connections',()=>{
      for(const number of ['1','2']) rejectMutation(m=>{
        m.components.get(ref).pins.find(p=>p.number===number).net='UNREVIEWED_RAIL';
      },ref==='R8'?undefined:new RegExp('Logic load model nets '+ref));
    });
  }
  test('reject reversed feedback divider supply and ground',()=>rejectMutation(m=>{
    m.components.get('R3').pins.find(p=>p.number==='1').net='GND';
    m.components.get('R4').pins.find(p=>p.number==='2').net='+3.3V';
  },/Logic load model nets R3/));
  test('reject LED resistor moved to VMOT',()=>rejectMutation(m=>{
    m.components.get('R13').pins.find(p=>p.number==='1').net='VMOT';
  },/Logic load model nets R13/));
  for(const ref of hybridRefs) {
    test('reject changed '+ref+' hybrid manufacturer part evidence',()=>rejectMutation(m=>{
      m.components.get(ref).ast.find(x=>Array.isArray(x)&&x[0]==='property'&&x[1]==='Description')[2]
        ='Other hybrid with the same nominal capacitance';
    },new RegExp('Hybrid MPN evidence '+ref)));
    test('reject changed '+ref+' hybrid datasheet evidence',()=>rejectMutation(m=>{
      m.components.get(ref).ast.find(x=>Array.isArray(x)&&x[0]==='property'&&x[1]==='Datasheet')[2]
        ='https://example.invalid/unreviewed.pdf';
    },new RegExp('Hybrid datasheet evidence '+ref)));
    test('reject reversed '+ref+' hybrid polarity',()=>rejectMutation(m=>{
      const c=m.components.get(ref);c.pins.find(p=>p.number==='1').net='GND';
      c.pins.find(p=>p.number==='2').net='VMOT';
    },new RegExp('Modeled pin net '+ref+'\\.1')));
  }
  return {pass:true,testCount:results.length,tests:results};
}
module.exports={run,selfTest,capacitanceF,directCaps,calculateInventory,inputPower,inspect,logicBill};
if(require.main===module){
  const args=process.argv.slice(2),i=args.indexOf('--repo');
  const repo=i>=0?args[i+1]:path.resolve(__dirname,'../../..');
  assert.ok(repo,'--repo requires a path');
  args.forEach((a,j)=>assert.ok(['--repo','--strict','--self-test'].includes(a)||j===i+1&&i>=0,'Unknown argument '+a));
  const report=run(repo);if(args.includes('--self-test'))report.selfTest=selfTest(repo);
  console.log(JSON.stringify(report,null,2));if(args.includes('--strict'))process.exitCode=1;
}
