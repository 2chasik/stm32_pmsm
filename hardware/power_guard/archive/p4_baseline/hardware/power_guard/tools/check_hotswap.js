#!/usr/bin/env node
'use strict';

// Read-only P4 study. No CAD, filesystem, network or hardware operations.
// Numeric completion is NOT electrical qualification. Units are SI throughout.
const SOURCES = Object.freeze({
  lm5069: 'https://www.ti.com/lit/ds/symlink/lm5069.pdf',
  drv8323r: 'https://www.ti.com/lit/ds/symlink/drv8323r.pdf',
  fet: 'https://assets.nexperia.com/documents/data-sheet/PSMN2R3-100SSE.pdf',
  smallerFet: 'https://assets.nexperia.com/documents/data-sheet/PSMN4R8-100YSE.pdf'
});
const DEFAULTS = Object.freeze({
  capacitanceF: 0.005, voltagesV: [24, 25.2, 28], loadsW: [0, 8, 9, 10, 12],
  loadTurnOnVoltagesV: [3.0, 3.5, 4.1], senseOhm: 0.005, senseTolerance: 0.01,
  powerResistorsOhm: [33000, 47000, 56000, 68000, 82000, 100000], powerResistorTolerance: 0.01,
  powerFactors: [0.7, 1, 1.3], timerCapacitorsF: [1e-6, 2.2e-6, 3.3e-6],
  timerEffectiveTolerance: 0.10, startupMargin: 1.5, timerInitialBudgetV: 0.3,
  powerOffsetV: 0.00118, integrationAbsTolerance: 1e-10
});
const IC = Object.freeze({
  currentLimitV: [0.0485, 0.055, 0.0615], circuitBreakerV: [0.080, 0.105, 0.130],
  timerThresholdV: [3.76, 4, 4.16], faultChargeA: [51e-6, 85e-6, 120e-6],
  insertionChargeA: [3e-6, 5.5e-6, 8e-6], gateSourceA: [10e-6, 16e-6, 22e-6]
});

function positive(x, name) {
  if (!Number.isFinite(x) || x <= 0) throw new RangeError(name + ' must be finite and > 0');
}
function fraction(x, name) {
  if (!Number.isFinite(x) || x < 0 || x >= 1) throw new RangeError(name + ' must be in [0,1)');
}
function parameters(overrides = {}) {
  for (const k of Object.keys(overrides)) {
    if (!(k in DEFAULTS)) throw new Error('Unknown option: ' + k);
  }
  const o = { ...DEFAULTS, ...overrides };
  for (const k of ['capacitanceF', 'senseOhm', 'startupMargin', 'integrationAbsTolerance']) positive(o[k], k);
  for (const k of ['senseTolerance', 'powerResistorTolerance', 'timerEffectiveTolerance']) fraction(o[k], k);
  for (const k of ['timerInitialBudgetV', 'powerOffsetV']) {
    if (!Number.isFinite(o[k]) || o[k] < 0) throw new RangeError(k + ' must be finite and >= 0');
  }
  if (o.timerInitialBudgetV >= IC.timerThresholdV[0]) throw new RangeError('Initial timer budget must be below minimum trip threshold');
  if (o.startupMargin < 1) throw new RangeError('startupMargin must be >= 1');
  if (o.senseOhm * (1 + o.senseTolerance) > 0.1) throw new RangeError('LM5069 sense resistance must be <= 100 mOhm');
  for (const k of ['voltagesV', 'loadsW', 'loadTurnOnVoltagesV', 'powerResistorsOhm', 'powerFactors', 'timerCapacitorsF']) {
    if (!Array.isArray(o[k]) || !o[k].length) throw new RangeError(k + ' must be a nonempty array');
    o[k] = o[k].slice();
    for (const x of o[k]) {
      if (k === 'loadsW' && x === 0) continue;
      positive(x, k);
    }
  }
  return o;
}

