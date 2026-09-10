'use strict';

/* P3 read-only startup uncertainty review. NOT SPICE or a measured waveform.
 * Existing P2 CAD and its DC allocations are inputs, not new qualified limits.
 * node check_startup.js [--self-test] [--strict]
 */
const assert = require('node:assert/strict');
const { calculate } = require('./calculate_guard.js');
const P2 = calculate();
const P = P2.assumptions.parameters;
const TOL = P2.assumptions.precisionTolerance;

function positive(value, name, allowZero = false) {
  if (!Number.isFinite(value) || (allowZero ? value < 0 : value <= 0)) {
    throw new RangeError(`${name} must be finite and ${allowZero ? 'nonnegative' : 'positive'}`);
  }
  return value;
}

function qualifierLow(biasV, topOhm = 75000, biasAbsA = 50e-9) {
  positive(biasV, 'biasV', true);
  positive(topOhm, 'topOhm');
  positive(biasAbsA, 'biasAbsA', true);
  // Enumerate all R corners: the minimizing corner can change near zero rail.
  return Math.min(...[1 - TOL, 1 + TOL].flatMap(a => [1 - TOL, 1 + TOL].map(b => {
    const rt = topOhm * a, rb = 10000 * b;
    return biasV * rb / (rt + rb) - biasAbsA * rt * rb / (rt + rb);
  })));
}

function allocatedPgLowMargin(biasV, topOhm = 75000, biasAbsA = 50e-9, vosAbsV = 0.004) {
  positive(vosAbsV, 'vosAbsV', true);
  // TPS7A16 PG-low max 0.4V @1mA. Applying this and comparator budgets at
  // a low supply is a sensitivity exercise, NOT a full-rail functional proof.
  return qualifierLow(biasV, topOhm, biasAbsA) - 0.4 - vosAbsV;
}

function classify({ biasV, busV, pgLow, referenceValid, edge }) {
  positive(biasV, 'biasV', true); positive(busV, 'busV', true);
  if (typeof pgLow !== 'boolean' || typeof referenceValid !== 'boolean') {
    throw new TypeError('pgLow and referenceValid must be booleans');
  }
  if (!['rising', 'falling'].includes(edge)) throw new Error('edge must be rising or falling');
  // Direction alone is not UVLO history. A 3.60V rebound may never have crossed
  // the falling threshold, so only below its minimum is OFF history-independent.
  if (biasV < 3.45) return 'UVLO_OFF_CONDITIONAL';
  // The 3.45/3.70V minima indicate a possible enabled driver, not guaranteed ON.
  // LM393B offset allocation used by P2 is not guaranteed below 5V.
  if (biasV < 5) return 'INDETERMINATE_LOW_RAIL';
  if (biasV < P2.bias.supplyV.min || biasV > P2.bias.supplyV.max) {
    return 'OUTSIDE_P2_NORMAL_BIAS_SCREEN';
  }
  if (pgLow) return allocatedPgLowMargin(biasV) > 0
    ? 'INHIBIT_OFF_CONDITIONAL' : 'INDETERMINATE_QUALIFIER';
  if (!referenceValid) return 'INDETERMINATE_REFERENCE';
  if (busV < P2.schmitt.offV.min) return 'BRAKE_OFF_DC_CONDITIONAL';
  if (busV > P2.schmitt.onV.max) return 'BRAKE_ON_DC_CONDITIONAL';
  return 'HISTORY_OR_CORNERS_REQUIRED';
}

function linearRampWindowS(rampS, targetV, lowV, highV) {
  positive(rampS, 'rampS'); positive(targetV, 'targetV');
  positive(lowV, 'lowV', true); positive(highV, 'highV');
  if (lowV >= highV || highV > targetV) throw new RangeError('Invalid ramp interval');
  return rampS * (highV - lowV) / targetV;
}

function energyRiseS(capacitanceF, fromV, toV, netIncomingW) {
  positive(capacitanceF, 'capacitanceF'); positive(fromV, 'fromV', true);
  positive(toV, 'toV'); positive(netIncomingW, 'netIncomingW');
  if (toV <= fromV) throw new RangeError('toV must exceed fromV');
  return 0.5 * capacitanceF * (toV ** 2 - fromV ** 2) / netIncomingW;
}

