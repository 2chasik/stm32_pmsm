#!/usr/bin/env node
'use strict';

// Read-only conditional P5 calculation. No filesystem writes, network or hardware.
// Run from any working directory; the adjacent P4 tool supplies IC limits/formulae.
// This is NOT a switching simulation, SOA certification or permission to ARM.
const P4 = require('./check_hotswap.js');
const SOURCES = Object.freeze({
  lm5069: 'https://www.ti.com/lit/ds/symlink/lm5069.pdf',
  robustHotSwap: 'https://www.ti.com/lit/an/slva673a/slva673a.pdf',
  motorBusReference: 'https://www.ti.com/lit/ug/tidues3/tidues3.pdf',
  pnp: 'https://www.onsemi.com/pdf/datasheet/mmbt5401lt1-d.pdf',
  diode: 'https://www.diodes.com/datasheet/download/1N4148W.pdf',
  fet: 'https://assets.nexperia.com/documents/data-sheet/PSMN4R8-100YSE.pdf',
  largerFet: 'https://assets.nexperia.com/documents/data-sheet/PSMN2R3-100SSE.pdf'
});
const DEFAULTS = Object.freeze({
  bulkCapacitanceF: 0.005,
  voltagesV: [12, 24, 25.2, 28], loadsW: [0, 9, 12],
  loadTurnOnVoltagesV: [3, 3.5, 4.1],
  slewCapacitanceF: 330e-9, slewEffectiveTolerance: 0.20,
  gateSourceCurrentsA: [10e-6, 16e-6, 22e-6],
  senseOhm: 0.005, senseTolerance: 0.01,
  powerResistorOhm: 82000, powerResistorTolerance: 0.01,
  powerFactors: [0.7, 1, 1.3],
  timerCapacitanceF: 100e-9, timerEffectiveTolerance: 0.10,
  timerInitialBudgetV: 0.3,
  faultSoaScreenTimeS: 0.010, faultCurrentScreenMargin: 1.5
});

function positive(x, name) {
  if (!Number.isFinite(x) || x <= 0) throw new RangeError(name + ' must be finite and positive');
}
function fraction(x, name) {
  if (!Number.isFinite(x) || x < 0 || x >= 1) throw new RangeError(name + ' must be in [0,1)');
}
function parameters(overrides) {
  for (const k of Object.keys(overrides)) if (!(k in DEFAULTS)) throw new Error('Unknown option: ' + k);
  const o = { ...DEFAULTS, ...overrides };
  for (const k of ['bulkCapacitanceF', 'slewCapacitanceF', 'senseOhm', 'powerResistorOhm',
    'timerCapacitanceF', 'faultSoaScreenTimeS', 'faultCurrentScreenMargin']) positive(o[k], k);
  for (const k of ['slewEffectiveTolerance', 'senseTolerance', 'powerResistorTolerance', 'timerEffectiveTolerance']) fraction(o[k], k);
  if (o.faultCurrentScreenMargin < 1) throw new RangeError('faultCurrentScreenMargin must be >= 1');
  if (!Number.isFinite(o.timerInitialBudgetV) || o.timerInitialBudgetV < 0 || o.timerInitialBudgetV >= P4.IC.timerThresholdV[0]) throw new RangeError('Invalid timer initial budget');
  for (const k of ['voltagesV', 'loadsW', 'loadTurnOnVoltagesV', 'gateSourceCurrentsA', 'powerFactors']) {
    if (!Array.isArray(o[k]) || !o[k].length) throw new RangeError(k + ' must be a nonempty array');
    o[k] = o[k].slice();
    for (const x of o[k]) if (!(k === 'loadsW' && x === 0)) positive(x, k);
  }
  return o;
}

