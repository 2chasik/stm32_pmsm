'use strict';

/*
 * P2 power-guard DC/corner screening. No hardware, network, or file writes.
 * Run: node calculate_guard.js [--self-test]
 * Import: const { calculate } = require('./calculate_guard.js');
 *
 * This is not transient simulation, a component qualification, or permission to
 * energize a board. In particular, the comparator/driver feedback-voltage ranges
 * below are design allocations, NOT guaranteed driver specifications. Cold start,
 * 12 V operation, reverse transients, inrush, and brake energy remain unqualified.
 */

const DEFAULTS = Object.freeze({
  precisionInitialTolerance: 0.001,
  precisionTcrPerC: 25e-6,
  precisionDeltaC: 65,
  schmittTopOhm: 100000,
  schmittBottomOhm: 10300,
  schmittFeedbackOhm: 1000000,
  referenceNominalV: 2.5,
  referenceErrorV: 0.020,
  comparatorOffsetAbsV: 0.004,
  comparatorInputBiasAbsA: 50e-9,
  feedbackLowMinV: 0,
  feedbackLowMaxV: 0.1,
  feedbackHighMinV: 9.5,
  feedbackHighMaxV: 10.3,
  biasReferenceNominalV: 1.193,
  biasReferenceTolerance: 0.02,
  biasTopOhm: 73200,
  biasBottomOhm: 10000,
  biasFeedbackCurrentAbsA: 0.1e-6,
  referenceFeedOhm: 10000,
  referenceFeedTolerance: 0.01,
  readyTopOhm: 10000,
  readyBottomOhm: 10000,
  qualifierTopOhm: 75000,
  qualifierBottomOhm: 10000,
  pgLeakageAbsA: 1e-6,
  pgScreeningLimitV: 3.5, // Design screen; actual PG recommended5V / absolute5.5V.
  referenceMinimumCurrentA: 80e-6,
  referenceMaximumScreeningCurrentA: 1e-3,
  supplyMaximumNormalV: 25.2,
  busScreeningCeilingV: 28,
  minimumBusCapacitanceF: 384e-6,
  sourceRatedCurrentA: 14.6,
  sourceFetRdson25COhm: 0.0022,
  sourceFetRatedVdsV: 60,
  reverseSourceMagnitudeExampleV: 24,
  sourceFetCissMaximumF: 4230e-12,
  pumpEffectiveCapacitanceF: 100e-9,
});

function endpoints(nominal, tolerance) {
  return [nominal * (1 - tolerance), nominal * (1 + tolerance)];
}

function combinations(dimensions) {
  return dimensions.reduce(
    (rows, values) => rows.flatMap(row => values.map(value => [...row, value])),
    [[]],
  );
}

function range(dimensions, evaluate) {
  let min = Infinity;
  let max = -Infinity;
  let minCorner;
  let maxCorner;
  const rows = combinations(dimensions);
  for (const row of rows) {
    const value = evaluate(...row);
    if (!Number.isFinite(value)) throw new Error('Non-finite corner result');
    if (value < min) { min = value; minCorner = row; }
    if (value > max) { max = value; maxCorner = row; }
  }
  return { min, max, cornerCount: rows.length, minCorner, maxCorner };
}

