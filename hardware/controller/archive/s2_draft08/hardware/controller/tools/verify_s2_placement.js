// Read-only S2 review-copy provenance and placement checks. Does not run KiCad,
// modify CAD, apply routing rules, or approve fabrication/physical operation.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { parse, children } = require('./schematic_static.js');
const root = path.resolve(__dirname, '../../..');
const base = 'hardware/controller/verification/s2/';
const controller = 'hardware/controller/';
const sourceBoard = controller + 'stm32G474.kicad_pcb';
const sourceProject = controller + 'stm32G474.kicad_pro';
let candidateFolder = 'candidate';
let candidateBoard = base + candidateFolder + '/stm32G474.kicad_pcb';
let candidateProject = base + candidateFolder + '/stm32G474.kicad_pro';
const full = p => path.join(root, p);
const sha = p => crypto.createHash('sha256').update(fs.readFileSync(full(p))).digest('hex');
const read = p => JSON.parse(fs.readFileSync(full(p), 'utf8').replace(/^\uFEFF/, ''));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const validPath = p => typeof p === 'string' && !path.isAbsolute(p) && !/[\\:]/.test(p)
  && !p.split('/').some(x => !x || x === '.' || x === '..');
let checks = 0, remaining = null;
const errors = [], check = (ok, message) => { checks++; if (!ok) errors.push(message); };
const requirePath = p => { if (!validPath(p)) throw Error('Invalid repository-relative path: ' + p); return p; };
const requirePinned = (names, p) => { requirePath(p); check(names.has(p), 'Required input pinned: ' + p); };
const footprintRef = a => children(a, 'property').find(p => p[1] === 'Reference')?.[2];
function padOwners(ast) {
  const owners = new Map();
  for (const f of children(ast, 'footprint')) for (const p of children(f, 'pad')) {
    const uuid = children(p, 'uuid')[0]?.[1];
    if (uuid) { if (owners.has(uuid)) throw Error('Duplicate pad UUID: ' + uuid); owners.set(uuid, footprintRef(f)); }
  }
  return owners;
}
function countTypes(violations) {
  const counts = {};
  for (const v of violations) counts[v.type] = (counts[v.type] || 0) + 1;
  return counts;
}
function libraryRoot() {
  return [process.env.KICAD10_FOOTPRINT_DIR, 'C:/Program Files/KiCad/10.0/share/kicad/footprints',
    'D:/Program Files/KiCad/10.0/share/kicad/footprints'].find(p => p && fs.existsSync(p));
}
try {
  const e = read(base + 'S2_AUDIT_EVIDENCE.json');
  candidateFolder=e.candidate.folder || 'candidate';
  if(!/^candidate(?:\d{2})?$/.test(candidateFolder))throw Error('Unsupported review folder');
  candidateBoard=base+candidateFolder+'/stm32G474.kicad_pcb';
  candidateProject=base+candidateFolder+'/stm32G474.kicad_pro';
  const implementation=e.implementation || null;
  check(e.schemaVersion === 1 && e.revision === 'S2-PLACEMENT-REVIEW', 'S2 review evidence schema');
  for (const field of ['qualified', 'placementReady', 'routingReady', 'fabricationReady'])
    check(e[field] === false, 'Unfinished review scope remains explicit: ' + field);
  check(Array.isArray(e.limitations) && e.limitations.length > 0, 'Nonempty remaining limitations');
  check(Array.isArray(e.inputs) && e.inputs.length > 0, 'Nonempty SHA-pinned evidence inputs');
  const names = new Set();
  for (const f of e.inputs) {
    requirePath(f.path);
    if (names.has(f.path) || !/^[0-9a-f]{64}$/.test(f.sha256)) throw Error('Duplicate path or invalid SHA: ' + f.path);
    names.add(f.path);
    check(sha(f.path) === f.sha256, 'Changed after S2 audit: ' + f.path);
  }
  const reportPaths = { constraints: base + 'constraints.json', transform: base + 'transform.json',
    drc: base + 'native_drc.json', drcRun: base + 'run_records/drc.json', plan: base + 'placement_plan.json' };
  for (const [key, p] of Object.entries(reportPaths)) {
    check(e.reports[key] === p, 'Canonical S2 report path: ' + key); requirePinned(names, p);
  }
  check(e.source.boardPath === sourceBoard && e.source.projectPath === sourceProject, 'P7 source paths');
  check(e.candidate.boardPath === candidateBoard && e.candidate.projectPath === candidateProject, 'Separate S2 review-copy paths');
  for (const p of [sourceBoard, sourceProject, candidateBoard, candidateProject, controller + 'tools/verify_s2_placement.js',
    controller + 'tools/verify_pre_pcb.js', controller + 'tools/verify_motor_solder.js',
    controller + 'tools/check_pcb_constraints.js', controller + 'tools/schematic_static.js',
    controller + 'mechanical/pcb_outline_rev_b_rotated.dxf']) requirePinned(names, p);
  const p7Path = controller + 'verification/p7/P7_AUDIT_EVIDENCE.json';
  const p7 = read(p7Path), p7Inputs = new Map(p7.inputs.map(f => [f.path, f.sha256]));
  requirePinned(names, p7Path);
  const boardSha = sha(candidateBoard), originalSha = sha(sourceBoard), projectSha = sha(sourceProject);
  check(originalSha === p7Inputs.get(sourceBoard) && originalSha === e.source.boardSha256, 'Original PCB remains byte-identical to P7');
  check(projectSha === p7Inputs.get(sourceProject) && projectSha === e.source.projectSha256, 'Original project remains byte-identical to P7');
  check(boardSha === e.candidate.boardSha256, 'Review PCB matches S2 evidence hash');
  check(boardSha !== originalSha, 'Review placement is distinct from preserved P7 source');
  check(sha(candidateProject) === projectSha, 'Review project is a byte-identical copy; no rule or ignore changes');
  // Native parity was run against copied sheets/libraries. Check those bytes
  // against both the source files and the immutable P7 input record.
  const copiedFiles = ['stm32G474.kicad_sch', 'interfaces.kicad_sch', 'power_input.kicad_sch',
    'power_stage.kicad_sch', 'usb_service.kicad_sch', 'MotorDriver_Custom.kicad_sym', 'fp-lib-table', 'sym-lib-table'];
  const localLibrary = controller + 'MotorDriver_Footprints.pretty/';
  for (const f of fs.readdirSync(full(localLibrary)).filter(f => f.endsWith('.kicad_mod')))
    copiedFiles.push('MotorDriver_Footprints.pretty/' + f);
  for (const file of copiedFiles) {
    const original = controller + file, copy = base + candidateFolder + '/' + file;
    requirePinned(names, original); requirePinned(names, copy);
    check(sha(original) === p7Inputs.get(original), 'Source schematic/library remains P7: ' + file);
    const permitted=implementation && (file.endsWith('.kicad_sch')||file==='MotorDriver_Footprints.pretty/CSD18540Q5B_DNK.kicad_mod');
    if(!permitted)check(sha(copy) === sha(original), 'Native review input is a byte-identical source copy: ' + file);
  }
  if(implementation){
    for(const p of [implementation.previousBoard,implementation.fetBaselineBoard,implementation.fetReport,
      implementation.swdReport,implementation.placementSourceBoard,implementation.deltaReport,
      controller+'tools/s2_revision_contract.js',controller+'tools/correct_fet_land_pattern.py',
      controller+'tools/replace_swd_with_solder_holes.py'])requirePinned(names,p);
    check(sha(implementation.previousBoard)===implementation.previousBoardSha256,'Archived preceding revision hash');
    const contract=require('./s2_revision_contract.js').audit({sourceDir:full(controller),
      candidateDir:full(base+candidateFolder),previousBoard:full(implementation.previousBoard),
      candidateBoard:full(candidateBoard),fetBaselineBoard:full(implementation.fetBaselineBoard)});
    const recordedDelta=read(implementation.deltaReport);
    check(contract.pass&&recordedDelta.pass&&same(contract,recordedDelta),'Only authorized J1/FET implementation and placement changes');
    // Each native transform captures original UUID/net preservation. Its output
    // is pinned and then checked again against the final moved pad contracts.
    const fet=read(implementation.fetReport),swd=read(implementation.swdReport);
    check(fet.sourceSha256===implementation.previousBoardSha256&&fet.outputSha256===sha(implementation.fetBaselineBoard),
      'FET correction links preceding revision to preserved geometry baseline');
    check(swd.sourceSha256===sha(implementation.fetBaselineBoard)
      && swd.outputSha256===sha(implementation.placementSourceBoard),'SWD transform binds the corrected FET and placement inputs');
    const swdLibrary=base+candidateFolder+'/MotorDriver_Footprints.pretty/SWD_SolderHoles_1x05_P2.54mm_D1.0mm_Pad2.0mm.kicad_mod';
    requirePinned(names,swdLibrary);
    check(swd.librarySha256===sha(swdLibrary),'Final SWD library matches the transform');
  }
  const m = require('./check_pcb_constraints.js');
  // A missing option preserves the S2-05/P7 F.Cu expectation. Backside solder
  // pads require an explicit evidence contract; never infer it from the PCB.
  const expectedJ2Layer = e.candidate.expectedJ2Layer === undefined ? 'F.Cu' : e.candidate.expectedJ2Layer;
  check(['F.Cu', 'B.Cu'].includes(expectedJ2Layer), 'Explicit supported J2 face contract');
  const r = m.run(full(controller), { board: full(candidateBoard), schematicDir:full(base+candidateFolder),libraryRoot: libraryRoot(), expectedJ2Layer });
  const recorded = read(e.reports.constraints), transform = read(e.reports.transform), plan = read(e.reports.plan);
  check(r.syncPassed && r.mechanicalDatumPassed && !r.schematicStaticErrors.length, 'Actual review topology and fixed mechanical/side datums');
  check(r.footprintIntegrity.localJ2.pass && r.footprintIntegrity.embeddedJ2.pass, 'Actual J2 solder geometry and exclusions preserved');
  check(r.footprintIntegrity.localJ2.expectedLayer === 'F.Cu' && r.footprintIntegrity.embeddedJ2.expectedLayer === expectedJ2Layer,
    'Canonical local library stays F.Cu; embedded J2 matches the explicit review face');
  check((recorded.footprintIntegrity.expectedJ2Layer || 'F.Cu') === expectedJ2Layer
    && recorded.footprintIntegrity.embeddedJ2.pass, 'Recorded J2 constraints use the same expected face');
  const exact = { schematicElectrical: 114, pcbFootprints: 118, mountingHoles: 4, tracks: 0, vias: 0, zones: 0 };
  for (const [key, value] of Object.entries(exact))
    check(r.counts[key] === value && e.result[key] === value && recorded.counts[key] === value, 'Actual/recorded/reported S2 count: ' + key);
  check(r.placement.outsideOutlineOrigins.length === 0 && recorded.placement.outsideOutlineOrigins.length === 0
    && e.result.outsideOutlineOrigins === 0, 'No electrical footprint origin remains outside the outline (not full body containment)');
  check(recorded.files.boardSHA256 === boardSha && recorded.syncPassed && recorded.mechanicalDatumPassed, 'Recorded constraints belong to actual review PCB');
  check(transform.sourceSha256 === (implementation?sha(implementation.placementSourceBoard):originalSha) && transform.outputSha256 === boardSha
    && transform.planSha256 === sha(e.reports.plan), 'Transform binds its preserved source, final candidate and placement plan');
  check(transform.sourceUnchanged && transform.sourceProjectUnchanged && transform.electricalAndFootprintContractPreserved
    && transform.fixedMechanicalDatumsPreserved, 'Recorded transform preservation contracts');
  check(e.placementRevision === transform.revision && e.placementRevision === plan.revision, 'Placement revision matches transform and plan');
  const d = read(e.reports.drc), run = read(e.reports.drcRun);
  check(run.action === 'DRC' && run.actualExitCode === 5 && run.wrapperExitCode === 5 && run.success === false
    && run.timedOut === false && run.stderr === '' && run.sourceUnchanged === true && run.outputPresent === true,
  'Native DRC really completed with exit 5 and violations, without timeout/stderr');
  check(run.sourceSha256Before.toLowerCase() === boardSha && run.sourceSha256After.toLowerCase() === boardSha,
    'Native DRC run binds the actual final candidate hash');
  check(['--severity-all', '--schematic-parity', '--exit-code-violations'].every(a => run.arguments.includes(a)),
    'Native DRC includes all severities, parity and nonzero violation exit');
  check(d.kicad_version === run.productVersion, 'Native report and run KiCad versions agree');
  const p7DrcPath = controller + 'verification/p7/native_drc_final.json'; requirePinned(names, p7DrcPath);
  const p7Drc = read(p7DrcPath);
  check(sha(p7DrcPath) === p7Inputs.get(p7DrcPath), 'P7 comparison DRC is unchanged');
  const ignoreKeys = report => report.ignored_checks.map(x => x.key).sort();
  check(same(ignoreKeys(d), ignoreKeys(p7Drc)), 'No new native ignored checks');
  check(same([...d.included_severities].sort(), ['error', 'exclusion', 'warning']), 'DRC report retains every severity');
  check(d.schematic_parity.length === 0 && e.result.schematicParity === 0, 'Native schematic parity remains zero');
  check(d.violations.length === e.result.drcViolations && d.violations.length > 0, 'All remaining DRC violations counted; this is not a clean board');
  check(d.unconnected_items.length === e.result.unconnected && e.result.unconnected > 0, 'Unrouted missing connections remain explicit');
  const types = countTypes(d.violations);
  for (const [key, type] of [['shortingItems', 'shorting_items'], ['courtyardOverlaps', 'courtyards_overlap'], ['edgeClearance', 'copper_edge_clearance']])
    check((types[type] || 0) === 0 && e.result[key] === 0, 'No reported ' + type + ' violations');
  const candidateAst = parse(fs.readFileSync(full(candidateBoard), 'utf8'));
  const originalAst = parse(fs.readFileSync(full(sourceBoard), 'utf8'));
  check(children(candidateAst, 'arc').length === 0, 'No routed arc tracks omitted by the segment counter');
  check(same(children(candidateAst, 'setup'), children(originalAst, 'setup'))
    && same(children(candidateAst, 'net_class'), children(originalAst, 'net_class')),
  'Embedded board setup and legacy routing classes are unchanged');
  const owners = padOwners(candidateAst), clearances = d.violations.filter(v => v.type === 'clearance');
  const fetInternal = v => v.items.length === 2 && /^Q[1-6]$/.test(owners.get(v.items[0].uuid) || '')
    && owners.get(v.items[0].uuid) === owners.get(v.items[1].uuid);
  const expectedFetClearances=implementation?0:24;
  check(clearances.length === expectedFetClearances && e.result.fetInternalClearance === expectedFetClearances && clearances.every(fetInternal),
    implementation?'Corrected land patterns and current placement have no copper-clearance violations':'All 24 remaining copper-clearance violations are unresolved intra-FET pad pairs, not accepted exceptions');
  const pairKeys = violations => violations.map(v => v.items.map(i => i.uuid).sort().join('|')).sort();
  const oldFet = p7Drc.violations.filter(v => v.type === 'clearance' && fetInternal(v));
  if(!implementation)check(same(pairKeys(clearances), pairKeys(oldFet)), 'Remaining FET clearance pad pairs match P7 evidence');
  const pro = read(candidateProject);
  check(pro.net_settings.netclass_assignments === null && pro.net_settings.netclass_patterns.length === 0,
    'Known missing netclass assignments remain explicit; routing is not ready');
  // Review proof never changes the preservation boundary, including during this read-only run.
  check(sha(sourceBoard) === originalSha && sha(sourceProject) === projectSha && sha(candidateBoard) === boardSha,
    'Source/project/candidate unchanged during verification');
  remaining = { drcViolations: d.violations.length, unconnected: d.unconnected_items.length, byType: types,
    fetInternalClearance: clearances.length, note: 'All listed violations remain OPEN. Placement/body/3D/current/thermal qualification and routing-rule assignment are incomplete.' };
} catch (e) { errors.push(e.stack || e.message); }
console.log(JSON.stringify({ status: errors.length ? 'FAIL' : 'PASS_S2_REVIEW_COPY_PROVENANCE_ONLY', checks, errors,
  remaining, qualified: false, placementReady: false, routingReady: false, fabricationReady: false }, null, 2));
if (errors.length || process.argv.includes('--strict')) process.exitCode = 1;