// Prescribed, linear OUTPUT ramp. Gate charge current is assumed to reach CdV;
// leakage, nonlinear C, plateau charge, gm, source impedance and control dynamics
// are deliberately NOT inferred from this quasi-static relationship.
function ramp({ voltageV, bulkCapacitanceF, loadW, loadTurnOnV,
  slewCapacitanceF, gateSourceA, powerInterceptW, powerSlopeA, currentLimitA }) {
  for (const [k, x] of Object.entries({ voltageV, bulkCapacitanceF, loadTurnOnV,
    slewCapacitanceF, gateSourceA, powerInterceptW, currentLimitA })) positive(x, k);
  if (!Number.isFinite(loadW) || loadW < 0 || !Number.isFinite(powerSlopeA) || powerSlopeA < 0) throw new RangeError('Load and power slope must be nonnegative');
  const slope = gateSourceA / slewCapacitanceF;
  const capCurrent = bulkCapacitanceF * slope;
  const active = loadW > 0 && loadTurnOnV < voltageV;
  const uv = active ? loadTurnOnV : voltageV;
  const peakLoadCurrent = active ? loadW / uv : 0;
  const capOnlyPeakPower = voltageV * capCurrent;
  const loadedPeakPower = active ? (voltageV - uv) * (capCurrent + peakLoadCurrent) : 0;
  const peakPower = Math.max(capOnlyPeakPower, loadedPeakPower);
  const startupS = voltageV / slope;
  const storedEnergyJ = 0.5 * bulkCapacitanceF * voltageV * voltageV;
  const loadDurationS = active ? (voltageV - uv) / slope : 0;
  const loadEnergyJ = loadW * loadDurationS;
  const sourceLoadEnergyJ = active ? voltageV * loadW / slope * Math.log(voltageV / uv) : 0;
  const fetLoadEnergyJ = active
    ? loadW / slope * (voltageV * Math.log(voltageV / uv) - (voltageV - uv)) : 0;
  const fetEnergyJ = storedEnergyJ + fetLoadEnergyJ;
  const sourceEnergyJ = 2 * storedEnergyJ + sourceLoadEnergyJ;
  const samples = [
    { label: 'OUTPUT_ZERO', outputV: 0, currentA: capCurrent },
    { label: 'RAMP_END', outputV: voltageV, currentA: capCurrent + (active ? loadW / voltageV : 0) }
  ];
  if (active) samples.push(
    { label: 'LOAD_LEFT_LIMIT', outputV: uv, currentA: capCurrent },
    { label: 'LOAD_RIGHT_LIMIT', outputV: uv, currentA: capCurrent + peakLoadCurrent }
  );
  const limitingPoints = samples.map(s => {
    const vds = voltageV - s.outputV;
    const powerW = vds * s.currentA;
    const powerLimitW = powerInterceptW + powerSlopeA * vds;
    return { ...s, vdsV: vds, powerW, powerLimitW,
      powerMarginW: powerLimitW - powerW, currentMarginA: currentLimitA - s.currentA };
  });
  // Pre-load margin is affine. After the load step the margin has second
  // derivative -2*Vs*P/V^3 <= 0 (concave): its minimum is at an endpoint.
  // Therefore exact one-sided endpoints suffice, without a grid-missed UVLO jump.
  const minimumPowerMarginW = Math.min(...limitingPoints.map(x => x.powerMarginW));
  const minimumCurrentMarginA = Math.min(...limitingPoints.map(x => x.currentMarginA));
  const staysBelowLimits = minimumPowerMarginW > 0 && minimumCurrentMarginA > 0;
  return { voltageV, loadW, loadTurnOnV, slewCapacitanceF, gateSourceA,
    slopeVPerS: slope, capacitorCurrentA: capCurrent,
    peakPassCurrentA: capCurrent + peakLoadCurrent, peakFetPowerW: peakPower,
    prescribedRampS: startupS, storedEnergyJ, loadEnergyJ, sourceEnergyJ,
    fetEnergyJ, fetLoadEnergyJ,
    energyBalanceErrorJ: sourceEnergyJ - fetEnergyJ - loadEnergyJ - storedEnergyJ,
    minimumPowerMarginW, minimumCurrentMarginA, limitingPoints,
    staysBelowLimitsInModel: staysBelowLimits,
    status: staysBelowLimits ? 'CONDITIONAL_SLEW_SCREEN_PASS' : 'SLEW_SCREEN_FAIL_LIMIT_ENTERED',
    actualStartupS: null,
    note: 'Prescribed-ramp numbers are NOT an achieved startup prediction. On screen failure the real controller enters current/power limiting; do not use this ramp duration or energy as the resulting waveform.' };
}

