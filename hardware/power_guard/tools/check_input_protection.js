#!/usr/bin/env node
'use strict';

// P6 read-only engineering screen. No native tools, network, writes, or hardware.
// Graph-derived thermal numbers and proposed cable/current envelopes are NOT
// guaranteed component limits or user-approved operating restrictions.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const DEFAULT_REPO = path.resolve(__dirname, '../../..');
const SOURCES = Object.freeze({
  smcj: 'https://www.vishay.com/docs/88394/smcj.pdf',
  smbj: 'https://www.vishay.com/docs/88392/smbj.pdf',
  compactSchottky: 'https://www.vishay.com/docs/89043/ss10p6.pdf',
  largerSchottky: 'https://www.st.com/resource/en/datasheet/stps30m60s.pdf',
  idealDiode: 'https://www.ti.com/lit/ds/symlink/lm74700-q1.pdf',
  hotswap: 'https://www.ti.com/lit/gpn/lm5069',
  q3: 'https://assets.nexperia.com/documents/data-sheet/PSMN4R8-100YSE.pdf',
  inputLayout: 'https://e2e.ti.com/support/power-management-group/power-management/f/power-management-forum/649943/lm5069-input-output-capacitor-and-diode'
});
const DEFAULTS = Object.freeze({
  busV: 28, reverseRawV: -24, q1RatingV: 60,
  layoutPositiveOvershootAllocationV: 2,
  inductancesH: [0.5e-6, 2e-6, 5e-6, 10e-6],
  currentsA: [6.285367965367965, 10, 15, 30],
  localClampInductanceH: 5e-9, commutationTimeS: 0.2e-6,
  negativePeakTargetV: 0.9, negativeDurationBoundaryV: 0.3,
  proposedLoopInductanceMaxH: 2e-6, proposedClampCurrentMaxA: 10,
  proposedFaultIntervalS: 10,
  mountingBaseTemperaturesC: [85, 100, 125],
  timerCapacitancesF: [100e-9, 47e-9, 33e-9, 22e-9],
  additionalTailAllocationS: 1e-3,
  graphThermalSensitivityFactor: 1.2,
  targetJunctionMarginC: 10
});
const TVS = Object.freeze([
  { mpn: 'SMBJ28A-E3/52', package: 'SMB/DO-214AA', standoffV: 28, breakdownV: [31.1, 34.4],
    maximumClampAtRatedPulseV: 45.4, ratedPulseA: 13.2, ratedPulsePowerW: 600 },
  { mpn: 'SMCJ28A-E3/57T', package: 'SMC/DO-214AB', standoffV: 28, breakdownV: [31.1, 34.4],
    maximumClampAtRatedPulseV: 45.4, ratedPulseA: 33, ratedPulsePowerW: 1500 }
]);
const SCHOTTKY = Object.freeze([
  { mpn: 'SS10P6-M3/86A', package: 'SMPC/TO-277A', ratedReverseV: 60,
    vfMaxV: 0.67, vfHotMaxV: 0.63, vfTestCurrentA: 10, vfTestPulseS: 300e-6,
    vfTestDuty: 0.01, testTemperaturesC: [25, 125], pinContract: 'Both small anode terminals (1 and 2) to PGND; large K terminal to MOTOR_BUS. Footprint numbering must be checked.' },
  { mpn: 'STPS30M60SG-TR', package: 'D2PAK', ratedReverseV: 60,
    vfMaxV: 0.590, vfHotMaxV: 0.535, vfTestCurrentA: 30, vfTestPulseS: 380e-6,
    vfTestDuty: 0.02, testTemperaturesC: [25, 125], pinContract: 'Single diode with terminals 1 and 3 shorted to PGND; 2/tab K to MOTOR_BUS. Not a dual-diode current-sharing assumption.' }
]);

