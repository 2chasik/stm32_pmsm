'use strict';

// Read-only parametric study, not SPICE, protection implementation, or hardware approval.
// All capacitance/load/voltage-difference examples below are unverified planning inputs.
const assert = require('node:assert/strict');

const defaults = {
  sourceVoltagesV: [24, 28], resistorCandidatesOhm: [33, 47], resistorTolerance: 0.05,
  capacitanceF: 0.004, jointCount: 6, logicVoltageV: 3.3, logicAllocationA: 0.25,
  constantPowerLoadsW: [0, 4.95, 6], constantCurrentLoadsA: [0, 0.1],
  exampleBypassDeltaV: 0.5,
};

// Required behavior ONLY: these flags are not a claim that switches/interlocks exist.
const requiredTopology = {
  OFF: { directFeed: false, resistorFeed: false },
  PRE: { directFeed: false, resistorFeed: true, automaticTimeoutToOff: true },
  RUN: { directFeed: true, resistorFeed: false,
    requiresVerifiedPrecharge: true, requiresQualifiedMakeCurrent: true },
  timeoutMayEnterRun: false,
};

function finite(value, name, minimum, inclusive = true) {
  assert.ok(typeof value === 'number' && Number.isFinite(value), `${name}: finite number required`);
  assert.ok(inclusive ? value >= minimum : value > minimum, `${name}: outside allowed range`);
}

function validateInputs(p) {
  for (const [key, allowZero] of [
    ['sourceVoltagesV', false], ['resistorCandidatesOhm', false],
    ['constantPowerLoadsW', true], ['constantCurrentLoadsA', true],
  ]) {
    assert.ok(Array.isArray(p[key]) && p[key].length > 0, `${key}: nonempty array required`);
    p[key].forEach((v, i) => finite(v, `${key}[${i}]`, 0, allowZero));
  }
  finite(p.resistorTolerance, 'resistorTolerance', 0);
  assert.ok(p.resistorTolerance < 1, 'resistorTolerance must be below 1');
  finite(p.capacitanceF, 'capacitanceF', 0, false);
  finite(p.logicVoltageV, 'logicVoltageV', 0, false);
  finite(p.logicAllocationA, 'logicAllocationA', 0);
  assert.ok(Number.isSafeInteger(p.jointCount) && p.jointCount > 0,
    'jointCount: positive safe integer required');
  finite(p.exampleBypassDeltaV, 'exampleBypassDeltaV', 0, false);
  assert.ok(p.sourceVoltagesV.every(v => p.exampleBypassDeltaV < v),
    'exampleBypassDeltaV must be smaller than each supply voltage');
}

function validateTopology(t) {
  assert.ok(t && typeof t === 'object', 'Topology object required');
  assert.ok(t.OFF?.directFeed === false && t.OFF?.resistorFeed === false,
    'OFF must disconnect BOTH direct and resistor source feeds');
  assert.ok(t.PRE?.directFeed === false && t.PRE?.resistorFeed === true,
    'PRE must feed through the resistor ONLY');
  assert.equal(t.PRE?.automaticTimeoutToOff, true, 'PRE requires automatic abort to OFF on timeout');
  assert.ok(t.RUN?.directFeed === true && t.RUN?.resistorFeed === false,
    'RUN is the qualified direct path, not a continuously energized precharge resistor');
  assert.equal(t.RUN?.requiresVerifiedPrecharge, true, 'Unqualified direct RUN is prohibited');
  assert.equal(t.RUN?.requiresQualifiedMakeCurrent, true, 'RUN switching make current must be qualified');
  assert.equal(t.timeoutMayEnterRun, false, 'A timeout must NEVER authorize or automatically enter RUN');
}

function checkTransition(from, to, evidence = {}) {
  assert.ok(['OFF', 'PRE', 'RUN'].includes(from) && ['OFF', 'PRE', 'RUN'].includes(to),
    'Unknown switch state');
  if (to === 'OFF' || (from === 'OFF' && to === 'PRE')) return;
  assert.ok(from === 'PRE' && to === 'RUN', 'Direct OFF-to-RUN or RUN-to-PRE transition is unqualified');
  assert.equal(evidence.verifiedPrecharge, true, 'RUN requires measured/verified precharge');
  assert.equal(evidence.makeCurrentQualified, true, 'RUN requires qualified contact/FET/cable make current');
  assert.equal(evidence.prechargeTimedOut, false, 'Timeout must abort, not authorize RUN');
}