function run(overrides = {}) {
  const o = parameters(overrides);
  const p4 = P4.run({ capacitanceF: o.bulkCapacitanceF, voltagesV: o.voltagesV,
    loadsW: [0], loadTurnOnVoltagesV: [3], senseOhm: o.senseOhm,
    senseTolerance: o.senseTolerance, powerResistorsOhm: [o.powerResistorOhm],
    powerResistorTolerance: o.powerResistorTolerance, powerFactors: o.powerFactors,
    timerCapacitorsF: [o.timerCapacitanceF], timerEffectiveTolerance: o.timerEffectiveTolerance,
    timerInitialBudgetV: o.timerInitialBudgetV });
  const minFactor = Math.min(...o.powerFactors);
  const capacitances = [...new Set([
    o.slewCapacitanceF * (1 - o.slewEffectiveTolerance), o.slewCapacitanceF,
    o.slewCapacitanceF * (1 + o.slewEffectiveTolerance)
  ])];
  const cases = [];
  for (const vs of o.voltagesV) {
    const lower = p4.cases.find(x => x.voltageV === vs && x.powerFactor === minFactor);
    for (const loadW of o.loadsW) for (const loadTurnOnV of o.loadTurnOnVoltagesV)
      for (const c of capacitances) for (const gate of o.gateSourceCurrentsA) {
        cases.push(ramp({ voltageV: vs, bulkCapacitanceF: o.bulkCapacitanceF,
          loadW, loadTurnOnV, slewCapacitanceF: c, gateSourceA: gate,
          powerInterceptW: lower.powerInterceptW, powerSlopeA: lower.powerSlopeA,
          currentLimitA: p4.limits.currentA.min }));
      }
  }
  const timer = p4.timers[0];
  const shortStress = p4.shortStress.map(s => ({ ...s,
    currentWithScreenMarginA: s.sensitivityUpperCurrentA * o.faultCurrentScreenMargin,
    faultChargeWindowS: timer.faultFromZeroS.max,
    turnoffAndPropagationBudgetToScreenTimeS: o.faultSoaScreenTimeS - timer.faultFromZeroS.max,
    hasPositiveTailBudget: timer.faultFromZeroS.max < o.faultSoaScreenTimeS
  }));
  const screenPassCount = cases.filter(c => c.staysBelowLimitsInModel).length;
  const hotSoa = {
    part: 'PSMN4R8-100YSE', mountingBaseTemperatureC: 125,
    provenance: 'Official datasheet Fig.3, PDF page 4. Red dashed vector paths were read from local PDF and log axes; these are graph-digitization ESTIMATES, not electrical-table guaranteed minima.',
    graphEstimatesAt28V: { dcA: 4.035775, pulse100msA: 5.890150, pulse10msA: 10.703647 },
    deliberatelyInsideGraphPointsAt28V: { dcA: 3.5, pulse10msA: 10 },
    maxJunctionToMountingBaseKPerW: 0.51,
    qualified: false,
    note: 'No general interpolation or certified SOA checker is implemented. Startup endpoint peaks/energy alone cannot qualify SOA. Confirm complete VDS/ID/Tmb history, current crowding, graph interpretation, layout cooling and turnoff tail; 125 C is mounting-base temperature, not ambient.'
  };
  const connections = {
    controller: 'LM5069MM-1/NOPB; GATE still directly drives pass-MOSFET gate.',
    pnp: { mpn: 'MMBT5401LT1G', package: 'SOT-23',
      pin1Base: '1 kOhm to LM5069 GATE', pin2Emitter: 'SLEW_CAP', pin3Collector: 'GND' },
    diode: { mpn: '1N4148W-7-F', package: 'SOD-123', anode: 'GATE', cathode: 'SLEW_CAP' },
    capacitor: '330 nF / 100 V X7R, proposed 1206, from SLEW_CAP to GND. NOT GATE-to-OUT. Exact MPN and effective-capacitance curves remain OPEN.',
    operation: 'Diode charges CdV during ramp. When GATE is pulled low, diode isolates CdV; PNP discharges it locally to ground, avoiding a direct large-capacitor discharge through the IC.',
    reference: 'TI SLVA673A Fig.6 (PDF page 6) and LM5069 Fig.27; TIDUES3 Fig.13 names the same PNP/diode pair. Reference-design C values and 40 uA assumptions are NOT transplanted to this LM5069 calculation.',
    noArbitraryBleeder: 'A 100 kOhm GATE-source bleeder would draw 120 uA at 12 V, exceeding the 10..22 uA charge source. Do not add one without recalculating the gate network.'
  };
  const openConditions = [
    '5 mF total bus capacitance and 9 W standby are conditional planning budgets, not measured/guaranteed maxima; 12 W is an explicit overload sensitivity.',
    'Load steps at 3/3.5/4.1 V are low-voltage CPL stress models, not guaranteed buck UVLO thresholds. 3 V/9 W does NOT assert a 3.43 V buck output can regulate from 3 V.',
    'Motor ARM must stay OFF during startup. 12 V cases do not qualify the earlier brake/rail architecture for 12 V operation.',
    'Power factors .7/1/1.3 are study sensitivities, not guaranteed limits at our voltage/RPWR. LM5069 table 19..31 mV belongs to the stated 48 V/150 kOhm test point.',
    '10/16/22 uA gate-source table conditions include VIN=48 V and GATE-OUT=5 V, TJ -40..125 C. Net current available to external CdV, leakage, gate plateau and dV/dt dynamics at 24/28 V require verification.',
    '330 nF effective 264..396 nF is a conditional total-capacitance budget, not the nominal X7R tolerance alone. DC bias near 40 V, temperature, ageing and an actual MPN must satisfy it.',
    'MMBT5401 leakage is specified up to 50 uA at VCB120 V/TJ100 C, larger than the minimum gate source. This does not predict leakage at our lower voltage, but prevents claiming a full-temperature ramp guarantee from the simple model. hFE and transient reset also need validation.',
    '100 nF TIMER effective +/-10% and initial residual 0.3 V are budgets. 8.973 ms is a charge-window maximum, not the complete fault-on duration. Turnoff, propagation, diode/PNP discharge and residual capacitor history must fit the remaining approximately 1.027 ms to use a 10 ms SOA comparison.',
    'The PNP reset circuit may interact with repetitive current-limit bursts; verify load steps, startup interruption and restart. More CdV slows charging but increases active-CPL FET energy.',
    'A below-limit calculation means TIMER need not charge in the ideal prescribed-ramp model, not proof of no actual limiter/timer activity. Source droop, wiring resistance, current spikes and control-loop settling are not simulated.',
    'PSMN4R8-100YSE is a conditional lower-cost draft only. Hot SOA, steady heat sinking, startup history, short overshoot, gate clamp, input surge and availability remain OPEN.',
    'Verify LM74700 / LM5069 reverse backfeed, unpowered VIN/OUT, VIN-SENSE absolute maximum and clamp dissipation. Neither PGD nor power restoration may automatically ARM the motor.',
    'This script makes no CAD change, purchase approval, SPICE claim, hardware measurement, safety certification or power-qualification claim.'
  ];
  return { status: 'STUDY_ONLY_OPEN', qualified: false, options: o, sources: SOURCES,
    dependencies: 'Adjacent check_hotswap.js: exported run(), IC and timerWindows(); no external packages.',
    conditions: { lowerPowerSensitivityFactor: minFactor, upperPowerSensitivityFactor: Math.max(...o.powerFactors),
      slewEffectiveCapacitancesF: capacitances, currentLimitsA: p4.limits.currentA,
      lowestIgateOverLargestCdvVPerS: Math.min(...o.gateSourceCurrentsA) / Math.max(...capacitances),
      highestIgateOverSmallestCdvVPerS: Math.max(...o.gateSourceCurrentsA) / Math.min(...capacitances) },
    summary: { caseCount: cases.length, screenPassCount, screenFailCount: cases.length - screenPassCount },
    timer, cases, shortStress, hotSoa, connections, openConditions };
}