// Adaptive Simpson integration. Intervals are split at the load discontinuity
// and at the power/current-limit knee before entering this routine.
function integrate(f, a, b, tolerance) {
  if (a === b) return 0;
  const fa = f(a), fb = f(b), m = (a + b) / 2, fm = f(m);
  const initial = (b - a) * (fa + 4 * fm + fb) / 6;
  function rec(lo, hi, flo, fmid, fhi, whole, eps, depth) {
    const mid = (lo + hi) / 2;
    const fl = f((lo + mid) / 2), fr = f((mid + hi) / 2);
    const left = (mid - lo) * (flo + 4 * fl + fmid) / 6;
    const right = (hi - mid) * (fmid + 4 * fr + fhi) / 6;
    const delta = left + right - whole;
    if (Math.abs(delta) <= 15 * eps) return left + right + delta / 15;
    if (depth <= 0) throw new Error('Quadrature did not converge; near-stall case requires a tighter model');
    return rec(lo, mid, flo, fl, fmid, left, eps / 2, depth - 1)
      + rec(mid, hi, fmid, fr, fhi, right, eps / 2, depth - 1);
  }
  return rec(a, b, fa, fm, fb, initial, tolerance, 28);
}

// Ipass(V) = min(Icl, A/(Vs-V) + B); P_limit(Vds) = A + B*Vds.
// A and B include an explicitly ASSUMED power-factor sensitivity, not a TI bound.
function integrateStartup({ voltageV, capacitanceF, loadW, loadTurnOnV,
  currentLimitA, powerInterceptW, powerSlopeA = 0, tolerance = 1e-10 }) {
  for (const [k, x] of Object.entries({ voltageV, capacitanceF, loadTurnOnV,
    currentLimitA, powerInterceptW, tolerance })) positive(x, k);
  if (!Number.isFinite(loadW) || loadW < 0 || !Number.isFinite(powerSlopeA) || powerSlopeA < 0) throw new RangeError('Load and power slope must be nonnegative');
  const vs = voltageV, A = powerInterceptW, B = powerSlopeA;
  const pass = v => Math.min(currentLimitA, v >= vs ? Infinity : A / (vs - v) + B);
  const active = loadW > 0 && loadTurnOnV <= vs;
  const margin = active ? pass(loadTurnOnV) - loadW / loadTurnOnV : null;
  // For this model pass current is nondecreasing, while Pload/V decreases.
  // Therefore the right-hand limit at UVLO is the worst loaded charging point.
  // Check it EXACTLY; sampling a voltage grid can otherwise miss the stall.
  if (active && margin <= 0) return {
    status: 'STALL_AT_LOAD_TURN_ON', startupS: null, fetEnergyJ: null,
    sourceEnergyJ: null, loadEnergyJ: null, storedEnergyJ: null,
    targetStoredEnergyJ: 0.5 * capacitanceF * vs * vs,
    loadTurnOnNetChargeA: margin, stallVoltageV: loadTurnOnV,
    note: 'Ideal monotonic startup cannot cross the CPL step; actual UVLO cycling is not simulated.'
  };
  const knee = currentLimitA > B ? vs - A / (currentLimitA - B) : -1;
  const points = [0, vs];
  if (loadTurnOnV > 0 && loadTurnOnV < vs && loadW > 0) points.push(loadTurnOnV);
  if (knee > 0 && knee < vs) points.push(knee);
  points.sort((x, y) => x - y);
  const unique = points.filter((x, i) => i === 0 || Math.abs(x - points[i - 1]) > 1e-12);
  let time = 0, fetEnergy = 0, sourceEnergy = 0, loadEnergy = 0;
  for (let i = 0; i < unique.length - 1; i++) {
    const lo = unique[i], hi = unique[i + 1];
    const p = loadW > 0 && (lo + hi) / 2 >= loadTurnOnV ? loadW : 0;
    const dtDV = v => {
      const net = pass(v) - (p ? p / v : 0);
      if (!(net > 0)) throw new Error('Nonpositive charging current in integration interval');
      return capacitanceF / net;
    };
    const t = integrate(dtDV, lo, hi, tolerance);
    time += t;
    fetEnergy += integrate(v => (vs - v) * pass(v) * dtDV(v), lo, hi, tolerance);
    sourceEnergy += integrate(v => vs * pass(v) * dtDV(v), lo, hi, tolerance);
    loadEnergy += p * t;
  }
  const storedEnergy = 0.5 * capacitanceF * vs * vs;
  return { status: 'CONDITIONAL_NUMERIC_COMPLETION', startupS: time,
    fetEnergyJ: fetEnergy, sourceEnergyJ: sourceEnergy, loadEnergyJ: loadEnergy,
    storedEnergyJ: storedEnergy,
    energyBalanceErrorJ: sourceEnergy - fetEnergy - loadEnergy - storedEnergy,
    loadTurnOnNetChargeA: margin, initialPassA: pass(0),
    peakPassA: currentLimitA, powerCurrentKneeV: Math.max(0, knee) };
}

