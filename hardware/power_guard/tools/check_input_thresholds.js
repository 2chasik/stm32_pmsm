#!/usr/bin/env node
'use strict';

// P5 read-only arithmetic study. No CAD, filesystem, network or hardware access.
// A pass below validates this model, not a motor-power or manufacturing permit.
const SOURCES = Object.freeze({
  controller: 'https://www.ti.com/lit/ds/symlink/lm5069.pdf',
  rawSenseDiode: 'https://assets.nexperia.com/documents/data-sheet/BAS116.pdf'
});
const DEFAULTS = Object.freeze({
  uvTopOhm: 10000, uvBottomOhm: 3570, ovTopOhm: 47000, ovBottomOhm: 4870,
  resistorInitialTolerance: 0.001, resistorTcrPpmC: 25,
  resistorReferenceC: 25, temperatureMinimumC: -40, temperatureMaximumC: 125,
  diodeVfMinimumV: 0, diodeVfMaximumV: 1, diodeVfExampleV: 0.5,
  diodeReverseLeakMaximumA: 80e-9,
  pinBiasMagnitudeAllocationA: 1e-6,
  nominalPsuV: 24, normalPsuUpperV: 25.2, initialPsuV: 12,
  regenTargetV: 28, rawVoltageStressV: 60,
  timerCapacitanceF: 100e-9, timerEffectiveTolerance: 0.1,
  manualOffBudgetS: 1
});
const IC = Object.freeze({
  uvThresholdV: [2.45, 2.5, 2.55], ovThresholdV: [2.4, 2.5, 2.6],
  hysteresisA: [12e-6, 21e-6, 30e-6],
  minimumOperatingVinV: 9, timerUpperMaximumV: 4.16,
  timerReenableV: 0.3, timerFaultSinkMinimumA: 1.25e-6
});

function positive(x, name) {
  if (!Number.isFinite(x) || x <= 0) throw new RangeError(name + ' must be finite and > 0');
}
function nonnegative(x, name) {
  if (!Number.isFinite(x) || x < 0) throw new RangeError(name + ' must be finite and >= 0');
}
function fraction(x, name) {
  if (!Number.isFinite(x) || x < 0 || x >= 1) throw new RangeError(name + ' must be in [0,1)');
}
function parameters(overrides = {}) {
  for (const key of Object.keys(overrides)) if (!(key in DEFAULTS)) throw new Error('Unknown option: ' + key);
  const o = { ...DEFAULTS, ...overrides };
  for (const key of ['uvTopOhm', 'uvBottomOhm', 'ovTopOhm', 'ovBottomOhm', 'nominalPsuV',
    'normalPsuUpperV', 'initialPsuV', 'regenTargetV', 'rawVoltageStressV', 'timerCapacitanceF',
    'manualOffBudgetS']) positive(o[key], key);
  for (const key of ['resistorTcrPpmC', 'diodeVfMinimumV', 'diodeVfMaximumV',
    'diodeVfExampleV', 'diodeReverseLeakMaximumA', 'pinBiasMagnitudeAllocationA']) nonnegative(o[key], key);
  for (const key of ['resistorInitialTolerance', 'timerEffectiveTolerance']) fraction(o[key], key);
  for (const key of ['resistorReferenceC', 'temperatureMinimumC', 'temperatureMaximumC']) {
    if (!Number.isFinite(o[key])) throw new RangeError(key + ' must be finite');
  }
  if (o.temperatureMinimumC > o.temperatureMaximumC) throw new RangeError('Temperature interval is reversed');
  if (o.diodeVfMinimumV > o.diodeVfMaximumV || o.diodeVfExampleV < o.diodeVfMinimumV
    || o.diodeVfExampleV > o.diodeVfMaximumV) throw new RangeError('Invalid diode Vf interval/example');
  if (o.normalPsuUpperV < o.nominalPsuV) throw new RangeError('Normal PSU upper bound is below nominal');
  const deltaC = Math.max(Math.abs(o.temperatureMinimumC - o.resistorReferenceC),
    Math.abs(o.temperatureMaximumC - o.resistorReferenceC));
  const resistorTotalTolerance = o.resistorInitialTolerance + o.resistorTcrPpmC * 1e-6 * deltaC;
  fraction(resistorTotalTolerance, 'Combined resistor tolerance');
  return { ...o, resistorTemperatureDeltaC: deltaC, resistorTotalTolerance };
}
function interval(values) { return { min: Math.min(...values), max: Math.max(...values) }; }
function rangeAround(value, fraction) { return [value * (1 - fraction), value * (1 + fraction)]; }