function selfTest() {
  const results = [];
  const check = (name, pass) => results.push({ name, pass: !!pass });
  const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
  const rejects = o => { try { run(o); return false; } catch { return true; } };
  const r = run();
  const select = (load, c, gate, uv = 3, vs = 28) => r.cases.find(x => x.loadW === load
    && Math.abs(x.slewCapacitanceF - c) < 1e-16 && x.gateSourceA === gate
    && x.loadTurnOnV === uv && x.voltageV === vs);
  const fast = select(9, 264e-9, 22e-6), slow = select(9, 396e-9, 10e-6);
  check('324 default sensitivity cases', r.cases.length === 324);
  check('default 9 W cases stay below study limits', r.cases.filter(x => x.loadW === 9).every(x => x.staysBelowLimitsInModel));
  check('28 V 12 W at 3 V enters limiter', !select(12, 264e-9, 22e-6).staysBelowLimitsInModel);
  check('slower 12 W at 3 V still enters limiter', !select(12, 396e-9, 10e-6).staysBelowLimitsInModel);
  check('zero-load E_FET = 1/2 C V^2 across corners', r.cases.filter(x => x.loadW === 0).every(x => near(x.fetEnergyJ, 0.5 * 0.005 * x.voltageV ** 2)));
  check('all prescribed cases conserve energy', r.cases.every(x => Math.abs(x.energyBalanceErrorJ) < 1e-10));
  check('fast slope 83.333 V/s', near(fast.slopeVPerS, 83.33333333333333));
  check('fast capacitor current 0.416667 A', near(fast.capacitorCurrentA, 5 / 12));
  check('fast peak current includes 9 W / 3 V', near(fast.peakPassCurrentA, 3 + 5 / 12));
  check('fast peak power uses loaded 25 V VDS', near(fast.peakFetPowerW, 25 * (3 + 5 / 12)));
  check('fast prescribed ramp 336 ms', near(fast.prescribedRampS, 0.336));
  check('slow prescribed ramp 1.1088 s', near(slow.prescribedRampS, 1.1088));
  check('slow 9 W increases FET energy', slow.fetEnergyJ > fast.fetEnergyJ);
  check('slow 9 W has lower peak power but greater energy', slow.peakFetPowerW < fast.peakFetPowerW && slow.fetEnergyJ > fast.fetEnergyJ);
  check('earlier CPL step increases energy', fast.fetEnergyJ > select(9, 264e-9, 22e-6, 4.1).fetEnergyJ);
  check('PLIM screen includes exact right-hand load discontinuity', fast.limitingPoints.some(x => x.label === 'LOAD_RIGHT_LIMIT' && x.outputV === 3));
  check('expected lower PLIM at load step', near(fast.limitingPoints.find(x => x.label === 'LOAD_RIGHT_LIMIT').powerLimitW, 0.7 * (82000 * 0.99 / (130000 * 0.00505) + 0.00118 * 25 / 0.00505)));
  check('short charge min 2.82 ms', near(r.timer.faultFromZeroS.min, 0.00282, 1e-12));
  check('short charge max 8.97255 ms', near(r.timer.faultFromZeroS.max, 0.008972549019607842, 1e-12));
  check('residual charge shortens earliest cutoff', near(r.timer.faultWithInitialBudgetMinS, 0.002595, 1e-12));
  check('insertion and fault are different intervals', r.timer.insertionFromZeroS.min > r.timer.faultFromZeroS.max);
  const short28 = r.shortStress.find(x => x.voltageV === 28);
  check('short upper study power 175.990303 W', near(short28.sensitivityUpperPowerW, 175.99030303030304));
  check('short charge-window energy independent multiplication', near(short28.timers[0].rectangularChargeWindowEnergyJ, short28.sensitivityUpperPowerW * r.timer.faultFromZeroS.max));
  check('positive but small turnoff tail budget', near(short28.turnoffAndPropagationBudgetToScreenTimeS, 0.001027450980392158, 1e-12));
  check('1.5x short current below inside-graph 10 A point', short28.currentWithScreenMarginA < 10);
  const single = { voltagesV: [28], loadsW: [9], loadTurnOnVoltagesV: [3], gateSourceCurrentsA: [22e-6], slewEffectiveTolerance: 0 };
  check('larger bulk capacitance can fail 9 W power screen', !run({ ...single, bulkCapacitanceF: 0.020 }).cases[0].staysBelowLimitsInModel);
  check('too-small CdV can fail 9 W power screen', !run({ ...single, slewCapacitanceF: 100e-9 }).cases[0].staysBelowLimitsInModel);
  check('larger CdV increases loaded energy, not magically removes loss', run({ ...single, slewCapacitanceF: 1e-6 }).cases[0].fetEnergyJ > run(single).cases[0].fetEnergyJ);
  check('too-long TIMER exhausts 10 ms tail budget', !run({ ...single, timerCapacitanceF: 220e-9 }).shortStress[0].hasPositiveTailBudget);
  check('load beyond supply becomes no-load', near(run({ ...single, loadTurnOnVoltagesV: [30] }).cases[0].fetEnergyJ, 1.96));
  check('load at supply has zero loaded-ramp duration', near(run({ ...single, loadTurnOnVoltagesV: [28] }).cases[0].fetEnergyJ, 1.96));
  // Independent midpoint quadrature of P_FET dt, split at the load step.
  let numericEnergy = 0;
  for (const [lo, hi, p] of [[0, 3, 0], [3, 28, 9]]) {
    const n = 20000, dv = (hi - lo) / n;
    for (let i = 0; i < n; i++) {
      const v = lo + (i + 0.5) * dv;
      numericEnergy += (28 - v) * (fast.capacitorCurrentA + (p ? p / v : 0)) * dv / fast.slopeVPerS;
    }
  }
  check('analytic loaded energy agrees independent integration', near(fast.fetEnergyJ, numericEnergy, 1e-8));
  check('negative bulk C rejected', rejects({ bulkCapacitanceF: -1 }));
  check('zero CdV rejected', rejects({ slewCapacitanceF: 0 }));
  check('negative load rejected', rejects({ loadsW: [-1] }));
  check('zero load threshold rejected', rejects({ loadTurnOnVoltagesV: [0] }));
  check('zero gate current rejected instead of dividing by zero', rejects({ gateSourceCurrentsA: [0] }));
  check('invalid capacitor tolerance rejected', rejects({ slewEffectiveTolerance: 1 }));
  check('empty voltage set rejected', rejects({ voltagesV: [] }));
  check('unknown option rejected', rejects({ qualified: true }));
  check('SOA remains explicitly unqualified', r.hotSoa.qualified === false);
  check('no actual startup time fabricated', r.cases.every(x => x.actualStartupS === null));
  check('status never becomes a protection qualification', r.qualified === false && run({ loadsW: [0] }).qualified === false);
  check('PNP exact 1=B 2=E 3=C is recorded', r.connections.pnp.pin1Base.includes('GATE') && r.connections.pnp.pin2Emitter === 'SLEW_CAP' && r.connections.pnp.pin3Collector === 'GND');
  check('diode charging direction is GATE to SLEW_CAP', r.connections.diode.anode === 'GATE' && r.connections.diode.cathode === 'SLEW_CAP');
  return { pass: results.every(x => x.pass), count: results.length, results };
}

module.exports = { DEFAULTS, SOURCES, run, selfTest, ramp };
if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.some(x => !['--self-test', '--strict'].includes(x))) {
    process.stderr.write('Usage: node check_slew_startup.js [--self-test] [--strict]\n');
    process.exitCode = 2;
  } else {
    const result = args.includes('--self-test') ? selfTest() : run();
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
    if (result.pass === false || (args.includes('--strict') && !run().qualified)) process.exitCode = 1;
  }
}