function calculate(overrides = {}) {
  if (overrides === null || typeof overrides !== 'object' || Array.isArray(overrides)) {
    throw new TypeError('Overrides must be an object of named numerical parameters');
  }
  for (const key of Object.keys(overrides)) {
    if (!Object.hasOwn(DEFAULTS, key)) throw new Error(`Unknown parameter: ${key}`);
  }
  const p = { ...DEFAULTS, ...overrides };
  for (const [key, value] of Object.entries(p)) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
      throw new RangeError(`${key} must be a finite, non-negative number`);
    }
    if ((key.endsWith('Ohm') || key.endsWith('CapacitanceF')) && value === 0) {
      throw new RangeError(`${key} must be positive`);
    }
  }
  const precisionTolerance = p.precisionInitialTolerance
    + p.precisionTcrPerC * p.precisionDeltaC;
  for (const tolerance of [precisionTolerance, p.referenceFeedTolerance, p.biasReferenceTolerance]) {
    if (tolerance >= 1) throw new RangeError('Fractional tolerances must be below one');
  }
  if (p.referenceErrorV >= p.referenceNominalV) {
    throw new RangeError('Reference voltage must remain positive');
  }
  if (p.feedbackLowMinV > p.feedbackLowMaxV || p.feedbackHighMinV > p.feedbackHighMaxV) {
    throw new RangeError('Feedback-voltage bounds are reversed');
  }

  const precise = value => endpoints(value, precisionTolerance);
  const referenceV = [p.referenceNominalV - p.referenceErrorV,
    p.referenceNominalV + p.referenceErrorV];
  const biasA = [-p.comparatorInputBiasAbsA, p.comparatorInputBiasAbsA];
  const offsetV = [-p.comparatorOffsetAbsV, p.comparatorOffsetAbsV];
  const pgLeakA = [-p.pgLeakageAbsA, p.pgLeakageAbsA];
  const feedOhm = endpoints(p.referenceFeedOhm, p.referenceFeedTolerance);

  // Comparator-A trips when its Schmitt sense node equals VREF + Vos.
  // Positive Ib denotes current leaving the sense node into the comparator.
  // VBUS = (VREF + Vos)*(1 + Rt/Rb + Rt/Rh) - Vfeedback*Rt/Rh + Ib*Rt.
  const schmitt = feedback => range([
    precise(p.schmittTopOhm), precise(p.schmittBottomOhm),
    precise(p.schmittFeedbackOhm), referenceV, offsetV, biasA, feedback,
  ], (rt, rb, rh, vref, vos, ib, vfeedback) =>
    (vref + vos) * (1 + rt / rb + rt / rh) - vfeedback * rt / rh + ib * rt);
  const onV = schmitt([p.feedbackLowMinV, p.feedbackLowMaxV]);
  const offV = schmitt([p.feedbackHighMinV, p.feedbackHighMaxV]);

  // TPS7A16 nominal divider relation; either sign of IFB is screened.
  const biasSupplyV = range([
    precise(p.biasTopOhm), precise(p.biasBottomOhm),
    endpoints(p.biasReferenceNominalV, p.biasReferenceTolerance),
    [-p.biasFeedbackCurrentAbsA, p.biasFeedbackCurrentAbsA],
  ], (rt, rb, vfb, ifb) => vfb * (1 + rt / rb) + ifb * rt);
  const biasBounds = [biasSupplyV.min, biasSupplyV.max];

  // Valid-reference startup qualification, steady state only:
  // VREF --10k-- READY_REF --10k-- GND; PG pulls READY_REF low when asserted.
  // BIAS --75k-- QUAL_LOW --10k-- GND.
  // PG is released in this calculation, with its worst specified leakage.
  const readyReleasedV = range([
    precise(p.readyTopOhm), precise(p.readyBottomOhm), referenceV, biasA, pgLeakA,
  ], (rt, rb, vref, ib, ipg) =>
    vref * rb / (rt + rb) - (ib + ipg) * rt * rb / (rt + rb));
  const qualifierV = range([
    precise(p.qualifierTopOhm), precise(p.qualifierBottomOhm), biasBounds, biasA,
  ], (rt, rb, vbias, ib) => vbias * rb / (rt + rb) - ib * rt * rb / (rt + rb));
  const validReferenceMarginV = readyReleasedV.min - qualifierV.max
    - p.comparatorOffsetAbsV;

  // If the shunt reference is open, two nodes form a three-resistor ladder.
  // An input bias current at VREF and the B-input/PG leakage at READY_REF are
  // both included; negative values denote current injected into those nodes.
  const referenceOpenPgV = range([
    feedOhm, precise(p.readyTopOhm), precise(p.readyBottomOhm),
    biasBounds, biasA, biasA, pgLeakA,
  ], (rf, rt, rb, vbias, ia, ib, ipg) => {
    const total = rf + rt + rb;
    return vbias * rb / total - ia * rf * rb / total
      - (ib + ipg) * rb * (rf + rt) / total;
  });

  // PG-low, READY_REF = 0 is the maximum REF-loading screen; a nonzero
  // PG VOL reduces this load. Add both comparator bias maxima conservatively.
  const readyTopMinOhm = precise(p.readyTopOhm)[0];
  const readyBottomMinOhm = precise(p.readyBottomOhm)[0];
  const pgClampedReferenceLoadMaxA = referenceV[1] / readyTopMinOhm;
  const releasedReferenceLoadMaxA = referenceV[1]
    / (readyTopMinOhm + readyBottomMinOhm) + p.pgLeakageAbsA;
  const feedCurrentMinA = (biasSupplyV.min - referenceV[1]) / feedOhm[1];
  const referenceCurrentMinA = feedCurrentMinA - pgClampedReferenceLoadMaxA
    - 2 * p.comparatorInputBiasAbsA;
  // Deliberately conservative upper bound: ignore the always-present divider
  // load, but allow leakage/bias currents to inject current into the reference.
  const referenceCurrentMaxA = (biasSupplyV.max - referenceV[0]) / feedOhm[0]
    + p.pgLeakageAbsA + 2 * p.comparatorInputBiasAbsA;

  const energyHeadroomJ = 0.5 * p.minimumBusCapacitanceF
    * (p.busScreeningCeilingV ** 2 - onV.max ** 2);
  const energyExamples = [20, 50, 100].map(powerW => ({
    netRegeneratedPowerW: powerW,
    timeToCeilingS: energyHeadroomJ / powerW,
    meaning: 'Illustrative net incoming power after other loads; not a braking rating',
  }));
  const sourceConductionLoss25CW = p.sourceRatedCurrentA ** 2
    * p.sourceFetRdson25COhm;
  const reverseExampleVdsV = p.busScreeningCeilingV
    + p.reverseSourceMagnitudeExampleV;
  const pumpRequiredEffectiveCapacitanceF = Math.max(100e-9,
    10 * p.sourceFetCissMaximumF);

  const checks = [];
  function check(id, pass, detail) { checks.push({ id, pass, detail }); }
  check('normal_supply_below_off_min', p.supplyMaximumNormalV < offV.min,
    'Normal supply must be below the lowest release threshold');
  check('off_max_below_on_min', offV.max < onV.min,
    'Independent worst-case threshold envelopes must remain separated');
  check('on_max_below_screening_ceiling', onV.max < p.busScreeningCeilingV,
    'DC threshold headroom only; does not bound transient overshoot');
  check('positive_energy_headroom', energyHeadroomJ > 0,
    'Stored-energy increment from latest turn-on threshold to screening ceiling');
  check('reference_current_minimum', referenceCurrentMinA >= p.referenceMinimumCurrentA,
    'PG-clamped reference still has the screening minimum shunt current');
  check('reference_current_upper_screen',
    referenceCurrentMaxA < p.referenceMaximumScreeningCurrentA,
    'Below the chosen reference-current screening window, not its absolute maximum');
  check('valid_reference_qualifier_margin', validReferenceMarginV > 0,
    'Released-PG valid-reference static margin includes divider tolerances, leakage, bias, offset');
  check('reference_open_pg_static_limit', referenceOpenPgV.max < p.pgScreeningLimitV,
    'Open-reference steady-state PG-node screening only; startup/transient proof remains open');
  check('feedback_high_allocation_below_bias_min', p.feedbackHighMinV < biasSupplyV.min,
    'Allocation sanity only; driver loading and VOH require independent verification');
  check('reverse_example_below_fet_rating', reverseExampleVdsV < p.sourceFetRatedVdsV,
    'Static reversed-source example excludes cable undershoot and TVS dynamics');
  check('pump_effective_capacitance',
    p.pumpEffectiveCapacitanceF >= pumpRequiredEffectiveCapacitanceF,
    'Effective capacitance, after DC bias/tolerance/temperature, is required');

  return {
    scope: 'P2 independent DC/corner calculations; NOT power-qualified',
    assumptions: {
      parameters: p,
      precisionTolerance,
      referenceErrorMeaning: 'LM4040A25 full-temperature plus selected IZ-change budget',
      feedbackMeaning: 'Allocated low/high levels, not datasheet-guaranteed driver outputs',
      cornerMethod: 'Independent endpoint enumeration; conservative separate-node extrema',
    },
    bias: { nominalV: p.biasReferenceNominalV * (1 + p.biasTopOhm / p.biasBottomOhm),
      supplyV: biasSupplyV },
    schmitt: { onV, offV, envelopeGapV: onV.min - offV.max,
      comparatorCornerOrder: ['Rt', 'Rb', 'Rh', 'VREF', 'Vos', 'Ib', 'Vfeedback'] },
    startupQualification: { readyReleasedV, qualifierV, validReferenceMarginV,
      referenceOpenPgV, status: 'STATIC SCREEN ONLY; COLD-START DYNAMIC PROOF OPEN' },
    reference: { feedCurrentMinA, pgClampedReferenceLoadMaxA, releasedReferenceLoadMaxA,
      referenceCurrentMinA, referenceCurrentMaxA },
    busEnergy: { energyHeadroomJ, examples: energyExamples },
    sourceIsolation: { sourceConductionLoss25CW, reverseExampleVdsV,
      reverseExampleStaticHeadroomV: p.sourceFetRatedVdsV - reverseExampleVdsV,
      pumpRequiredEffectiveCapacitanceF,
      limitations: ['Hot MOSFET and PCB thermal behavior not calculated',
        'Ideal diode is neither an inrush limiter nor a forward disconnect',
        'Transient/reverse-polarity/TVS coordination is not qualified'] },
    checks,
    allStaticChecksPassed: checks.every(item => item.pass),
    unqualified: ['Cold-start timing and reference-open transient response',
      'Comparator and gate-driver waveform/VOH/VOL behavior',
      'Brake MOSFET SOA, resistor pulse energy, and thermal behavior',
      'Input inrush, fuse coordination, and cable/TVS transients',
      '12 V operating mode', 'Any actual hardware or fabrication release'],
  };
}