// Positive bias here means current drawn from the sense pin. We deliberately
// use both signs as an allocation; do not treat this as an extra TI guarantee.
// At a trip boundary RawPSU = Vf + Vth*(1+Rt/Rb) + I_bias*Rt.
// UV rising adds I_hys*Rt (sink active while UVLO is low).
// OV falling subtracts I_hys*Rt (source active while OVLO is high).
function thresholdCorners(o, kind) {
  if (!['uv', 'ov'].includes(kind)) throw new Error('kind must be uv or ov');
  const rt = kind === 'uv' ? o.uvTopOhm : o.ovTopOhm;
  const rb = kind === 'uv' ? o.uvBottomOhm : o.ovBottomOhm;
  const th = kind === 'uv' ? IC.uvThresholdV : IC.ovThresholdV;
  const rising = [], falling = [];
  let count = 0;
  for (const top of rangeAround(rt, o.resistorTotalTolerance))
    for (const bottom of rangeAround(rb, o.resistorTotalTolerance))
      for (const threshold of [th[0], th[2]])
        for (const bias of [-o.pinBiasMagnitudeAllocationA, o.pinBiasMagnitudeAllocationA])
          for (const vf of [o.diodeVfMinimumV, o.diodeVfMaximumV])
            for (const hysteresis of [IC.hysteresisA[0], IC.hysteresisA[2]]) {
              const base = vf + threshold * (1 + top / bottom) + bias * top;
              rising.push(base + (kind === 'uv' ? hysteresis * top : 0));
              falling.push(base - (kind === 'ov' ? hysteresis * top : 0));
              count++;
            }
  const nominalBase = o.diodeVfExampleV + th[1] * (1 + rt / rb);
  return { kind, count, rawPsuRisingV: interval(rising), rawPsuFallingV: interval(falling),
    nominalRawPsuRisingV: nominalBase + (kind === 'uv' ? IC.hysteresisA[1] * rt : 0),
    nominalRawPsuFallingV: nominalBase - (kind === 'ov' ? IC.hysteresisA[1] * rt : 0),
    nominalResistiveHysteresisV: IC.hysteresisA[1] * rt,
    note: 'Independent marginal envelopes, not matched-device hysteresis. Shared diode Vf changes with total branch current; 0..1 V is an allocation, not a full-temperature specification.' };
}