// Nexperia Fig.5 SINGLE SHOT, not repetitive-duty curves. Estimated from PDF
// vector coordinates and independently rendered visually; SHA pinned below.
// Plot x=93.6..501.6 corresponds 1e-6..1 s; y=233.069..393.069, 1..0.001 K/W.
// Z=10^((233.069-y)/(160/3)). Curve points are illustrative, not guaranteed max.
const ZTH_GRAPH = Object.freeze([
  [1e-6, 0.003555291], [1e-5, 0.014159980], [1e-4, 0.039753471],
  [1e-3, 0.133967693], [1e-2, 0.394570872], [0.1, 0.509917628], [1, 0.509917628]
]);
const Q3_PDF_SHA256 = '16a556f76f317f5f65e29ea4c2aad0985d8e9343e7a5d4e59d6a5aefdcac7af9';
const positive = (x, name) => { if (!Number.isFinite(x) || x <= 0) throw new RangeError(`${name} must be finite and positive`); };
function parameters(overrides = {}) {
  for (const k of Object.keys(overrides)) if (!(k in DEFAULTS)) throw new Error('Unknown option: ' + k);
  const o = { ...DEFAULTS, ...overrides };
  for (const [k, value] of Object.entries(o)) {
    if (Array.isArray(value)) {
      if (!value.length) throw new RangeError(k + ' cannot be empty');
      o[k] = [...value];
      value.forEach(x => positive(x, k));
    } else if (k === 'reverseRawV') {
      if (!Number.isFinite(value) || value >= 0) throw new RangeError('reverseRawV must be negative');
    } else positive(value, k);
  }
  if (o.negativePeakTargetV >= 1 || o.negativeDurationBoundaryV !== 0.3) throw new RangeError('OUT boundaries may not be weakened');
  if (o.graphThermalSensitivityFactor < 1) throw new RangeError('Thermal sensitivity factor must be >=1');
  if (o.targetJunctionMarginC >= 175) throw new RangeError('Invalid junction margin');
  return o;
}
function zthGraph(timeS) {
  positive(timeS, 'timeS');
  if (timeS < ZTH_GRAPH[0][0] || timeS > ZTH_GRAPH.at(-1)[0]) throw new RangeError('No extrapolation outside digitized thermal graph');
  for (let i = 1; i < ZTH_GRAPH.length; i++) {
    const [t1, z1] = ZTH_GRAPH[i - 1], [t2, z2] = ZTH_GRAPH[i];
    if (timeS <= t2) return Math.exp(Math.log(z1) + Math.log(timeS / t1) / Math.log(t2 / t1) * Math.log(z2 / z1));
  }
  throw new Error('Thermal graph interval not found');
}
function cableCase(inductanceH, currentA, boundaryV = 0.3) {
  positive(inductanceH, 'inductanceH'); positive(currentA, 'currentA'); positive(boundaryV, 'boundaryV');
  return { inductanceH, currentA, storedInductiveEnergyJ: 0.5 * inductanceH * currentA ** 2,
    negativeBeyondBoundaryDurationUpperS: inductanceH * currentA / boundaryV };
}
function sourceFedTvs(inductanceH, currentA, sourceV, constantClampV) {
  positive(inductanceH, 'inductanceH'); positive(currentA, 'currentA');
  positive(sourceV, 'sourceV'); positive(constantClampV, 'constantClampV');
  if (constantClampV <= sourceV) throw new RangeError('Finite inductor decay requires clamp > continuing source');
  return { decayS: inductanceH * currentA / (constantClampV - sourceV),
    energyJ: 0.5 * inductanceH * currentA ** 2 * constantClampV / (constantClampV - sourceV),
    warning: 'Ideal constant-source/constant-clamp model only. VBR is not a complete dynamic TVS I-V waveform.' };
}
function inspectBasis(model) {
  const expected = {
    Q1: ['CSD18540Q5B', { 1: 'PSU_POS_FUSED', 2: 'PSU_POS_FUSED', 3: 'PSU_POS_FUSED', 4: 'ISO_GATE', 5: 'INPUT_X' }],
    Q3: ['PSMN4R8-100YSE', { 1: 'MOTOR_BUS', 2: 'MOTOR_BUS', 3: 'MOTOR_BUS', 4: 'HS_GATE', 5: 'HS_SENSE' }],
    U1: ['LM74700QDBVRQ1', { 2: 'PGND', 3: 'PSU_POS_FUSED', 4: 'INPUT_X' }],
    U6: ['LM5069MM-1/NOPB', { 1: 'HS_SENSE', 2: 'INPUT_X', 5: 'PGND', 6: 'HS_TIMER', 9: 'MOTOR_BUS', 10: 'HS_GATE' }],
    R30: ['5mR 1% 2W TBD', { 1: 'INPUT_X', 2: 'HS_SENSE' }],
    R31: ['82k 1%', { 1: 'HS_PWR', 2: 'PGND' }],
    C30: ['100nF C0G 50V', { 1: 'HS_TIMER', 2: 'PGND' }],
    C31: ['330nF X7R 100V', { 1: 'SLEW_CAP', 2: 'PGND' }],
    D4: ['INPUT_X_TVS_TBD', { 1: 'INPUT_X', 2: 'PGND' }],
    D5: ['BUS_NEG_CLAMP_TBD', { 1: 'MOTOR_BUS', 2: 'PGND' }]
  };
  const errors = [...model.errors];
  for (const [r, [value, pins]] of Object.entries(expected)) {
    const c = model.components.get(r);
    if (!c || c.value !== value) errors.push(`P5 basis value changed: ${r}`);
    for (const [number, net] of Object.entries(pins)) if (c?.pins.find(p => p.number === number)?.net !== net) errors.push(`P5 basis pin changed: ${r}.${number}`);
  }
  return { pass: errors.length === 0, errors, expectedRevision: 'P5-DRAFT', note: 'Intentional future CAD changes require this study to be rebased, not ignored.' };
}
function run(overrides = {}, repo = DEFAULT_REPO) {
  const o = parameters(overrides), root = path.resolve(repo);
  const staticPath = path.join(root, 'hardware/controller/tools/schematic_static.js');
  const slewPath = path.join(root, 'hardware/power_guard/tools/check_slew_startup.js');
  const model = require(staticPath).analyze(path.join(root, 'hardware/power_guard'), 'power_guard.kicad_sch');
  const basis = inspectBasis(model);
  if (!basis.pass) throw new Error('P5 basis mismatch: ' + basis.errors.join('; '));
  const slew = require(slewPath);
  const p5 = slew.run({ voltagesV: [o.busV] });
  const short = p5.shortStress[0];
  const startup = p5.cases.filter(x => x.loadW === 9 && x.loadTurnOnV === 3);
  const peakPowerW = Math.max(...startup.map(x => x.peakFetPowerW));
  const timerComparison = o.timerCapacitancesF.map(c => {
    const r = slew.run({ voltagesV: [o.busV], loadsW: [9], loadTurnOnVoltagesV: [3], timerCapacitanceF: c });
    const charge = r.shortStress[0].faultChargeWindowS, total = charge + o.additionalTailAllocationS;
    const z = zthGraph(total);
    return { timerF: c, earliestChargeWithResidualS: r.timer.faultWithInitialBudgetMinS,
      chargeWindowMaxS: charge, totalWithAssumedTailS: total, assumedTailS: o.additionalTailAllocationS,
      chargeWindowRectangularEnergyJ: short.sensitivityUpperPowerW * charge,
      graphSingleShotKPerW: z, sensitivityThermalKPerW: z * o.graphThermalSensitivityFactor,
      maximumFixedBaseForChosenMarginInSensitivityC: 175 - o.targetJunctionMarginC - short.sensitivityUpperPowerW * z * o.graphThermalSensitivityFactor,
      temperatures: o.mountingBaseTemperaturesC.map(t => ({ mountingBaseC: t,
        graphEstimatedJunctionC: t + short.sensitivityUpperPowerW * z,
        sensitivityJunctionC: t + short.sensitivityUpperPowerW * z * o.graphThermalSensitivityFactor,
        below175MinusChosenMarginInSensitivity: t + short.sensitivityUpperPowerW * z * o.graphThermalSensitivityFactor <= 175 - o.targetJunctionMarginC })),
      qualified: false, note: 'Constant short power sensitivity + allotted tail; excludes initial hot-short overshoot, prior pulse history and actual loop dynamics. Fig.5 digitization is not a guaranteed thermal model.' };
  });
  const sourcePins = [staticPath, slewPath, path.join(root, 'hardware/power_guard/tools/check_hotswap.js'),
    ...model.sheets.map(s => s.file)].map(file => ({ path: path.relative(root, file).replaceAll('\\', '/'), sha256: crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex') }));
  return {
    status: 'P6_PROTECTION_SCREEN_OPEN', qualified: false, hardwareReady: false, manufacturingReady: false,
    sources: SOURCES, sourceInputs: sourcePins, p5Basis: basis, options: o,
    selection: {
      d4: 'SMCJ28A-E3/57T preferred conditional input-transient prototype candidate; SMBJ28A comparison is smaller. Neither qualifies simultaneous reverse hot-plug plus maximum clamp.',
      d5: 'SS10P6-M3/86A first compact candidate ONLY if actual clamp peak <=10 A and negative waveform fits OUT limits; STPS30M60SG-TR fallback for a justified <=30 A envelope, not automatic upsizing.',
      q1: 'Keep existing 60 V part during this review. Static reverse connection and normal-polarity fault are separate cases. Combined powered reverse transient remains OPEN, not silently excluded from the user requirement.',
      q3: 'Keep device candidate; 100 nF timer does not close 125 C thermal screen. Evaluate shorter timer/temperature limit after actual shutdown and nuisance-trip timing are known.',
      price: 'Unit and PCBA prices not verified; no purchase or affordability guarantee.'
    },
    tvs: TVS.map(t => ({ ...t, testCondition: '25 C, specified 10/1000 us pulse; thermal derating and faster dynamic clamp need verification',
      normalPolarityRawZeroStressV: t.maximumClampAtRatedPulseV + o.layoutPositiveOvershootAllocationV,
      normalPolarityRawZeroMarginToQ1V: o.q1RatingV - t.maximumClampAtRatedPulseV - o.layoutPositiveOvershootAllocationV,
      combinedReverseStressV: t.maximumClampAtRatedPulseV + o.layoutPositiveOvershootAllocationV - o.reverseRawV,
      combinedReverseMarginToQ1V: o.q1RatingV - (t.maximumClampAtRatedPulseV + o.layoutPositiveOvershootAllocationV - o.reverseRawV),
      combinedReverseMarginToLm74700Recommended70V: 70 - (t.maximumClampAtRatedPulseV + o.layoutPositiveOvershootAllocationV - o.reverseRawV),
      actualHotClampGuaranteedV: null,
      warning: 'Do not apply VBR temperature coefficient as a guaranteed coefficient of VC or linearly interpolate rated clamp to fabricate a lower guaranteed voltage.' })),
    reverseWindow: { staticBusRetainedStressV: o.busV - o.reverseRawV,
      staticBusRetainedMarginToQ1V: o.q1RatingV - (o.busV - o.reverseRawV),
      q1MaximumInputXWithNoMarginV: o.q1RatingV + o.reverseRawV,
      lm74700RecommendedMaximumInputXWithNoMarginV: 70 + o.reverseRawV,
      lm74700AbsoluteMaximumInputXWithNoMarginV: 75 + o.reverseRawV,
      note: 'Bus-to-input body-diode drop omitted conservatively. These are pin differences, not input-to-ground ratings; static reverse survival does not qualify hot reversal.' },
    schottky: SCHOTTKY.map(d => {
      const slewAperS = d.vfTestCurrentA / o.commutationTimeS;
      return { ...d, calculatedLocalSpikeV: o.localClampInductanceH * slewAperS,
        negativePeakMagnitudeAt25CTestPointV: d.vfMaxV + o.localClampInductanceH * slewAperS,
        maximumLocalInductanceForChosenNegativeTargetH: (o.negativePeakTargetV - d.vfMaxV) / slewAperS,
        continuousNegativeBoundaryMetAtTestPoint: d.vfMaxV <= 0.3,
        wholeTemperatureClampGuaranteed: false, qualified: false };
    }),
    cableSensitivity: o.inductancesH.flatMap(l => o.currentsA.map(i => cableCase(l, i, o.negativeDurationBoundaryV))),
    proposedBenchEnvelope: { userApproved: false, measured: false, loopInductanceMaxH: o.proposedLoopInductanceMaxH,
      clampConductionPeakMaxA: o.proposedClampCurrentMaxA, minimumTimeBetweenFaultsS: o.proposedFaultIntervalS,
      ...cableCase(o.proposedLoopInductanceMaxH, o.proposedClampCurrentMaxA, o.negativeDurationBoundaryV),
      scope: 'Proposed paired short bench wiring for an isolated inductive turnoff screen, not motor phase current, current limiting, cable length conversion, or a guaranteed hard-short envelope.',
      warning: '1/2 LI^2 is cable energy only. Source-fed TVS pulse energy may exceed it; real bus capacitors and other axes can feed a short. Do not execute a powered reverse/hard-short test from this study alone.' },
    sourceFedTvsExample: sourceFedTvs(o.proposedLoopInductanceMaxH, o.proposedClampCurrentMaxA, o.busV, 31.1),
    fastShortWarning: { maximumBreakerThresholdOverMinimumSenseA: 0.130 / (0.005 * 0.99),
      illustrativeAdditionalCurrentDuring1p2usA: o.busV * 1.2e-6 / o.proposedLoopInductanceMaxH,
      guaranteedPeakA: null,
      note: 'LM5069 breaker threshold 80..130 mV is not the current-limit 48.5..61.5 mV. Its 1.2 us response uses a 0->150 mV step and no gate load. Actual initial peak and gate fall can exceed a proposed 10 A or 30 A diode envelope; do not infer a guaranteed peak from this illustration.' },
    startup: { loadBudgetW: 9, actualMaximumLoadVerified: false, capacitanceBudgetF: p5.options.bulkCapacitanceF,
      minimumRampS: Math.min(...startup.map(x => x.prescribedRampS)), maximumRampS: Math.max(...startup.map(x => x.prescribedRampS)),
      minimumFetEnergyJ: Math.min(...startup.map(x => x.fetEnergyJ)), maximumFetEnergyJ: Math.max(...startup.map(x => x.fetEnergyJ)),
      peakPowerW, peakPassCurrentA: Math.max(...startup.map(x => x.peakPassCurrentA)),
      constantBaseThermalUpperRiseC: peakPowerW * 0.51,
      maximumConstantBaseForChosenJunctionMarginC: 175 - o.targetJunctionMarginC - peakPowerW * 0.51,
      graphDcScreenPoint: { vdsV: 28, currentA: 3.5, temperatureC: 125, provenance: 'P5 inside-graph estimate, visually rechecked in P6; not a guaranteed minimum or standalone thermal acceptance.' },
      note: 'Ppeak * maximum Rth(j-mb) bounds a nonnegative power waveform only with a fixed mounting-base temperature and no extra prior junction heating. No assumption that free-air/PCB temperature equals fixed Tmb.' },
    short: { ...short, busCapEnergyJ: 0.5 * p5.options.bulkCapacitanceF * o.busV ** 2,
      warning: '1.579 J / 8.973 ms at baseline are only the limiter TIMER rectangle, not full hot-short energy, initial overshoot, gate-discharge tail, or charged bus-capacitor discharge.' },
    thermalEvidence: { officialPdfSha256: Q3_PDF_SHA256, curve: 'Fig.5 single-shot', points: ZTH_GRAPH,
      estimateOnly: true, interpretationGate: 'P5 Fig.3 permissive point and the Fig.5 thermal screen do not jointly close the 125 C hot-short claim. Do not claim a manufacturer error or qualification from either plot alone.' },
    timerComparison,
    hardGates: [
      'Actual clamp-current peak and source/output loop L/R, source transients and temperature are not measured.',
      'Simultaneous powered reverse and TVS maximum clamp fails the present 60 V Q1 inequality; higher Q1 rating alone must also respect LM74700 differential ratings.',
      'SS10P6 10 A VF maximum is not a 30 A VF guarantee; IFSM survival is not an OUT-pin voltage-clamp guarantee.',
      'Q3 125 C hot-short, initial overcurrent, timer tail, gate loop and nuisance-trip timing require resolution before input-module manufacture.',
      'The 9 W/5 mF and C31 effective capacitance assumptions remain planning allocations. A motor-controller PCB synchronization may proceed without asserting external power-module readiness.'
    ]
  };
}

function selfTest(repo = DEFAULT_REPO) {
  const r = run({}, repo), results = [];
  const check = (name, pass) => results.push({ name, pass: !!pass });
  const near = (a, b, tol = 1e-6) => Math.abs(a - b) < tol;
  const rejects = fn => { try { fn(); return false; } catch { return true; } };
  const t = f => r.timerComparison.find(x => Math.abs(x.timerF - f) < 1e-15);
  check('P5 CAD values and pins are actually inspected', r.p5Basis.pass && r.sourceInputs.length >= 7);
  check('Static reverse is 52 V, not 28 V', near(r.reverseWindow.staticBusRetainedStressV, 52));
  check('60 V Q1 reverse clamp window is only 36 V before margin', near(r.reverseWindow.q1MaximumInputXWithNoMarginV, 36));
  check('Same maximum clamp voltage for SMBJ and SMCJ does not imply same pulse current', r.tvs[0].maximumClampAtRatedPulseV === r.tvs[1].maximumClampAtRatedPulseV && r.tvs[0].ratedPulseA < r.tvs[1].ratedPulseA);
  check('Combined reverse fails both 60 V Q1 and recommended LM74700 window with 2 V layout allocation', r.tvs.every(x => x.combinedReverseMarginToQ1V < 0 && x.combinedReverseMarginToLm74700Recommended70V < 0));
  check('Normal polarity raw=0 voltage screen differs from reversed source', r.tvs.every(x => x.normalPolarityRawZeroMarginToQ1V > 0));
  check('No hot TVS clamp guarantee fabricated', r.tvs.every(x => x.actualHotClampGuaranteedV === null));
  check('Compact VF test is 10 A and 300 us', r.schottky[0].vfTestCurrentA === 10 && r.schottky[0].vfTestPulseS === 300e-6);
  check('Compact 5 nH/0.2 us commutation gives 0.92 V, no false chosen-target pass', near(r.schottky[0].negativePeakMagnitudeAt25CTestPointV, 0.92) && r.schottky[0].negativePeakMagnitudeAt25CTestPointV > r.options.negativePeakTargetV);
  check('Bigger diode alone does not fix faster 30 A loop commutation', r.schottky[1].negativePeakMagnitudeAt25CTestPointV > 1);
  check('Neither Schottky meets continuous -0.3 V by its high-current VF', r.schottky.every(x => !x.continuousNegativeBoundaryMetAtTestPoint));
  check('Cable energy 2 uH/10 A is 0.1 mJ', near(cableCase(2e-6, 10).storedInductiveEnergyJ, 0.0001, 1e-12));
  check('Negative interval bound 2 uH/10 A/0.3 V is 66.67 us', near(cableCase(2e-6, 10).negativeBeyondBoundaryDurationUpperS, 66.6666666667e-6, 1e-12));
  check('Cable energy scales with current squared', near(cableCase(2e-6, 30).storedInductiveEnergyJ / cableCase(2e-6, 10).storedInductiveEnergyJ, 9));
  check('Source-fed TVS energy exceeds isolated cable energy', r.sourceFedTvsExample.energyJ > r.proposedBenchEnvelope.storedInductiveEnergyJ);
  check('LM5069 breaker threshold is not a guaranteed 10 A peak', r.fastShortWarning.maximumBreakerThresholdOverMinimumSenseA > 26 && r.fastShortWarning.guaranteedPeakA === null);
  check('5 mF charged to 28 V stores 1.96 J independently of FET timer', near(r.short.busCapEnergyJ, 1.96));
  check('Baseline TIMER rectangle remains 1.579 J, not whole fault', near(r.short.timers[0].rectangularChargeWindowEnergyJ, 1.579081620915));
  check('Startup maximum stays 85.4167 W', near(r.startup.peakPowerW, 85.4166666667));
  check('Startup fixed-base thermal bound is 43.5625 C', near(r.startup.constantBaseThermalUpperRiseC, 43.5625));
  check('Single-shot graph reads about 0.395 K/W at 10 ms', near(zthGraph(0.01), 0.394570872));
  check('100 nF 125 C hot-short graph estimate exceeds Tjmax', t(100e-9).temperatures.find(x => x.mountingBaseC === 125).graphEstimatedJunctionC > 175);
  check('Shorter timer reduces screen temperature, not declared qualification', t(22e-9).temperatures[0].sensitivityJunctionC < t(100e-9).temperatures[0].sensitivityJunctionC && t(22e-9).qualified === false);
  check('Bench cable/current envelope is proposed, not a user fact', r.proposedBenchEnvelope.userApproved === false && r.proposedBenchEnvelope.measured === false);
  check('Negative current rejected', rejects(() => cableCase(1e-6, -1)));
  check('Zero inductance rejected', rejects(() => cableCase(0, 1)));
  check('Out-of-range thermal time cannot silently extrapolate', rejects(() => zthGraph(2)));
  check('NaN rejected', rejects(() => parameters({ busV: NaN })));
  check('Empty sensitivity set rejected', rejects(() => parameters({ currentsA: [] })));
  check('Unknown/qualification option rejected', rejects(() => parameters({ qualified: true })));
  check('Positive reverse source rejected', rejects(() => parameters({ reverseRawV: 24 })));
  check('OUT negative absolute limit cannot be weakened', rejects(() => parameters({ negativePeakTargetV: 1.2 })));
  check('TVS clamp at or below source cannot get a finite-decay result', rejects(() => sourceFedTvs(2e-6, 10, 28, 28)));
  check('No readiness claim follows calculations', !r.qualified && !r.hardwareReady && !r.manufacturingReady);
  return { pass: results.every(x => x.pass), count: results.length, results, qualified: false, scope: 'Software model regression only' };
}
module.exports = { DEFAULTS, SOURCES, TVS, SCHOTTKY, ZTH_GRAPH, parameters, cableCase, sourceFedTvs, zthGraph, inspectBasis, run, selfTest };
if (require.main === module) {
  try {
    const args = process.argv.slice(2); let repo = DEFAULT_REPO, tests = false, strict = false;
    for (let i = 0; i < args.length; i++) {
      if (args[i] === '--repo' && args[i + 1]) repo = path.resolve(args[++i]);
      else if (args[i] === '--self-test') tests = true;
      else if (args[i] === '--strict') strict = true;
      else throw new Error('Usage: node check_input_protection.js [--repo PATH] [--self-test] [--strict]');
    }
    const result = tests ? selfTest(repo) : run({}, repo);
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
    if (result.pass === false || (strict && result.qualified !== true)) process.exitCode = 1;
  } catch (error) {
    process.stdout.write(JSON.stringify({ status: 'FAIL', qualified: false, errors: [error.message] }, null, 2) + '\n');
    process.exitCode = 1;
  }
}
