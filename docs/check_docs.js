// Check maintained documentation links and IOC evidence. Read-only, no network access.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const args=process.argv.slice(2), oi=args.indexOf('--overlay');
const overlay=oi>=0?path.resolve(args[oi+1]):null;
const repo=path.resolve(args.find((a,i)=>!a.startsWith('--')&&(oi<0||i!==oi+1))||path.join(__dirname,'..'));
const maintained=[
 'README.md','AGENTS.md','docs/README.md','docs/PROJECT_CHARTER.md','docs/SYSTEM_ARCHITECTURE.md','hardware/power_guard/README.md','hardware/power_guard/STARTUP_INPUT_REVIEW.md',
 'hardware/power_guard/INPUT_STAGE_DESIGN.md','hardware/power_guard/tools/KICAD_CLI_RECOVERY.md',
 'hardware/power_guard/INPUT_PROTECTION_REVIEW.md','hardware/power_guard/BRAKE_STARTUP_CLOSURE.md',
 'hardware/controller/docs/PCB_CONSTRAINTS.md','hardware/controller/docs/ROUTING_PLAN.md','hardware/controller/verification/s3/README.md','hardware/controller/docs/PRE_PCB_REVIEW_P6.md','hardware/controller/docs/MOTOR_SOLDER_PADS.md',
 'hardware/controller/docs/CSD18540Q5B_FOOTPRINT.md','hardware/controller/docs/FOOTPRINT_SELECTION.md',
 'docs/BUDGET.md','docs/ROADMAP.md','docs/DECISIONS.md','docs/DOCUMENTATION_POLICY.md',
 'docs/MECHANICAL_BASELINE.md','docs/VISUAL_OVERVIEW.md','docs/PROJECT_STATUS.md','docs/HANDOFF.md','docs/SESSION_CLOSE_P7.md',
 'docs/STUDY_GUIDE.md','docs/WORK_HISTORY.md','hardware/controller/README.md',
 'hardware/controller/docs/ELECTRICAL_FIXES_E9.md','hardware/controller/docs/POWER_DESIGN_24V.md','hardware/controller/docs/REQUIREMENTS.md','hardware/controller/docs/PINOUT_AUDIT.md',
 'hardware/controller/tools/README.md','hardware/controller/verification/s2/README.md','firmware/stm32g474_foc/README.md',
 'firmware/stm32g474_foc/docs/IOC_AUDIT_2026-09-10.md'
];
const resolve=rel=>overlay&&fs.existsSync(path.join(overlay,rel))?path.join(overlay,rel):path.join(repo,rel);
// P2/P3 are historical evidence, not a claim about the current P5 CAD.
const historical=rel=>{const archived='hardware/power_guard/archive/p4_baseline/'+rel;return fs.existsSync(resolve(archived))?resolve(archived):resolve(rel);};
let checks=0,links=0;const errors=[];
function check(ok,msg){checks++;if(!ok)errors.push(msg);}
for(const file of maintained){
 const full=resolve(file);check(fs.existsSync(full),'Missing document '+file);if(!fs.existsSync(full))continue;
 const text=fs.readFileSync(full,'utf8');
 check(!text.includes('\uFFFD'),'Unicode replacement character '+file);
 const fences=text.match(/^```/gm)||[];check(fences.length%2===0,'Unbalanced code fences '+file);
 const prose=text.replace(/```[\s\S]*?```/g,'');
 for(const m of prose.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)){
   let url=m[1].replace(/^<|>$/g,'');if(/^(?:https?:|mailto:|#|codex:)/i.test(url))continue;
   url=decodeURIComponent(url.split('#')[0]);if(!url)continue;
   const rel=path.posix.normalize(path.posix.join(path.posix.dirname(file),url));
   links++;check(!rel.startsWith('../')&&fs.existsSync(resolve(rel)),file+' -> missing/outside '+url);
 }
}
const evidence=JSON.parse(fs.readFileSync(resolve('firmware/stm32g474_foc/docs/IOC_AUDIT_EVIDENCE.json'),'utf8'));
const sha=crypto.createHash('sha256').update(fs.readFileSync(resolve('firmware/stm32g474_foc/stm32g474.ioc'))).digest('hex');
check(evidence.iocSha256===sha,'IOC changed after recorded audit; rerun audit and update evidence');
check(evidence.status==='PASS_BASELINE_ONLY','IOC evidence is not baseline-only PASS');
check(evidence.openItems.length===8,'Current recorded open-item count changed; update status/report');
const req=fs.readFileSync(resolve('hardware/controller/docs/REQUIREMENTS.md'),'utf8');
check(req.includes('PCBA 6개'),'Requirements must use latest six-board target');
check(req.includes('LRS-350-24') && req.includes('구매는 나중'),'Requirements must preserve planned PSU and deferred purchase');
const power=fs.readFileSync(resolve('hardware/controller/docs/POWER_DESIGN_24V.md'),'utf8');
check(power.includes('실제 회로는 **E9 그대로**') || power.includes('관절 전기 토폴로지는 **E9 그대로**'),
 'Power study must preserve E9 electrical topology while identifying implementation changes');
check(power.includes('아직 하드웨어/펌웨어 값이 아님'),'Candidate brake thresholds must remain explicitly tentative');
const pe=JSON.parse(fs.readFileSync(resolve('hardware/controller/docs/POWER_AUDIT_EVIDENCE.json'),'utf8'));
check(pe.report.status==='PASS_STATIC_STUDY_ONLY_NOT_PROTECTION_READY','Power evidence must stay static-study-only');
check(pe.report.plannedSupply.model==='LRS-350-24' && pe.report.plannedSupply.purchased===false,'Power evidence must preserve planned, unpurchased PSU');
for(const input of pe.inputs){
 // P1's preserved A6.1 board is historical after P6 synchronization; do not
 // rewrite P1 evidence to pretend its old execution examined the new A8 board.
 const archivedP1='hardware/power_guard/archive/p5_baseline/'+input.path;
 const p1Path=fs.existsSync(resolve(archivedP1)) ? archivedP1 : input.path;
 const h=crypto.createHash('sha256').update(fs.readFileSync(resolve(p1Path))).digest('hex');
 check(h===input.sha256,'Power evidence stale for '+input.path+'; rerun power audit');
}
const powerCheckerHash=crypto.createHash('sha256').update(fs.readFileSync(resolve('hardware/controller/tools/check_power_contract.js'))).digest('hex');
check(powerCheckerHash===pe.checkerSha256,'Power calculation tool changed after recorded audit');
const p2=JSON.parse(fs.readFileSync(resolve('hardware/power_guard/P2_AUDIT_EVIDENCE.json'),'utf8'));
check(p2.report.status==='PASS_STATIC_DRAFT_ONLY_NOT_PROTECTION_READY','P2 must remain draft-only until qualified');
check(p2.report.components===37 && p2.report.openGates.length===9,'P2 recorded scope changed; update status/docs');
for(const input of [...p2.inputs,...p2.preservedControllerInputs]){
 const h=crypto.createHash('sha256').update(fs.readFileSync(historical(input.path))).digest('hex');
 check(h===input.sha256,'P2 evidence stale / preserved input changed: '+input.path);
}
const p3=JSON.parse(fs.readFileSync(resolve('hardware/power_guard/P3_AUDIT_EVIDENCE.json'),'utf8'));
check(p3.revision==='P3-REVIEW-NO-CAD-CHANGE','P3 scope must not imply new CAD');
check(p3.startup.status==='PASS_REVIEW_MODEL_ONLY_NOT_PROTECTION_READY' && p3.startup.openGates.length===5,'P3 startup must retain unqualified gates');
check(p3.startup.selfTest.testCount===28 && p3.precharge.selfTests.length===27,'P3 recorded software-test scope changed; update docs');
check(p3.startup.cases.length===12 && p3.precharge.cases.length===12,'P3 case counts changed; update docs');
check(p3.startup.implementedHardwareChange===false && p3.startup.observedHardwareWaveforms===false,'P3 must not claim hardware changes or waveforms');
check(p3.precharge.implementation.automaticAbortImplemented===false && p3.precharge.implementation.prechargeVoltageInterlockImplemented===false,'P3 must not claim implemented precharge interlocks');
check(p3.strictResults.length===4 && p3.strictResults.every(r=>r.exitCode===1),'P3/P2/IOC strict gates must remain open in recorded evidence');
for(const input of [...p3.inputs,...p3.preservedInputs]){
 const h=crypto.createHash('sha256').update(fs.readFileSync(historical(input.path))).digest('hex');
 check(h===input.sha256,'P3 evidence stale / preserved input changed: '+input.path);
}
const p3doc=fs.readFileSync(resolve('hardware/power_guard/STARTUP_INPUT_REVIEW.md'),'utf8');
check(p3doc.includes('UCC27517')&&!p3doc.includes('UCC27511'),'P3 must name actual P2 UCC27517, not a similar driver');
check(p3doc.includes('BOM 증가/부품 교체 0개')&&p3doc.includes('실측 아님'),'P3 must preserve no-CAD-change and unmeasured load boundary');
for(const file of ['docs/HANDOFF.md','hardware/controller/README.md']){
 const body=fs.readFileSync(resolve(file),'utf8');
 check(!body.includes('USB-C 회로는 없다')&&!body.includes('USB-C circuitry is not included'),'Stale USB claim in current '+file);
}
console.log(`${errors.length?'FAIL':'PASS'}: ${checks} documentation/evidence checks; ${maintained.length} maintained Markdown documents; ${links} local links.`);
console.log('Scope: current links/fences, IOC and historical P1/P2/P3 hashes and selected stale-claim guards. verify_pre_pcb.js checks the S3 partial-routing review when its evidence exists; --historical-s2-08/--historical-p7/--historical-p6 check preserved history. Historical P5 uses archive/p5_baseline overlay. Not semantic proof, native rendering or web-link availability.');
errors.forEach(e=>console.error(e));if(errors.length)process.exitCode=1;