// General 3-node conductance solve: D=RAW_SENSE, U=UVLO, O=OVLO.
// Current signs in this function are INTO each node. In a disconnected/negative
// raw supply case the series diode is represented as a leakage sink at D.
// Constant hysteresis currents are intentionally retained even below compliance:
// small negative predictions are ideal-current-source envelopes, not pin waveforms.
function solveThree(matrix, rhs) {
  const a = matrix.map((row, i) => [...row, rhs[i]]);
  for (let col = 0; col < 3; col++) {
    let pivot = col;
    for (let row = col + 1; row < 3; row++) if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row;
    if (Math.abs(a[pivot][col]) < 1e-20) throw new Error('Singular conductance model');
    [a[col], a[pivot]] = [a[pivot], a[col]];
    const divisor = a[col][col];
    for (let k = col; k < 4; k++) a[col][k] /= divisor;
    for (let row = 0; row < 3; row++) if (row !== col) {
      const f = a[row][col];
      for (let k = col; k < 4; k++) a[row][k] -= f * a[col][k];
    }
  }
  return a.map(row => row[3]);
}
function solveRawDead({ uvTop, uvBottom, ovTop, ovBottom, runClosed,
  uvInjectionA = 0, ovInjectionA = 0, diodeLeakA = 0 }) {
  for (const [name, value] of Object.entries({ uvTop, uvBottom, ovTop, ovBottom })) positive(value, name);
  for (const value of [uvInjectionA, ovInjectionA]) if (!Number.isFinite(value)) throw new RangeError('Invalid pin injection');
  nonnegative(diodeLeakA, 'Diode leakage');
  const gu = runClosed ? 1 / uvTop : 0, gb = 1 / uvBottom, go = 1 / ovTop, gl = 1 / ovBottom;
  const v = solveThree([[gu + go, -gu, -go], [-gu, gu + gb, 0], [-go, 0, go + gl]],
    [-diodeLeakA, uvInjectionA, ovInjectionA]);
  return { rawSenseV: v[0], uvloV: v[1], ovloV: v[2] };
}
function rawDeadCorners(o) {
  const summaries = [];
  for (const runClosed of [false, true]) {
    const d = [], u = [], v = [];
    for (const uvTop of rangeAround(o.uvTopOhm, o.resistorTotalTolerance))
      for (const uvBottom of rangeAround(o.uvBottomOhm, o.resistorTotalTolerance))
        for (const ovTop of rangeAround(o.ovTopOhm, o.resistorTotalTolerance))
          for (const ovBottom of rangeAround(o.ovBottomOhm, o.resistorTotalTolerance))
            for (const uvSink of [0, IC.hysteresisA[0], IC.hysteresisA[2]])
              for (const ovSource of [0, IC.hysteresisA[0], IC.hysteresisA[2]])
                for (const ub of [-o.pinBiasMagnitudeAllocationA, o.pinBiasMagnitudeAllocationA])
                  for (const ob of [-o.pinBiasMagnitudeAllocationA, o.pinBiasMagnitudeAllocationA])
                    for (const diodeLeakA of [0, o.diodeReverseLeakMaximumA]) {
                      const r = solveRawDead({ uvTop, uvBottom, ovTop, ovBottom, runClosed,
                        uvInjectionA: ub - uvSink, ovInjectionA: ob + ovSource, diodeLeakA });
                      d.push(r.rawSenseV); u.push(r.uvloV); v.push(r.ovloV);
                    }
    summaries.push({ runClosed, cases: d.length, rawSenseV: interval(d), uvloV: interval(u), ovloV: interval(v),
      uvCannotReachEnableInModel: Math.max(...u) < IC.uvThresholdV[0],
      ovHysteresisCannotSelfSustainInModel: Math.max(...v) < IC.ovThresholdV[0],
      negativePinEnvelopeAboveMinusPoint3V: Math.min(...u, ...v) > -0.3 });
  }
  return { status: 'STATIC_INHIBIT_SCREEN_ONLY', cases: summaries.reduce((n, r) => n + r.cases, 0), summaries,
    appliesTo: ['raw PSU disconnected with diode blocking', 'raw PSU at zero, diode may also clamp a negative calculated RAW_SENSE toward zero',
      'negative raw PSU, within the actual selected diode reverse-voltage/leakage range'],
    notes: ['LM5069 remains biased from back-driven X in this screen. There is no intentional X/PGD/BIAS pull-up into RAW_SENSE.',
      'The diode leakage specification is 80 nA at VR75 V/Tj150 C. Fast negative steps, reverse recovery, junction capacitance and wire coupling are NOT modeled.',
      'Self-sustain inequalities test static resistor/current-source feedback only. They do not qualify unpowered IC pin behavior or certify default-OFF timing.'] };
}
function run(overrides = {}) {
  const o = parameters(overrides), uv = thresholdCorners(o, 'uv'), ov = thresholdCorners(o, 'ov');
  const rawDead = rawDeadCorners(o);
  const capMax = o.timerCapacitanceF * (1 + o.timerEffectiveTolerance);
  const resetToThresholdS = capMax * (IC.timerUpperMaximumV - IC.timerReenableV) / IC.timerFaultSinkMinimumA;
  const resetToZeroS = capMax * IC.timerUpperMaximumV / IC.timerFaultSinkMinimumA;
  const rmin = 1 - o.resistorTotalTolerance;
  const branchCurrentAtNominalA = (o.nominalPsuV - o.diodeVfExampleV)
    * (1 / (o.uvTopOhm + o.uvBottomOhm) + 1 / (o.ovTopOhm + o.ovBottomOhm));
  return {
    status: 'P5_THRESHOLD_STUDY_OPEN', qualified: false, options: o, sources: SOURCES,
    topology: {
      rawPath: 'RAW_PSU -> BAS116 pin1 anode / pin3 cathode -> RAW_SENSE; diode pin2 NC',
      uv: 'RAW_SENSE -> 10k -> maintained RUN contact -> LM5069 pin3; 3.57k from pin3 to PGND',
      ov: 'RAW_SENSE -> 47k -> LM5069 pin4; 4.87k from pin4 to PGND',
      fixed: 'LM5069 pin2 VIN=X; pin1 SENSE=after Rsense; pin9 OUT=MOTOR_BUS; pin5 GND=PGND',
      keyBoundary: 'OVLO senses raw PSU, not X or MOTOR_BUS. It is supply-overvoltage cutoff, NOT a regenerative 28 V clamp.'
    },
    uv, ov, rawDead,
    arithmeticScreens: {
      uvRisingEnvelopeBelowInitialPsu: uv.rawPsuRisingV.max < o.initialPsuV,
      uvFallingEnvelopeAboveControllerMinVin: uv.rawPsuFallingV.min > IC.minimumOperatingVinV,
      ovRisingEnvelopeAboveNormalUpper: ov.rawPsuRisingV.min > o.normalPsuUpperV,
      ovRisingEnvelopeBelowRegenTarget: ov.rawPsuRisingV.max < o.regenTargetV,
      ovCannotServeAs28VClamp: ov.rawPsuRisingV.max >= o.regenTargetV,
      context: 'Only inequalities using declared allocations. Controller X drop, diode Vf at temperature and actual input ramp remain open.'
    },
    manualControl: {
      contactOpen: 'UVLO lower resistor remains on the IC side. OPEN or an open-circuit RUN loop inhibits input charging.',
      contactClosed: 'Permits the analog UVLO/OVLO/timer logic only. It does not assert DRV_EN, INPUT_QUALIFIED or motor ARM.',
      weldedOrBypassedContact: 'UNDETECTED FAULT: a welded/shorted RUN contact prevents the operator from commanding OFF through this contact.',
      psuRestoredWhileRunClosed: 'Qpass may automatically resume after valid voltage/timer conditions. Not a no-voltage-release or no-auto-restart motor interlock.',
      reset: 'Use OFF -> wait for TIMER <0.3 V -> RUN. A short toggle is not guaranteed to reset a still-charged fault timer.',
      pgd: 'PGD pin8 is status only. It can be high during low VIN and with a back-driven output; it must not directly authorize ARM.'
    },
    resetTiming: {
      capEffectiveMaxF: capMax, idealDischargeToPoint3S: resetToThresholdS,
      idealDischargeToZeroS: resetToZeroS, manualOffBudgetS: o.manualOffBudgetS,
      budgetExceedsIdealZeroDischarge: o.manualOffBudgetS > resetToZeroS,
      note: '100 nF plus effective +/-10% and 1.25 uA sink arithmetic only. Leakage, capacitor MPN, actual reset behavior and prior timer state require validation; 1 s is a planned procedure, not a qualified timing guarantee.'
    },
    powerNotes: {
      nominalBothDividersCurrentA: branchCurrentAtNominalA,
      nominalRawPsuPowerW: o.nominalPsuV * branchCurrentAtNominalA,
      uvTopShortedUvPinAtStressW: o.rawVoltageStressV ** 2 / (o.uvTopOhm * rmin),
      note: 'Added divider load must enter the shared-control budget. The shorted-UVLO resistor power is a stress check, not continuous 60 V qualification or a selected resistor rating.'
    },
    openConditions: [
      'LM5069 UVLO/OVLO table limits and delays have their stated test conditions (VIN48 V unless noted); this script does not extend those to a new full-supply transient guarantee.',
      'BAS116 VF maximum 0.9 V at 1 mA is specified at Tj25 C. Common-diode current includes both dividers and exceeds 1 mA at normal 24 V. The 0..1 V interval across temperature is an allocation, not a proved bound.',
      'OVLO is sourced before Qideal and Qpass, avoiding the regenerative X/body-diode chatter path. It therefore does not independently detect MOTOR_BUS overvoltage.',
      'Lowering the raw OVLO nominal to force a 28 V ceiling can conflict with normal PSU upper voltage once controller tolerance and diode Vf are included.',
      'Diode open loses input enable; diode short loses the negative-raw protection. RUN contact weld/bypass is not diagnosed. This low-count circuit is not single-fault-tolerant safety equipment.',
      'No X/BIAS/PGD pull-up may be added to RAW_SENSE or across the RUN contact without recalculating dead-source feedback.',
      'Pins3/4 need transient/layout review. Pin4 absolute maximum is7 V; divider/source limits, filter delay, fast reversed input and actual clamps must be checked, not assumed from DC arithmetic.',
      'Braking remains powered from MOTOR_BUS. The P3 startup/comparator uncertainties, pass-FET SOA, gate/timer dynamics, isolated joints and gravity hazards remain separate gates.',
      'No hardware energization, purchase, motion permission, CAD approval, native ERC, SPICE or physical measurement is produced by this program.'
    ]
  };
}