function constantPower(vs, r, power) {
  const maximumW = vs * vs / (4 * r);
  const discriminant = vs * vs - 4 * r * power;
  if (discriminant < 0) return {
    loadW: power, maximumTransferW: maximumW, equilibrium: 'none',
    highEquilibriumV: null, lowEquilibriumV: null,
  };
  const root = Math.sqrt(discriminant);
  return {
    loadW: power, maximumTransferW: maximumW,
    equilibrium: power === 0 ? 'zero_load' : discriminant === 0 ? 'marginal_double_root' : 'two_roots',
    highEquilibriumV: (vs + root) / 2,
    lowEquilibriumV: power === 0 ? null : (vs - root) / 2,
  };
}

function constantCurrent(vs, r, loadA, c, delta) {
  const equilibriumV = vs - r * loadA;
  const targetV = vs - delta;
  const reachesTargetInFiniteTime = equilibriumV > targetV;
  return {
    loadA, equilibriumV: equilibriumV > 0 ? equilibriumV : null,
    hasPositiveEquilibrium: equilibriumV > 0, reachesExampleBypassTarget: reachesTargetInFiniteTime,
    idealTimeToExampleTargetS: reachesTargetInFiniteTime
      ? -r * c * Math.log(1 - targetV / equilibriumV) : null,
  };
}

function calculate(p) {
  const cases = [];
  for (const vs of p.sourceVoltagesV) for (const nominalR of p.resistorCandidatesOhm) {
    for (const [corner, factor] of [['minus_tolerance', 1 - p.resistorTolerance],
      ['nominal', 1], ['plus_tolerance', 1 + p.resistorTolerance]]) {
      const r = nominalR * factor;
      const targetV = vs - p.exampleBypassDeltaV;
      cases.push({
        supplyV: vs, nominalResistanceOhm: nominalR, resistanceCorner: corner, resistanceOhm: r,
        initialCurrentA: vs / r, initialResistorPowerW: vs * vs / r,
        capacitorStoredAtFullVoltageJ: 0.5 * p.capacitanceF * vs * vs,
        zeroLoadResistorChargeEnergyJ: 0.5 * p.capacitanceF * vs * vs,
        zeroLoadT99S: Math.log(100) * r * p.capacitanceF,
        constantPower: p.constantPowerLoadsW.map(w => ({
          ...constantPower(vs, r, w),
          exampleBypassTargetV: targetV,
          equilibriumExceedsExampleTarget: (constantPower(vs, r, w).highEquilibriumV ?? -1) > targetV,
        })),
        constantCurrent: p.constantCurrentLoadsA.map(a =>
          constantCurrent(vs, r, a, p.capacitanceF, p.exampleBypassDeltaV)),
      });
    }
  }
  const bypassResistanceBounds = p.sourceVoltagesV.flatMap(vs =>
    p.constantPowerLoadsW.map(w => ({
      supplyV: vs, loadW: w, exampleDeltaV: p.exampleBypassDeltaV,
      requiredMaximumActualResistanceOhm: w === 0 ? null
        : p.exampleBypassDeltaV * (vs - p.exampleBypassDeltaV) / w,
      requiredMaximumNominalResistanceWithToleranceOhm: w === 0 ? null
        : p.exampleBypassDeltaV * (vs - p.exampleBypassDeltaV) / w / (1 + p.resistorTolerance),
      zeroLoadHasNoStaticResistanceBound: w === 0,
    })));
  return { cases, bypassResistanceBounds };
}