// Independent no-load integral; B=0 reduces exactly to TI equation 12.
function noLoadAnalytic(vs, C, icl, A, B = 0) {
  const vdsKnee = icl > B ? Math.min(vs, A / (icl - B)) : vs;
  let tPower = 0;
  if (vdsKnee < vs) {
    // Integrate x/(A+B*x) from the knee to Vs without subtracting terms
    // proportional to 1/B. That older form loses all precision as B -> 0.
    const d = vs - vdsKnee, D = A + B * vdsKnee, u = B * d / D;
    const phi1 = u === 0 ? 1 : Math.log1p(u) / u;
    // phi2=(u-log1p(u))/u^2; its small-u series also handles underflow to 0.
    const phi2 = u < 1e-3
      ? 0.5 + u * (-1 / 3 + u * (1 / 4 + u * (-1 / 5 + u * (1 / 6 - u / 7))))
      : (u - Math.log1p(u)) / (u * u);
    tPower = C * d / D * (vdsKnee * phi1 + d * phi2);
  }
  return tPower + C * vdsKnee / icl;
}

function timerWindows(capF, tolerance, initialBudgetV = 0.3) {
  positive(capF, 'timer capacitor'); fraction(tolerance, 'timer tolerance');
  if (!Number.isFinite(initialBudgetV) || initialBudgetV < 0 || initialBudgetV >= 3.76) throw new RangeError('timer initial voltage');
  const cmin = capF * (1 - tolerance), cmax = capF * (1 + tolerance);
  return { capacitanceF: capF, effectiveMinimumF: cmin, effectiveMaximumF: cmax,
    faultFromZeroS: { min: cmin * 3.76 / 120e-6, nominal: capF * 4 / 85e-6, max: cmax * 4.16 / 51e-6 },
    faultWithInitialBudgetMinS: cmin * (3.76 - initialBudgetV) / 120e-6,
    initialBudgetV,
    insertionFromZeroS: { min: cmin * 3.76 / 8e-6, nominal: capF * 4 / 5.5e-6, max: cmax * 4.16 / 3e-6 },
    note: 'Charge intervals only. Initial timer voltage budget, effective tolerance and full discharge are assumptions; leakage, gate turnoff and propagation add unbounded here.' };
}

