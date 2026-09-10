'use strict';
// Read-only P4 provenance/regression checker. No hardware or CAD writes.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const args=process.argv.slice(2);
let repo=path.resolve(__dirname,'../../..'),overlay=null;
for(let i=0;i<args.length;i++) {
  if(!['--repo','--overlay'].includes(args[i])||!args[i+1])throw Error('Usage: --repo PATH [--overlay PATH]');
  const value=path.resolve(args[++i]);if(args[i-1]==='--repo')repo=value;else overlay=value;
}
const resolve=rel=>overlay&&fs.existsSync(path.join(overlay,rel))?path.join(overlay,rel):path.join(repo,rel);
const read=rel=>fs.readFileSync(resolve(rel),'utf8');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const digest=x=>sha(JSON.stringify(x));
const evidence=JSON.parse(read('hardware/power_guard/P4_AUDIT_EVIDENCE.json'));
let checks=0,links=0;const errors=[];
function check(ok,message){checks++;if(!ok)errors.push(message);}
check(evidence.revision==='P4-STUDY-NO-CAD-CHANGE','P4 scope changed');
check(evidence.qualified===false&&evidence.nativeKiCadExecuted===false&&evidence.physicalTestsExecuted===false&&evidence.spiceExecuted===false,'P4 cannot claim qualification/physical execution');
check(evidence.costImpact.jointBomChanges===0&&evidence.costImpact.sharedBomChanges===0&&evidence.costImpact.purchases===0,'P4 cost/change scope');
check(new Set(evidence.inputs.map(x=>x.path)).size===evidence.inputs.length,'Duplicate evidence input');
for(const x of evidence.inputs) {
  check(!path.isAbsolute(x.path)&&!x.path.split(/[\\/]/).includes('..'),'Invalid evidence path '+x.path);
  check(fs.existsSync(resolve(x.path))&&sha(fs.readFileSync(resolve(x.path)))===x.sha256,'Stale evidence '+x.path);
}
const p3=JSON.parse(read('hardware/power_guard/P3_AUDIT_EVIDENCE.json'));
for(const x of [...p3.inputs,...p3.preservedInputs]) {
  check(evidence.inputs.some(y=>y.path===x.path&&y.sha256===x.sha256),'Missing preserved P3 input '+x.path);
}
const budget=require(resolve('hardware/power_guard/tools/check_input_budget.js'));
const hot=require(resolve('hardware/power_guard/tools/check_hotswap.js'));
const br=budget.run(repo),bt=budget.selfTest(repo),hr=hot.run(),ht=hot.selfTest();
check(digest(br)===evidence.budgetReportSha256,'Budget rerun differs');
check(digest(hr)===evidence.hotswapReportSha256,'Hotswap rerun differs');
check(digest(bt)===digest(evidence.budgetSelfTest)&&bt.pass,'Budget tests differ/fail');
check(digest(ht)===digest(evidence.hotswapSelfTest)&&ht.pass,'Hotswap tests differ/fail');
check(hr.cases.length===810&&hr.cases.filter(x=>x.startupS===null).length===122,'Scenario scope changed');
check(!hr.qualified&&!br.startupContract.implemented&&!br.capacitance.physicalCapacitanceVerified,'Open boundaries must remain');
check(evidence.regressions.length===8&&evidence.regressions.every(x=>x.exitCode===0),'Baseline regressions failed/missing');
check(evidence.strictResults.length===6&&evidence.strictResults.every(x=>x.exitCode===1),'Strict gates must remain open');
for(const file of evidence.maintainedDocuments) {
  const text=read(file);
  check(!text.includes('\uFFFD'),'Replacement character '+file);
  check((text.match(/^```/gm)||[]).length%2===0,'Unbalanced fences '+file);
  for(const m of text.replace(/```[\s\S]*?```/g,'').matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
    let url=m[1].replace(/^<|>$/g,'');if(/^(https?:|mailto:|#)/i.test(url))continue;
    url=decodeURIComponent(url.split('#')[0]);if(!url)continue;
    const target=path.posix.normalize(path.posix.join(path.posix.dirname(file),url));
    links++;check(!target.startsWith('../')&&fs.existsSync(resolve(target)),file+' missing/outside '+url);
  }
}
const doc=read('hardware/power_guard/INPUT_STAGE_DESIGN.md');
for(const phrase of ['57개','60개','810개','122개','197.396ms','보증 공차 아님','구매·통전·모터 구동 승인이 아니다'])check(doc.includes(phrase),'Missing study boundary '+phrase);
console.log(JSON.stringify({status:errors.length?'FAIL':'PASS_PROVENANCE_ONLY_NOT_HARDWARE_READY',checks,links,
  budgetTests:bt.testCount,hotswapTests:ht.count,scenarios:hr.cases.length,errors,
  scope:'File hashes, local links and deterministic calculation reruns. Not semantic/native/rendered/SPICE or hardware qualification.'},null,2));
if(errors.length)process.exitCode=1;