function selfTests() {
  const results = [];
  const test = (name, fn) => { fn(); results.push({ name, result: 'PASS_SOFTWARE_CHECK_ONLY' }); };
  const rejects = (name, mutate, validator = validateInputs, baseline = defaults) => test(name, () => {
    const p = structuredClone(baseline); mutate(p); assert.throws(() => validator(p));
  });
  test('baseline_inputs_and_required_topology_valid', () => {
    validateInputs(defaults); validateTopology(requiredTopology);
  });
  rejects('reject_noninteger_joint_count', p => { p.jointCount = 1.5; });
  rejects('reject_nonfinite_joint_count', p => { p.jointCount = Infinity; });
  rejects('reject_nonfinite_supply', p => { p.sourceVoltagesV = [NaN]; });
  rejects('reject_numeric_string', p => { p.capacitanceF = '0.004'; });
  rejects('reject_zero_capacitance', p => { p.capacitanceF = 0; });
  rejects('reject_negative_load', p => { p.constantPowerLoadsW = [-1]; });
  rejects('reject_nonfinite_current', p => { p.constantCurrentLoadsA = [Infinity]; });
  rejects('reject_zero_resistor', p => { p.resistorCandidatesOhm = [0]; });
  rejects('reject_invalid_resistor_tolerance', p => { p.resistorTolerance = 1; });
  rejects('reject_bypass_delta_equal_to_supply', p => { p.exampleBypassDeltaV = 24; });
  rejects('reject_hidden_resistor_feed_in_OFF', p => { p.OFF.resistorFeed = true; },
    validateTopology, requiredTopology);
  rejects('reject_hidden_direct_feed_in_OFF', p => { p.OFF.directFeed = true; },
    validateTopology, requiredTopology);
  rejects('reject_direct_feed_in_PRE', p => { p.PRE.directFeed = true; },
    validateTopology, requiredTopology);
  rejects('reject_missing_automatic_PRE_abort', p => { p.PRE.automaticTimeoutToOff = false; },
    validateTopology, requiredTopology);
  rejects('reject_timeout_to_RUN', p => { p.timeoutMayEnterRun = true; },
    validateTopology, requiredTopology);
  rejects('reject_unqualified_RUN_contract', p => { p.RUN.requiresVerifiedPrecharge = false; },
    validateTopology, requiredTopology);
  test('reject_direct_OFF_to_RUN', () => assert.throws(() => checkTransition('OFF', 'RUN')));
  test('reject_RUN_without_precharge_evidence', () => assert.throws(() => checkTransition('PRE', 'RUN')));
  test('reject_RUN_without_make_current_qualification', () => assert.throws(() =>
    checkTransition('PRE', 'RUN', { verifiedPrecharge: true, prechargeTimedOut: false })));
  test('reject_RUN_after_timeout', () => assert.throws(() => checkTransition('PRE', 'RUN', {
    verifiedPrecharge: true, makeCurrentQualified: true, prechargeTimedOut: true,
  })));
  test('allow_only_mock_qualified_PRE_to_RUN', () => checkTransition('PRE', 'RUN', {
    verifiedPrecharge: true, makeCurrentQualified: true, prechargeTimedOut: false,
  }));
  test('24V_33ohm_cannot_supply_4_95W_constant_power', () =>
    assert.equal(constantPower(24, 33, 4.95).equilibrium, 'none'));
  test('28V_33ohm_4_95W_has_high_root_below_bypass_target', () => {
    const cp = constantPower(28, 33, 4.95);
    assert.ok(cp.highEquilibriumV > 14 && cp.highEquilibriumV < 27.5);
  });
  test('CPL_double_root_is_marginal_not_startup_approval', () =>
    assert.equal(constantPower(24, 36, 4).equilibrium, 'marginal_double_root'));
  test('no_load_RC_t99_and_energy', () => {
    const row = calculate(defaults).cases.find(r => r.supplyV === 24
      && r.nominalResistanceOhm === 33 && r.resistanceCorner === 'nominal');
    assert.ok(Math.abs(row.zeroLoadT99S - Math.log(100) * 33 * 0.004) < 1e-12);
    assert.ok(Math.abs(row.zeroLoadResistorChargeEnergyJ - 1.152) < 1e-12);
  });
  test('constant_current_load_prevents_0_5V_bypass_delta', () =>
    assert.equal(constantCurrent(24, 33, 0.1, 0.004, 0.5).reachesExampleBypassTarget, false));
  return results;
}