function run(overrides = {}) {
  const o = parameters(overrides);
  const rmin = o.senseOhm * (1 - o.senseTolerance), rmax = o.senseOhm * (1 + o.senseTolerance);
  const limits = {
    currentA: { min: IC.currentLimitV[0] / rmax, nominal: IC.currentLimitV[1] / o.senseOhm, max: IC.currentLimitV[2] / rmin },
    circuitBreakerA: { min: IC.circuitBreakerV[0] / rmax, nominal: IC.circuitBreakerV[1] / o.senseOhm, max: IC.circuitBreakerV[2] / rmin },
    tableConditions: 'TI LM5069 Rev G section 7.5: TJ -40..125 C, VIN=48 V unless otherwise noted. Circuit breaker max response 1.2 us at 150 mV sense step, no gate load; not system peak-current guarantee.',
    gateSourceA: IC.gateSourceA.slice()
  };
  const timers = o.timerCapacitorsF.map(c => timerWindows(c, o.timerEffectiveTolerance, o.timerInitialBudgetV));
  const cases = [];
  for (const rp of o.powerResistorsOhm) for (const vs of o.voltagesV)
    for (const p of o.loadsW) for (const loadTurnOnV of o.loadTurnOnVoltagesV) for (const factor of o.powerFactors) {
      const A = factor * rp * (1 - o.powerResistorTolerance) / (130000 * rmax);
      const B = factor * o.powerOffsetV / rmax;
      const result = integrateStartup({ voltageV: vs, capacitanceF: o.capacitanceF, loadW: p,
        loadTurnOnV, currentLimitA: limits.currentA.min,
        powerInterceptW: A, powerSlopeA: B, tolerance: o.integrationAbsTolerance });
      cases.push({ powerResistorOhm: rp, voltageV: vs, loadW: p, loadTurnOnV, powerFactor: factor,
        powerAtOutputZeroW: A + B * vs, powerInterceptW: A, powerSlopeA: B,
        initialSenseV: Math.min(limits.currentA.min, A / vs + B) * rmax,
        initialSenseMeets5mVGuidance: Math.min(limits.currentA.min, A / vs + B) * rmax >= 0.005,
        ...result,
        timerScreens: timers.map(t => ({ capacitanceF: t.capacitanceF,
          requiredStartupWithMarginS: result.startupS === null ? null : result.startupS * o.startupMargin,
          fitsZeroInitialMin: result.startupS !== null && result.startupS * o.startupMargin < t.faultFromZeroS.min,
          fitsInitialBudgetMin: result.startupS !== null && result.startupS * o.startupMargin < t.faultWithInitialBudgetMinS })) });
    }
  const shortStress = [];
  const highFactor = Math.max(...o.powerFactors);
  for (const rp of o.powerResistorsOhm) for (const vs of o.voltagesV) {
    const pnom = rp / (130000 * o.senseOhm) + o.powerOffsetV * vs / o.senseOhm;
    const pStudy = highFactor * (rp * (1 + o.powerResistorTolerance) / (130000 * rmin) + o.powerOffsetV * vs / rmin);
    const p = Math.min(pStudy, limits.currentA.max * vs);
    shortStress.push({ powerResistorOhm: rp, voltageV: vs, nominalPowerAtShortW: pnom,
      sensitivityUpperPowerW: p, sensitivityUpperCurrentA: p / vs,
      senseAtShortV: p / vs * rmin,
      timers: timers.map(t => ({ capacitanceF: t.capacitanceF,
        rectangularChargeWindowEnergyJ: p * t.faultFromZeroS.max,
        chargeWindowS: t.faultFromZeroS.max })),
      qualification: 'OPEN: excludes hot-short overshoot, gate discharge tail and input inductive surge; energy alone is not MOSFET SOA.' });
  }
  const openConditions = [
    '5 mF is a planning budget, not verified maximum capacitance over tolerance, temperature, ageing and operating bias.',
    'CPL load steps at 3.0/3.5/4.1 V are sensitivity scenarios, not guaranteed earliest load thresholds. DRV8323R buck VIN rising UVLO has a 4 V maximum but no stated minimum; falling 3 V is a minimum, not a rising minimum.',
    'The 3 V CPL stress is not a physical claim that the approximately 3.43 V buck output regulates at 3 V input. Real dropout, soft start, UVLO cycling, logic current and motor-disabled state need validated models or tests.',
    'Power factors 0.7/1/1.3 are sensitivity assumptions, NOT guaranteed LM5069 limits. Its 19..31 mV bound applies at VDS48 V/RPWR150 kOhm; 24 V/RPWR75 kOhm lists typical only.',
    'This quasi-static model neglects source sag, sense/connector drops, gate-loop dynamics and ringing. It charges all the way to ideal Vs and does not model PGD timing.',
    'Effective timer tolerance +/-10%, initial residual budget 0.3 V, capacitor leakage and discharge history require an actual component and timing validation.',
    'PSMN2R3-100SSE is a candidate only. Read Fig.3 hot SOA at Tmb125 C; 100 ms and DC curves do not certify a 197..296 ms pulse by energy or linear interpolation.',
    'Verify hot-short overshoot, gate clamps, unpowered VIN/OUT reverse backfeed, VIN-SENSE +/-0.3 V absolute limit and LM74700 interaction.',
    'PGD can be high while VIN is below about 5 V; PGD alone must not authorize ARM. LM5069-1 UVLO/power restoration is not a no-auto-restart latch for the motor.',
    'No CAD selection, fuse rating, purchase approval, SPICE result, physical test or power qualification is claimed.'
  ];
  return { status: 'STUDY_ONLY_OPEN', qualified: false, options: o, sources: SOURCES,
    limits, timers, cases, shortStress, openConditions };
}