function selfTest() {
  const results = [];
  const check = (name, pass) => results.push({ name, pass: !!pass });
  const near = (a, b, eps = 1e-10) => Math.abs(a - b) <= eps * Math.max(1, Math.abs(a), Math.abs(b));
  const rejects = options => { try { run(options); return false; } catch { return true; } };
  const r = run();
  check('full -40..125 resistor delta is100C', r.options.resistorTemperatureDeltaC === 100);
  check('resistor allocation is0.35percent', near(r.options.resistorTotalTolerance, 0.0035));
  check('uv nominal rising10.2128V', near(r.uv.nominalRawPsuRisingV, 10.21280112044818));
  check('uv nominal falling10.0028V', near(r.uv.nominalRawPsuFallingV, 10.00280112044818));
  check('ov nominal rising27.1273V', near(r.ov.nominalRawPsuRisingV, 27.127310061601644));
  check('ov nominal falling26.1403V', near(r.ov.nominalRawPsuFallingV, 26.140310061601646));
  check('uv worst rising11.0541V', near(r.uv.rawPsuRisingV.max, 11.054117757508422));
  check('ov worst rising28.9158V', near(r.ov.rawPsuRisingV.max, 28.91583070440536));
  check('two64case threshold sweeps', r.uv.count === 64 && r.ov.count === 64);
  check('diode shift must move both nominal thresholds', near(run({ diodeVfExampleV: 0.8 }).ov.nominalRawPsuRisingV,
    r.ov.nominalRawPsuRisingV + 0.3));
  check('12V arithmetic margin ispositive', r.arithmeticScreens.uvRisingEnvelopeBelowInitialPsu);
  check('UV lower falling envelope above9V', r.arithmeticScreens.uvFallingEnvelopeAboveControllerMinVin);
  check('OV lower rising envelope above25.2V', r.arithmeticScreens.ovRisingEnvelopeAboveNormalUpper);
  check('rawOV isnot a28V clamp', !r.arithmeticScreens.ovRisingEnvelopeBelowRegenTarget && r.arithmeticScreens.ovCannotServeAs28VClamp);
  check('raw dead sweep counts2304', r.rawDead.cases === 2304);
  check('raw dead cannot enableUV in either contact state', r.rawDead.summaries.every(x => x.uvCannotReachEnableInModel));
  check('OV feedback cannot self sustain in either contact state', r.rawDead.summaries.every(x => x.ovHysteresisCannotSelfSustainInModel));
  check('ideal negative pin envelope staysabove-.3V', r.rawDead.summaries.every(x => x.negativePinEnvelopeAboveMinusPoint3V));
  const base = { uvTop: 10000, uvBottom: 3570, ovTop: 47000, ovBottom: 4870, runClosed: true };
  const zero = solveRawDead(base);
  check('zero injection yieldszero node voltages', Object.values(zero).every(v => Math.abs(v) < 1e-15));
  const feedback = solveRawDead({ ...base, ovInjectionA: 30e-6 });
  const ioToUv = feedback.rawSenseV / (10000 + 3570);
  check('independent KCL atRAW', near((feedback.ovloV - feedback.rawSenseV) / 47000, ioToUv));
  check('independent KCL atOV', near(feedback.ovloV / 4870 + ioToUv, 30e-6));
  check('independent divider atUV', near(feedback.uvloV, ioToUv * 3570));
  const open = solveRawDead({ ...base, runClosed: false, ovInjectionA: 30e-6, uvInjectionA: 1e-6 });
  check('open contact decouplesUVfromOVsource', near(open.uvloV, 0.00357));
  check('open contact OV maximum has directRbsolution', near(open.ovloV, 30e-6 * 4870));
  check('open contact permitsOVsource atRAWbutnotUV', near(open.rawSenseV, open.ovloV) && open.uvloV < 2.45);
  check('100nF reset zero arithmetic0.36608s', near(r.resetTiming.idealDischargeToZeroS, 0.36608));
  check('100nF reset threshold arithmetic0.33968s', near(r.resetTiming.idealDischargeToPoint3S, 0.33968));
  check('1s islonger thanideal discharge arithmetic', r.resetTiming.budgetExceedsIdealZeroDischarge);
  check('larger CTIMER can invalidate1s plan', !run({ timerCapacitanceF: 1e-6 }).resetTiming.budgetExceedsIdealZeroDischarge);
  check('welded contact isnot treated failopen', r.manualControl.weldedOrBypassedContact.includes('UNDETECTED FAULT'));
  check('qualified alwaysfalse', r.qualified === false && run({ diodeVfMaximumV: 0.6 }).qualified === false);
  check('open conditions preserved', r.openConditions.length >= 9);
  check('rejectnegative resistance', rejects({ uvTopOhm: -1 }));
  check('rejectunknown qualification override', rejects({ qualified: true }));
  check('rejectreversed temperature interval', rejects({ temperatureMinimumC: 140 }));
  check('rejectinvalid VF interval', rejects({ diodeVfMinimumV: 1.1 }));
  check('rejectunit tolerance', rejects({ resistorInitialTolerance: 1 }));
  return { pass: results.every(x => x.pass), count: results.length, results };
}

module.exports = { SOURCES, DEFAULTS, IC, parameters, thresholdCorners, solveRawDead, rawDeadCorners, run, selfTest };
if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.some(x => !['--self-test', '--strict'].includes(x))) {
    process.stderr.write('Usage: node check_input_thresholds.js [--self-test] [--strict]\n');
    process.exitCode = 2;
  } else {
    const result = args.includes('--self-test') ? selfTest() : run();
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
    if (result.pass === false || (args.includes('--strict') && !run().qualified)) process.exitCode = 1;
  }
}