function run(options = {}) {
  assert.ok(options && typeof options === 'object' && !Array.isArray(options), 'Options object required');
  const { selfTest = true, ...overrides } = options;
  assert.equal(typeof selfTest, 'boolean', 'selfTest must be boolean');
  for (const key of Object.keys(overrides)) assert.ok(Object.hasOwn(defaults, key), `Unknown option: ${key}`);
  const p = { ...structuredClone(defaults), ...overrides };
  validateInputs(p); validateTopology(requiredTopology);
  const report = {
    status: 'CALCULATIONS_ONLY_NOT_PRECHARGE_OR_HARDWARE_QUALIFIED',
    assumptions: { ...p, measuredCapacitance: false, verifiedLoadProfile: false,
      sixJointLogicPowerBeforeBuckLossW: p.jointCount * p.logicVoltageV * p.logicAllocationA,
      note: '4mF is an illustrative TOTAL capacitance, not measured or a BOM selection; 28V is a study voltage, not a PSU setpoint.' },
    equations: {
      maxConstantPowerW: 'Vs^2/(4R)',
      highEquilibriumV: '(Vs+sqrt(Vs^2-4RP))/2, only if discriminant>=0',
      noLoadT99S: 'ln(100)*R*C = approximately 4.605*R*C',
      noLoadCapacitorAndResistorEnergyJ: '0.5*C*Vs^2 EACH for an ideal step from zero voltage',
      initialCurrentA: 'Vs/R', initialResistorPowerW: 'Vs^2/R',
      exampleBypassBound: 'R <= delta*(Vs-delta)/P; equality is equilibrium, not finite-time arrival',
    },
    ...calculate(p), requiredTopology: structuredClone(requiredTopology),
    implementation: { manualStatesOnlyConceptual: true, automaticAbortImplemented: false,
      prechargeVoltageInterlockImplemented: false, switchingMakeCurrentQualified: false },
    hazards: [
      'Six 3.3V/0.25A logic allocations alone total4.95W before buck loss and other loads. This is a planning allocation, not measured consumption. 33/47ohm cannot be frozen for all six live controllers.',
      'A constant-power load model is singular at zero volts. Its equilibrium is NOT proof of startup; buck UVLO, startup surge and hiccup require a dynamic model and measurement. The lower CPL root is unstable; the double root has no operating margin.',
      'R tolerance is evaluated; capacitance tolerance, source resistance, ESR/ESL, cable inductance, regulator efficiency and thermal tolerances are NOT modeled.',
      'No-load RC timing and0.5CV^2 resistor energy do not include a live load or a stalled PRE state. A precharge resistor can dissipate continuously and overheat if bypass never becomes ready.',
      'PRE must automatically abort to OFF on excessive duration. A timer alone must never authorize RUN. Manual OFF/PRE/RUN labels do not implement either an interlock or automatic abort.',
      'OFF must disconnect the source resistor path as well as the direct path. OFF is not proof of a discharged bus: capacitors and motor back-drive can retain or restore voltage.',
      'The0.5V bypass difference is an example criterion only. Contact/FET make current, bounce, source impedance, cable/ESR and difference between local/remote voltage measurements are unqualified.',
      'A smaller resistor inferred from the static CPL bound increases initial current and pulse power. It is not a selected resistor, fuse, switch or permitted test condition.',
      'Automatic abort/isolation must not disconnect the common motor-side brake from the motor bus. A blown joint fuse or disconnected branch still isolates that joint from the common brake.',
      'No physical output, motor enable, switch actuation, file write, purchase or hardware qualification is performed by this tool.',
    ],
    selfTests: selfTest ? selfTests() : [],
  };
  // Guard JSON output from overflow for unreasonable but individually finite inputs.
  function finiteTree(value) {
    if (typeof value === 'number') assert.ok(Number.isFinite(value), 'Calculation overflow: reduce input range');
    else if (value && typeof value === 'object') Object.values(value).forEach(finiteTree);
  }
  finiteTree(report);
  return report;
}

module.exports = { run };
if (require.main === module) {
  const args = process.argv.slice(2);
  for (const arg of args) assert.ok(['--self-test', '--strict'].includes(arg), `Unknown argument: ${arg}`);
  console.log(JSON.stringify(run(), null, 2));
  if (args.includes('--strict')) {
    console.error('NOT READY: precharge hardware, load profile, automatic abort and RUN interlocks remain unqualified.');
    process.exitCode = 1;
  }
}
