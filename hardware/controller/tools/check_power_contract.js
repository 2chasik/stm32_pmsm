// Read-only E9 / planned 24V power study. NOT an implemented protection system.
// Sources, assumptions and unresolved gates: ../docs/POWER_DESIGN_24V.md.
const assert = require('node:assert/strict');
const path = require('node:path');
const args = process.argv.slice(2);
const ri = args.indexOf('--repo');
if (ri >= 0 && (!args[ri + 1] || args[ri + 1].startsWith('--'))) throw Error('--repo requires a path');
const repo = ri >= 0 ? path.resolve(args[ri + 1]) : path.resolve(__dirname, '../../..');
const { analyze } = require(path.join(repo, 'hardware/controller/tools/schematic_static.js'));
const graph = analyze(path.join(repo, 'hardware/controller'));
const model = new Map([...graph.components].map(([ref, c]) => [ref, {
  value: c.value, pins: Object.fromEntries(c.pins.map(p => [p.number, p.net]))
}]));
// These numbers describe a STUDY WINDOW, not values written to firmware/CAD.
const study = { normalGuardV: 25.2, onV: 27, offV: 26, thresholdBudget: .01, busTargetV: 28 };
function validate(m, window) {
  let checks = 0;
  const check = (ok, why) => { checks++; assert.ok(ok, why); };
  const val = (r, text) => check(m.get(r)?.value === text, `${r} value changed: redo power study`);
  const net = (r, p, n) => check(m.get(r)?.pins[p] === n, `${r}.${p} must remain ${n}`);
  for (const p of ['6','7','47']) net('U2', p, 'VMOT');
  net('J5','1','GND'); net('J5','2','VMOT_RAW');
  net('F1','1','VMOT_RAW'); net('F1','2','VMOT'); val('F1','0463030.ER 30A');
  net('D_TVS1','1','VMOT'); net('D_TVS1','2','GND'); val('D_TVS1','SMCJ28A');
  val('R401','150k 1%'); val('R402','10k 1%'); val('C401','10nF');
  net('R401','1','VMOT'); net('R401','2','VBUS_SENSE');
  net('R402','1','VBUS_SENSE'); net('R402','2','GND');
  net('C401','1','VBUS_SENSE'); net('C401','2','GND'); net('U1','11','VBUS_SENSE');
  const directCaps = [...m].filter(([ref,c]) => ref.startsWith('C') &&
    Object.values(c.pins).includes('VMOT') && Object.values(c.pins).includes('GND'));
  check(directCaps.length === 15, 'Unexpected direct VMOT capacitor count');
  for (const [ref,c] of directCaps) {
    const voltage = c.value.match(/\b(\d+(?:\.\d+)?)V\b/);
    check(voltage && Number(voltage[1]) >= 50, `${ref}: maintain documented 50V bus capacitors`);
  }
  for (const r of ['C_BUS1','C_BUS4','C_BUS5','C_BUS6']) val(r,'120uF 50V HYBRID (+PIN1)');
  for (const r of ['Q1','Q2','Q3','Q4','Q5','Q6']) val(r,'CSD18540Q5B');
  for (const r of ['Q1','Q3','Q5']) net(r,'2','VMOT');
  val('D1','SS2FH6 2A 60V'); val('L1','LPS4018-223MRC 22uH');
  check(Number.isFinite(window.thresholdBudget) && window.thresholdBudget >= 0 && window.thresholdBudget < 1, 'Invalid tolerance');
  check(window.normalGuardV < window.offV * (1-window.thresholdBudget), 'Normal voltage must permit brake release');
  check(window.offV * (1+window.thresholdBudget) < window.onV * (1-window.thresholdBudget), 'Worst-case hysteresis overlap');
  check(window.onV * (1+window.thresholdBudget) < window.busTargetV, 'No dynamic voltage headroom');
  check(window.busTargetV < 28.8, 'Study target must remain below PSU minimum OVP (not a reverse-rating guarantee)');
  return { checks, directCaps: directCaps.map(([r]) => r) };
}
assert.deepEqual(graph.errors, [], 'Static graph errors');
const baseline = validate(model, study);
let mutationTests = 0;
if (args.includes('--self-test')) {
  const trials = [
    [m => {m.get('U2').pins['6']='VMOT_RAW';}, 'Split driver VM from power stage'],
    [m => {m.get('C15').value='10uF 16V X7R';}, 'Underrated direct bus capacitor'],
    [m => {m.get('R401').value='15k 1%';}, 'Wrong divider'],
    [m => {m.get('D_TVS1').pins['1']='GND';}, 'Reversed TVS'],
    [m => {m.get('Q1').pins['2']='VMOT_RAW';}, 'Unprotected high-side supply'],
    [(_m,w) => {w.onV=25;}, 'Brake threshold below hysteresis window'],
    [(_m,w) => {w.thresholdBudget=.02;}, 'Tolerance collapses candidate hysteresis']
  ];
  for (const [mutate, name] of trials) {
    const m = structuredClone(model), w = structuredClone(study); mutate(m,w);
    assert.throws(() => validate(m,w), undefined, `Mutation missed: ${name}`); mutationTests++;
  }
}
const top=150e3, bottom=10e3, tol=.01, cap=10e-9;
const ratioMin=bottom*(1-tol)/(top*(1+tol)+bottom*(1-tol));
const ratioMax=bottom*(1+tol)/(top*(1-tol)+bottom*(1+tol));
const divider=[12,24,25.2,28,30,45.4].map(busV => ({busV, adcMinV:busV*ratioMin, adcNomV:busV/16, adcMaxV:busV*ratioMax}));
const capacitanceF=4*120e-6, conservativeCF=capacitanceF*.8; // -20% STUDY ASSUMPTION, verify selected MPN.
const energy=(c,v1,v2)=>.5*c*(v2*v2-v1*v1);
const onMax=study.onV*(1+study.thresholdBudget);
const responseEnergyJ=energy(conservativeCF,onMax,study.busTargetV);
const buck={logicAllocationA:.25,LH:22e-6*.8*.9,fHz:595e3,voutHighV:.782*(1+33.2e3*1.01/(10e3*.99)),vfAssumedV:.5};
const buckNormal=[12,24,25.2,28,30].map(vinV=>{
  const rippleA=(vinV-buck.voutHighV)*(buck.voutHighV+buck.vfAssumedV)/(vinV+buck.vfAssumedV)/(buck.LH*buck.fHz);
  return {vinV,ripplePpA:rippleA,peakA:buck.logicAllocationA+rippleA/2};
});
const report = {
  studyRevision:'P1 preliminary window retained for comparison; actual external P2 candidate corners: hardware/power_guard/tools/validate_guard.js',
  status:'PASS_STATIC_STUDY_ONLY_NOT_PROTECTION_READY', assertions:baseline.checks, mutationTests,
  plannedSupply:{model:'LRS-350-24',nominalV:24,ratedA:14.6,ratedW:24*14.6,purchased:false,qualifiedSixAxes:false},
  studyWindow:study, directBusCapacitors:baseline.directCaps,
  divider:{rows:divider,tauUs:top*bottom/(top+bottom)*cap*1e6,cutoffHz:1/(2*Math.PI*top*bottom/(top+bottom)*cap),nominalAdcLsbBusV:3.3*16/4096},
  bulk:{nominalUF:capacitanceF*1e6,assumedMinus20PercentUF:conservativeCF*1e6,
    nominal24to27mJ:energy(capacitanceF,24,27)*1e3,nominal24to28mJ:energy(capacitanceF,24,28)*1e3,
    assumedMin24to28mJ:energy(conservativeCF,24,28)*1e3,
    sixBoardsIdeal24to28mJ:6*energy(capacitanceF,24,28)*1e3,
    delayExamples:[20,50,100].map(netRegenW=>({netRegenW,idealOnMaxTo28Us:responseEnergyJ/netRegenW*1e6}))},
  buckAssumptions:buck,buckNormal,
  fuse:{legacyRatedA:30,twiceRatedA:60,psuRatedA:14.6,automaticClearingQualified:false},
  tvs:{standoffV:28,breakdownMinV:31.1,breakdownMaxV:34.4,clampAtSpecifiedPulseV:45.4,pulseA:33.1,isBrake:false},
  openGates:[
    'External P2 brake/isolation schematic is a static draft; startup/delay/thermal/fault qualification and input inrush/disconnect remain open. P1 window is not the P2 component-corner result.',
    'Brake resistance/pulse energy/average power need load, speed, deceleration and repetition inputs; not 350W by default.',
    'Main/branch/F1 fuse, wiring and current-limit coordination remain unselected.',
    'Isolated joint after fuse/cable break is NOT protected by a common brake.',
    'L1 startup/short/hot, ADC sampling and unpowered injection, MPN/DC bias, PCB/ERC/DRC and firmware remain unverified.'
  ]
};
console.log(JSON.stringify(report,null,2));
if(args.includes('--strict')) { console.error('NOT READY: open power implementation/qualification gates remain.'); process.exitCode=1; }