function run() {
  const normal = { biasV: P2.bias.nominalV, busV: 24, pgLow: false,
    referenceValid: true, edge: 'rising' };
  const cases = [
    ['supply_off', { ...normal, biasV: 0, busV: 0 }],
    ['rising_4V2_PG_low', { ...normal, biasV: 4.2, pgLow: true }],
    ['normal_bias_PG_low', { ...normal, pgLow: true }],
    ['normal_24V', normal],
    ['normal_25V2', { ...normal, busV: 25.2 }],
    ['regen_27V6', { ...normal, busV: 27.6 }],
    ['release_25V5', { ...normal, busV: 25.5, edge: 'falling' }],
    ['hysteresis_26V8', { ...normal, busV: 26.8 }],
    ['brownout_4V4_PG_low', { ...normal, biasV: 4.4, pgLow: true, edge: 'falling' }],
    ['brownout_3V4', { ...normal, biasV: 3.4, edge: 'falling' }],
    ['partial_brownout_rebound_3V6', { ...normal, biasV: 3.6, pgLow: true }],
    ['reference_fault', { ...normal, referenceValid: false }],
  ].map(([id, input]) => ({ id, input, result: classify(input) }));
  const dividerSensitivity = [
    { id: 'P2_unchanged', topOhm: 75000, inputBiasAbsA: 50e-9, offsetAbsV: 0.004 },
    { id: 'candidate_75k_lowIb_not_applied', topOhm: 75000, inputBiasAbsA: 1.2e-9, offsetAbsV: 0.004 },
    { id: 'candidate_74k_lowIb_not_applied', topOhm: 74000, inputBiasAbsA: 1.2e-9, offsetAbsV: 0.004 },
    { id: 'candidate_74k_5V5mV_budget_not_applied', topOhm: 74000, inputBiasAbsA: 1.2e-9, offsetAbsV: 0.0055 },
  ].map(item => {
    const dc = calculate({ qualifierTopOhm: item.topOhm,
      comparatorInputBiasAbsA: item.inputBiasAbsA, comparatorOffsetAbsV: item.offsetAbsV });
    return { ...item,
      normalReleasedPgMarginV: dc.startupQualification.validReferenceMarginV,
      lowRailPgLowMargins: [3.45, 3.70, 4.4, 5].map(biasV => ({ biasV,
        allocatedMarginV: allocatedPgLowMargin(biasV, item.topOhm, item.inputBiasAbsA, item.offsetAbsV) })),
      meaning: 'Allocation sensitivity only. Low-rail offset/input bias/PG behavior NOT thereby guaranteed. No CAD substitution.',
    };
  });
  return {
    status: 'PASS_REVIEW_MODEL_ONLY_NOT_PROTECTION_READY',
    scope: 'Read-only algebra and explicit specification gaps; not SPICE, observed faults, or physical timing proof.',
    implementedHardwareChange: false,
    observedHardwareWaveforms: false,
    assumptions: {
      p2BiasNominalV: P2.bias.nominalV,
      lm393bOffsetAllocationGuaranteedSupplyMinV: 5,
      ucc27517RecommendedSupplyMinV: 4.5,
      driverRisingUvLoMinV: 3.70, driverRisingUvLoMaxV: 4.65,
      driverFallingUvLoMinV: 3.45, driverFallingUvLoMaxV: 4.35,
      p2ComparatorOffsetAbsV: P.comparatorOffsetAbsV,
      lowRailMeaning: 'An enabled driver is possible before the P2 offset specification applies; direction alone does not determine UVLO history. INDETERMINATE does not prove a gate pulse.',
      conditionalMeaning: 'Valid ground, intact gate pulldown/driver, specified pin conditions, and settled P2 allocations required. OFF alone does not protect a regenerating bus.',
    },
    cases, dividerSensitivity,
    illustrativeRampWindows: [0.0001, 0.001, 0.020].map(rampS => ({
      zeroToNominalBiasLinearRampS: rampS,
      risingUnboundedWindowS: linearRampWindowS(rampS, P2.bias.nominalV, 3.70, 5),
      fallingUnboundedWindowS: linearRampWindowS(rampS, P2.bias.nominalV, 3.45, 5),
      meaning: 'Invented full rise from zero or full fall from nominal for sensitivity only; NOT an actual LDO trajectory or a partial-brownout rebound.',
    })),
    illustrativeColdStart: {
      busCapacitanceF: 384e-6, netIncomingPowerW: 100,
      zeroTo28VTimeS: energyRiseS(384e-6, 0, 28, 100),
      p2OnMaxTo28VTimeS: energyRiseS(384e-6, P2.schmitt.onV.max, 28, 100),
      nominalPgDelayOnlyS: 100e-12 * 1.193 / 1e-6,
      meaning: 'Constant net power and ideal C examples. 100pF PG nominal delay excludes LDO/reference/comparator/driver startup; no guaranteed end-to-end maximum.',
    },
    openGates: [
      'Analog cold-start and brownout behavior across ramp, temperature and component corners',
      'Candidate comparator full-supply offset, input-clamp backpower, and output interface qualification',
      'Reference/PG fault and re-energization sequences; no uncommanded gate pulse AND sufficient brake response',
      'Input inrush/disconnect implementation, actual standby load, switch/FET SOA and fault timeout',
      'Native CAD review, measured waveforms, energy/thermal qualification and controlled hardware release',
    ],
  };
}