function selfTest() {
  const results = [];
  function check(name, ok) { results.push({ name, pass: !!ok }); }
  function near(a, b, tolerance = 1e-8) { return Math.abs(a - b) <= tolerance * Math.max(1, Math.abs(a), Math.abs(b)); }
  function rejects(options) { try { run(options); return false; } catch { return true; } }
  const r = run();
  check('expected scenario count', r.cases.length === 810);
  check('ILIM minimum', near(r.limits.currentA.min, 0.0485 / 0.00505));
  check('ILIM nominal', near(r.limits.currentA.nominal, 11));
  check('ILIM maximum', near(r.limits.currentA.max, 0.0615 / 0.00495));
  check('circuit breaker maximum', near(r.limits.circuitBreakerA.max, 0.130 / 0.00495));
  check('1uF fast timer from zero', near(r.timers[0].faultFromZeroS.min, 0.0282));
  check('2.2uF slow timer from zero', near(r.timers[1].faultFromZeroS.max, 0.19739607843137255));
  check('residual timer reduces fastest allowance', r.timers[1].faultWithInitialBudgetMinS < r.timers[1].faultFromZeroS.min);
  check('insertion delay is distinct and longer', r.timers[1].insertionFromZeroS.min > r.timers[1].faultFromZeroS.max);
  const select = (rp, p, k = 0.7, uv = 4.1) => r.cases.find(x => x.powerResistorOhm === rp && x.loadW === p && x.voltageV === 28 && x.powerFactor === k && x.loadTurnOnV === uv);
  check('33k 8W stalls at UVLO', select(33000, 8).status === 'STALL_AT_LOAD_TURN_ON');
  check('47k 10W stalls at UVLO', select(47000, 10).status === 'STALL_AT_LOAD_TURN_ON');
  check('56k 10W conditionally finishes', select(56000, 10).startupS > 0);
  check('56k 12W stalls at UVLO', select(56000, 12).startupS === null);
  check('68k 12W conditionally finishes', select(68000, 12).startupS > 0);
  check('higher load extends startup', select(56000, 10).startupS > select(56000, 8).startupS);
  check('higher power factor shortens startup', select(56000, 10, 1.3).startupS < select(56000, 10, 1).startupS);
  check('56k 10W fails 2.2uF margin', !select(56000, 10).timerScreens[1].fitsInitialBudgetMin);
  check('56k 10W passes 3.3uF conditional margin', select(56000, 10).timerScreens[2].fitsInitialBudgetMin);
  for (const B of [0, Number.MIN_VALUE, 1e-18, 1e-12, 1e-9, 1e-6, 1e-3, 0.2, 9.9, 10, 20]) {
    const n = integrateStartup({ voltageV: 28, capacitanceF: 0.005, loadW: 0, loadTurnOnV: 4.1,
      currentLimitA: 10, powerInterceptW: 50, powerSlopeA: B });
    check('no-load analytic B=' + B, near(n.startupS, noLoadAnalytic(28, 0.005, 10, 50, B), 1e-11));
    check('no-load capacitor/FET energy B=' + B, near(n.fetEnergyJ, 1.96, 1e-9));
  }
  check('tiny positive B gives positive time', noLoadAnalytic(28, 0.005, 10, 50, 1e-9) > 0);
  check('tiny B continuously approaches constant-power limit', near(noLoadAnalytic(28, 0.005, 10, 50, 1e-12), noLoadAnalytic(28, 0.005, 10, 50, 0), 1e-12));
  check('TI constant-power equation12 regression', near(noLoadAnalytic(28, 0.005, 10, 50), 0.005 / 2 * (28 * 28 / 50 + 50 / 100)));
  check('energy conserved in all completing cases', r.cases.filter(x => x.startupS !== null).every(x => Math.abs(x.energyBalanceErrorJ) < 1e-7));
  const twice = run({ capacitanceF: 0.01, voltagesV: [28], loadsW: [10], loadTurnOnVoltagesV: [4.1], powerResistorsOhm: [56000], powerFactors: [0.7] }).cases[0];
  check('capacitance doubles time and energy', near(twice.startupS, 2 * select(56000, 10).startupS) && near(twice.fetEnergyJ, 2 * select(56000, 10).fetEnergyJ));
  const base = { voltageV: 28, capacitanceF: 0.005, loadW: 8, loadTurnOnV: 4.100001, currentLimitA: 10, powerInterceptW: 40 };
  check('non-grid UVLO discontinuity catches stall', integrateStartup(base).status === 'STALL_AT_LOAD_TURN_ON');
  const equal = { ...base, powerInterceptW: base.loadW / base.loadTurnOnV * (28 - base.loadTurnOnV) };
  check('zero charging margin cannot claim completion', integrateStartup(equal).status === 'STALL_AT_LOAD_TURN_ON');
  check('load delayed beyond supply becomes no-load', near(integrateStartup({ ...base, loadTurnOnV: 30 }).fetEnergyJ, 1.96));
  check('negative capacitance rejected', rejects({ capacitanceF: -1 }));
  check('zero UVLO rejected', rejects({ loadTurnOnVoltagesV: [0] }));
  check('earlier load must not improve startup', select(68000, 9, 0.7, 3).startupS === null || select(68000, 9, 0.7, 3).startupS >= select(68000, 9).startupS);
  check('56k 9W stalls in early 3V sensitivity', select(56000, 9, 0.7, 3).startupS === null);
  check('82k 9W completes in early 3V sensitivity', select(82000, 9, 0.7, 3).startupS > 0);
  check('invalid tolerance rejected', rejects({ senseTolerance: 1 }));
  check('negative load rejected', rejects({ loadsW: [-1] }));
  check('unknown override rejected', rejects({ qualified: true }));
  check('status cannot become qualified', !run({ loadsW: [0] }).qualified && r.openConditions.length >= 8);
  return { pass: results.every(x => x.pass), count: results.length, results };
}

module.exports = { DEFAULTS, IC, SOURCES, run, selfTest, integrateStartup, noLoadAnalytic, timerWindows };
if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.some(x => !['--self-test', '--strict'].includes(x))) {
    process.stderr.write('Usage: node check_hotswap.js [--self-test] [--strict]\n'); process.exitCode = 2;
  } else {
    const result = args.includes('--self-test') ? selfTest() : run();
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
    if (result.pass === false || (args.includes('--strict') && !run().qualified)) process.exitCode = 1;
  }
}