function selfTest() {
  const assert = require('node:assert/strict');
  const tests = [];
  const test = (name, run) => { run(); tests.push({ name, pass: true }); };
  const near = (actual, expected, tolerance = 1e-9) =>
    assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected}`);
  const baseline = calculate();
  test('baseline static screens pass', () => assert.equal(baseline.allStaticChecksPassed, true));
  test('combined precision tolerance', () => near(baseline.assumptions.precisionTolerance, 0.002625));
  test('independent on-threshold regression', () => {
    near(baseline.schmitt.onV.min, 26.62033047666063);
    near(baseline.schmitt.onV.max, 27.416585163250897);
  });
  test('independent off-threshold regression', () => {
    near(baseline.schmitt.offV.min, 25.601574610808488);
    near(baseline.schmitt.offV.max, 26.4652565757086);
  });
  test('TPS divider nominal and corner order', () => {
    near(baseline.bias.nominalV, 9.92576);
    assert.ok(baseline.bias.supplyV.min < baseline.bias.nominalV);
    assert.ok(baseline.bias.supplyV.max > baseline.bias.nominalV);
  });
  test('shared MOSFET conduction arithmetic', () =>
    near(baseline.sourceIsolation.sourceConductionLoss25CW, 0.468952));
  test('energy example is E/P, not a power rating', () => {
    for (const item of baseline.busEnergy.examples) {
      near(item.timeToCeilingS * item.netRegeneratedPowerW, baseline.busEnergy.energyHeadroomJ);
    }
  });
  function mustFail(name, overrides, id) {
    test(name, () => {
      const changed = calculate(overrides);
      assert.equal(changed.checks.find(item => item.id === id).pass, false);
      assert.equal(changed.allStaticChecksPassed, false);
    });
  }
  mustFail('mutation: inadequate hysteresis rejected', { schmittFeedbackOhm: 1e9 },
    'off_max_below_on_min');
  mustFail('mutation: excessive normal PSU voltage rejected', { supplyMaximumNormalV: 26 },
    'normal_supply_below_off_min');
  mustFail('mutation: lost upper headroom rejected', { busScreeningCeilingV: 27 },
    'on_max_below_screening_ceiling');
  mustFail('mutation: reference-starving feed rejected', { referenceFeedOhm: 100000 },
    'reference_current_minimum');
  mustFail('mutation: excessive reference current rejected', { referenceFeedOhm: 1000 },
    'reference_current_upper_screen');
  mustFail('mutation: incorrect qualifier divider rejected', { qualifierTopOhm: 50000 },
    'valid_reference_qualifier_margin');
  mustFail('mutation: open-reference PG overvoltage rejected', { readyBottomOhm: 20000 },
    'reference_open_pg_static_limit');
  mustFail('mutation: insufficient effective pump capacitance rejected',
    { pumpEffectiveCapacitanceF: 47e-9 }, 'pump_effective_capacitance');
  mustFail('mutation: inadequately rated isolation MOSFET rejected', { sourceFetRatedVdsV: 40 },
    'reverse_example_below_fet_rating');
  test('mutation: bias and leakage are not omitted', () => {
    const ideal = calculate({ comparatorInputBiasAbsA: 0, pgLeakageAbsA: 0 });
    assert.ok(ideal.startupQualification.validReferenceMarginV
      > baseline.startupQualification.validReferenceMarginV);
  });
  test('unknown overrides rejected', () => assert.throws(() => calculate({ typo: 1 })));
  test('nonfinite input rejected', () => assert.throws(() => calculate({ schmittTopOhm: NaN })));
  test('zero resistance rejected', () => assert.throws(() => calculate({ readyTopOhm: 0 })));
  return { pass: true, testCount: tests.length, tests };
}

module.exports = { DEFAULTS, calculate, selfTest };

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.some(arg => arg !== '--self-test')) {
    process.stderr.write('Usage: node calculate_guard.js [--self-test]\n');
    process.exitCode = 2;
  } else {
    const result = args.includes('--self-test') ? selfTest() : calculate();
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    if (result.allStaticChecksPassed === false) process.exitCode = 1;
  }
}