function selfTest() {
  const tests = [];
  const test = (name, fn) => { fn(); tests.push({ name, pass: true }); };
  const near = (a, b, tolerance = 1e-12) => assert.ok(Math.abs(a - b) < tolerance, `${a} != ${b}`);
  const r = run(); const get = id => r.cases.find(c => c.id === id).result;
  test('no fabricated simulation or implementation', () => {
    assert.equal(r.implementedHardwareChange, false); assert.equal(r.observedHardwareWaveforms, false);
  });
  test('all open qualification gates retained', () => assert.equal(r.openGates.length, 5));
  test('rising low-rail uncertainty retained despite PG low', () => assert.equal(get('rising_4V2_PG_low'), 'INDETERMINATE_LOW_RAIL'));
  test('falling low-rail uncertainty retained despite PG low', () => assert.equal(get('brownout_4V4_PG_low'), 'INDETERMINATE_LOW_RAIL'));
  test('below falling UVLO minimum conditional off', () => assert.equal(get('brownout_3V4'), 'UVLO_OFF_CONDITIONAL'));
  test('partial brownout rebound below rising UVLO is not necessarily off', () => assert.equal(get('partial_brownout_rebound_3V6'), 'INDETERMINATE_LOW_RAIL'));
  test('normal PG low inhibits conditionally', () => assert.equal(get('normal_bias_PG_low'), 'INHIBIT_OFF_CONDITIONAL'));
  test('normal supplies do not request brake in DC screen', () => {
    for (const id of ['normal_24V', 'normal_25V2']) assert.equal(get(id), 'BRAKE_OFF_DC_CONDITIONAL');
  });
  test('above latest ON threshold requests brake in DC screen', () => assert.equal(get('regen_27V6'), 'BRAKE_ON_DC_CONDITIONAL'));
  test('below earliest OFF threshold releases in DC screen', () => assert.equal(get('release_25V5'), 'BRAKE_OFF_DC_CONDITIONAL'));
  test('hysteresis cannot omit history/corners', () => assert.equal(get('hysteresis_26V8'), 'HISTORY_OR_CORNERS_REQUIRED'));
  test('reference fault not silently qualified', () => assert.equal(get('reference_fault'), 'INDETERMINATE_REFERENCE'));
  test('normal P2 margin retained', () => near(r.dividerSensitivity[0].normalReleasedPgMarginV, P2.startupQualification.validReferenceMarginV));
  test('75k brownout allocation has no positive margin at minimum falling UVLO', () => assert.ok(allocatedPgLowMargin(3.45) < 0));
  test('74k trades normal margin for brownout margin', () => {
    assert.ok(r.dividerSensitivity[2].normalReleasedPgMarginV < r.dividerSensitivity[1].normalReleasedPgMarginV);
    assert.ok(allocatedPgLowMargin(3.45, 74000, 1.2e-9) > 0);
  });
  test('qualifier divider manual arithmetic', () => near(qualifierLow(4, 75000, 0), 4 * 9973.75 / (75196.875 + 9973.75)));
  test('zero-rail minimum uses maximum Thevenin resistance', () => near(qualifierLow(0), -50e-9 * 75000 * 10000 / 85000 * (1 + TOL)));
  test('linear ramp formula', () => near(linearRampWindowS(0.001, 10, 3.7, 5), 0.00013));
  test('cold-start energy arithmetic', () => near(energyRiseS(384e-6, 0, 28, 100), 0.00150528));
  test('late-ON energy reproduces P2', () => near(r.illustrativeColdStart.p2OnMaxTo28VTimeS, P2.busEnergy.energyHeadroomJ / 100));
  test('PG nominal delay is only 119.3us', () => near(r.illustrativeColdStart.nominalPgDelayOnlyS, 119.3e-6));
  test('outside normal rail not silently qualified', () => assert.equal(classify({ biasV: 6, busV: 24, pgLow: true, referenceValid: true, edge: 'rising' }), 'OUTSIDE_P2_NORMAL_BIAS_SCREEN'));
  test('reject NaN supply', () => assert.throws(() => qualifierLow(NaN)));
  test('reject zero resistor', () => assert.throws(() => qualifierLow(4, 0)));
  test('reject negative current', () => assert.throws(() => qualifierLow(4, 75000, -1)));
  test('reject reversed ramp', () => assert.throws(() => linearRampWindowS(1, 10, 5, 3)));
  test('reject zero incoming power', () => assert.throws(() => energyRiseS(1, 0, 28, 0)));
  test('reject invalid state inputs', () => assert.throws(() => classify({ biasV: 10, busV: 24, pgLow: 0, referenceValid: true, edge: 'rising' })));
  return { pass: true, testCount: tests.length, tests };
}

module.exports = { run, selfTest, classify, qualifierLow, allocatedPgLowMargin, linearRampWindowS, energyRiseS };
if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.some(a => !['--self-test', '--strict'].includes(a))) {
    process.stderr.write('Usage: node check_startup.js [--self-test] [--strict]\n'); process.exitCode = 2;
  } else {
    const result = run();
    if (args.includes('--self-test')) result.selfTest = selfTest();
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
    if (args.includes('--strict') && result.openGates.length) process.exitCode = 1;
  }
}
