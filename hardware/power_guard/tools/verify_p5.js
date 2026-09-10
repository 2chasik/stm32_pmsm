'use strict';

// Read-only provenance check; never invokes KiCad, SPICE, a shell, or hardware.
// Usage: node verify_p5.js [--repo PATH] [--overlay PATH]
// Also deliberately executes when required by the verify_input_stage.js entry point.
// Overlay files win over repository files; native reports are previously generated
// evidence, not new ERC runs. PASS is not circuit qualification or build readiness.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const GUARD = 'hardware/power_guard';
const EVIDENCE = `${GUARD}/P5_AUDIT_EVIDENCE.json`;
const P4 = `${GUARD}/P4_AUDIT_EVIDENCE.json`;
const ARCHIVE = `${GUARD}/archive/p4_baseline`;
const EXPECTED_IGNORED = [
  'footprint_filter', 'four_way_junction', 'simulation_model_issue', 'single_global_label'
];
const REQUIRED_PINS = [
  P4, `${GUARD}/power_guard.kicad_sch`,
  `${GUARD}/tools/verify_p5.js`, `${GUARD}/tools/verify_input_stage.js`,
  `${GUARD}/tools/validate_guard.js`, `${GUARD}/tools/p5_expected.json`,
  `${GUARD}/tools/check_slew_startup.js`, `${GUARD}/tools/check_input_thresholds.js`,
  `${GUARD}/tools/calculate_guard.js`, 'hardware/controller/tools/schematic_static.js'
];
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const digest = value => sha(JSON.stringify(value));
const isSha = value => typeof value === 'string' && /^[0-9a-f]{64}$/i.test(value);

function relativePath(value) {
  if (typeof value !== 'string' || !value || value.includes('\0') ||
      path.isAbsolute(value) || path.win32.isAbsolute(value) || value.includes(':')) {
    throw new Error(`Invalid repository-relative evidence path: ${JSON.stringify(value)}`);
  }
  const parts = value.replaceAll('\\', '/').split('/');
  if (parts.some(p => !p || p === '.' || p === '..')) {
    throw new Error(`Evidence path must be normalized and stay inside its root: ${value}`);
  }
  return parts.join('/');
}

function parseArgs(args) {
  const options = { repo: path.resolve(__dirname, '../../..'), overlay: null };
  const seen = new Set();
  for (let i = 0; i < args.length; i += 2) {
    const flag = args[i];
    if (!['--repo', '--overlay'].includes(flag) || seen.has(flag) ||
        !args[i + 1] || args[i + 1].startsWith('--')) {
      throw new Error('Usage: node verify_p5.js [--repo PATH] [--overlay PATH]');
    }
    seen.add(flag);
    options[flag.slice(2)] = path.resolve(args[i + 1]);
  }
  return options;
}

function run(options) {
  const checks = [];
  const errors = [];
  const result = {
    revision: 'P5-DRAFT', qualified: false, hardwareReady: false, projectReady: false,
    scope: 'Current-file hashes, archived P4 hashes, deterministic JavaScript tests, and stored native reports only; no new native execution, SPICE, or hardware validation.',
    repository: options.repo, overlay: options.overlay, evidence: EVIDENCE,
    checks, errors
  };
  const check = (name, pass, detail) => {
    const item = { name, pass: pass === true };
    if (detail !== undefined) item.detail = detail;
    checks.push(item);
    if (!item.pass) errors.push(detail === undefined ? name : `${name}: ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`);
    return item.pass;
  };
  const attempt = (name, fn) => {
    try { return fn(); }
    catch (error) { check(name, false, error.message); return undefined; }
  };
  const resolve = rel => {
    const safe = relativePath(rel);
    const roots = options.overlay ? [options.overlay, options.repo] : [options.repo];
    for (const root of roots) {
      const candidate = path.join(root, safe);
      if (!fs.existsSync(candidate)) continue;
      if (!fs.statSync(candidate).isFile()) throw new Error(`Expected a file: ${candidate}`);
      // Reject link/junction escapes as well as lexical ../ escapes.
      const realRoot = fs.realpathSync(root);
      const realFile = fs.realpathSync(candidate);
      const within = path.relative(realRoot, realFile);
      if (within === '..' || within.startsWith(`..${path.sep}`) || path.isAbsolute(within)) {
        throw new Error(`Evidence file resolves outside its root: ${candidate}`);
      }
      return candidate;
    }
    throw new Error(`Missing evidence/input file: ${safe}`);
  };
  const readJson = rel => JSON.parse(fs.readFileSync(resolve(rel), 'utf8').replace(/^\uFEFF/, ''));
  const finish = () => ({ ...result, status: errors.length ? 'FAIL' : 'PASS_PROVENANCE_ONLY_NOT_HARDWARE_READY', pass: errors.length === 0, checkCount: checks.length });
  const evidence = attempt('P5 evidence is readable JSON', () => readJson(EVIDENCE));
  if (!evidence) return finish();
  check('P5 revision is the unqualified draft', evidence.revision === 'P5-DRAFT' && evidence.qualified === false);
  check('P4 archive location is fixed', evidence.historicalP4Archive === ARCHIVE);

  const pinned = new Map();
  const verifyEntries = (entries, label, archivePrefix = '') => {
    if (!check(`${label} is a nonempty input list`, Array.isArray(entries) && entries.length > 0)) return;
    const seen = new Set();
    entries.forEach((entry, index) => attempt(`${label}[${index}] is valid and readable`, () => {
      const rel = relativePath(entry.path);
      const key = rel.toLowerCase();
      check(`${label} has no duplicate: ${rel}`, !seen.has(key));
      seen.add(key);
      if (!check(`${label} has a valid SHA-256: ${rel}`, isSha(entry.sha256))) return;
      const expected = entry.sha256.toLowerCase();
      const actual = sha(fs.readFileSync(resolve(archivePrefix + rel)));
      check(`${label} hash: ${rel}`, actual === expected, actual === expected ? undefined : { expected, actual });
      if (!archivePrefix) {
        if (pinned.has(key)) check(`Repeated current input hash is consistent: ${rel}`, pinned.get(key) === expected);
        pinned.set(key, expected);
      }
    }));
  };
  verifyEntries(evidence.inputs, 'P5 current inputs');
  verifyEntries(evidence.preservedInputs, 'Preserved current inputs');
  const p4 = attempt('Original P4 manifest is readable', () => readJson(P4));
  if (p4) {
    check('Original P4 evidence remains unqualified', p4.revision === 'P4-STUDY-NO-CAD-CHANGE' && p4.qualified === false);
    check('Original P4 inventory contains exactly 40 pinned inputs', Array.isArray(p4.inputs) && p4.inputs.length === 40);
    // P4 refers to the historical source tree, never to changed P5 current files.
    verifyEntries(p4.inputs, 'Archived P4 inputs', `${ARCHIVE}/`);
  }
  const native = evidence.native || {};
  const nativePaths = [native.ercPath, native.netlistPath];
  check('Native report paths are the P5 report pair',
    native.ercPath === `${GUARD}/verification/p5/native_erc.json` &&
    native.netlistPath === `${GUARD}/verification/p5/native_netlist.xml`);
  for (const rel of [...REQUIRED_PINS, ...nativePaths]) {
    attempt('Critical input path is valid', () => {
      const safe = relativePath(rel);
      check(`Critical current input is SHA-pinned: ${safe}`, pinned.has(safe.toLowerCase()));
    });
  }

  const erc = attempt('Stored native ERC report is readable', () => readJson(native.ercPath));
  if (erc) {
    const ignored = Array.isArray(erc.ignored_checks) ? erc.ignored_checks : [];
    result.nativeErc = { kicadVersion: erc.kicad_version, date: erc.date, ignoredChecks: ignored, includedSeverities: erc.included_severities };
    check('Only the four known ERC checks are ignored',
      Array.isArray(erc.ignored_checks) &&
      JSON.stringify(ignored.map(x => x.key).sort()) === JSON.stringify(EXPECTED_IGNORED));
    check('Native ERC includes errors, warnings, and exclusions',
      Array.isArray(erc.included_severities) &&
      JSON.stringify([...erc.included_severities].sort()) === JSON.stringify(['error', 'exclusion', 'warning']));
    check('Native ERC schema/source is the power guard schematic',
      erc.$schema === 'https://schemas.kicad.org/erc.v1.json' && erc.source === 'power_guard.kicad_sch');
    const sheets = Array.isArray(erc.sheets) ? erc.sheets : [];
    check('Native ERC has four distinct hierarchical sheets including root',
      sheets.length === 4 && sheets.some(x => x.path === '/') &&
      sheets.every(x => typeof x.path === 'string' && typeof x.uuid_path === 'string') &&
      new Set(sheets.map(x => x.path)).size === 4 && new Set(sheets.map(x => x.uuid_path)).size === 4);
    sheets.forEach((sheet, i) => check(`Native ERC sheet ${i}: no violations`, Array.isArray(sheet.violations) && sheet.violations.length === 0, sheet.path));
  }
  if (check('Regression records are nonempty', Array.isArray(evidence.regressions) && evidence.regressions.length > 0)) {
    const names = new Set();
    evidence.regressions.forEach((r, i) => {
      check(`Regression ${i} has a unique name`, typeof r.name === 'string' && r.name.length > 0 && !names.has(r.name));
      names.add(r.name);
      check(`Recorded regression exit: ${r.name}`, Number.isSafeInteger(r.exitCode) && Number.isSafeInteger(r.expectedExitCode) && r.exitCode === r.expectedExitCode,
        { actual: r.exitCode, expected: r.expectedExitCode });
    });
    result.regressions = { records: evidence.regressions, scope: 'Stored exit-code records, not subprocesses re-executed by this checker.' };
  }

  // Do not execute repository JavaScript if hashes/schema are already inconsistent.
  if (errors.length) {
    result.deterministicChecks = 'NOT_RUN: evidence/input preflight failed';
    return finish();
  }
  const calculations = evidence.calculations || {};
  for (const [name, file, reportField, testField, count] of [
    ['slew', 'check_slew_startup.js', 'slewReportSha256', 'slewSelfTestSha256', 45],
    ['threshold', 'check_input_thresholds.js', 'thresholdReportSha256', 'thresholdSelfTestSha256', 37]
  ]) {
    attempt(`${name} deterministic calculation and self-tests execute`, () => {
      const tool = require(resolve(`${GUARD}/tools/${file}`));
      const report = tool.run();
      const tests = tool.selfTest();
      const reportSha = digest(report), testSha = digest(tests);
      check(`${name} report digest matches evidence`, isSha(calculations[reportField]) && reportSha === calculations[reportField].toLowerCase(), reportSha);
      check(`${name} self-test digest matches evidence`, isSha(calculations[testField]) && testSha === calculations[testField].toLowerCase(), testSha);
      check(`${name} study is not qualified`, report.qualified === false);
      check(`${name} ${count} named self-tests pass`, tests.pass === true && tests.count === count && Array.isArray(tests.results) &&
        tests.results.length === count && tests.results.every(x => x.pass === true && typeof x.name === 'string'));
      result[`${name}Calculation`] = { reportSha256: reportSha, selfTestSha256: testSha, selfTestCount: tests.count, qualified: false };
    });
  }
  attempt('P5 current CAD and stored native netlist validation executes', () => {
    const guardDir = path.dirname(resolve(`${GUARD}/power_guard.kicad_sch`));
    const validator = require(resolve(`${GUARD}/tools/validate_guard.js`));
    const validation = validator.run(guardDir, true, { nativeXmlPath: resolve(native.netlistPath) });
    check('P5 validation passes without implying protection readiness', validation.revision === 'P5-DRAFT' && validation.qualified === false &&
      validation.pass === true && typeof validation.status === 'string' && validation.status.startsWith('PASS') &&
      Array.isArray(validation.errors) && validation.errors.length === 0, validation.errors);
    const cross = validation.nativeCrosscheck || {};
    check('Stored native netlist crosscheck was actually performed and passed', cross.performed === true &&
      typeof cross.status === 'string' && cross.status.startsWith('PASS') && Array.isArray(cross.errors) && cross.errors.length === 0, cross.errors);
    check('Unresolved engineering gates remain recorded', Array.isArray(validation.openGates) && validation.openGates.length > 0);
    result.validation = validation;
  });
  return finish();
}

function main(args = process.argv.slice(2)) {
  let result;
  try { result = run(parseArgs(args)); }
  catch (error) {
    result = { status: 'FAIL', revision: 'P5-DRAFT', pass: false, qualified: false, hardwareReady: false, projectReady: false, checkCount: 0, checks: [], errors: [error.message] };
  }
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  if (!result.pass) process.exitCode = 1;
  return result;
}

module.exports = { run, main, parseArgs };
main();
