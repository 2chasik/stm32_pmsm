// Read-only audit of the current partial-routing review. Does not invoke KiCad.
'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.resolve(__dirname,'../../..'),base='hardware/controller/verification/s3/';
const contract=require('./s3_routing_contract.js');
const {parse,children}=require('./schematic_static.js');
const full=p=>path.join(root,p),sha=p=>crypto.createHash('sha256').update(fs.readFileSync(full(p))).digest('hex');
const read=p=>JSON.parse(fs.readFileSync(full(p),'utf8').replace(/^\uFEFF/,''));
const valid=p=>typeof p==='string'&&!path.isAbsolute(p)&&!/[\\:]/.test(p)&&!p.split('/').some(v=>!v||v==='.'||v==='..');
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const sameSet=(a,b)=>Array.isArray(a)&&equal([...a].sort(),[...b].sort());
const SERIALIZATION_PAIR={
 kind:'S3_10A_EXACT_PROJECT_SERIALIZATION',
 auditedSha256:'c5a1f717136f976c443aaaaecc12a52358f0d181b8f144d67915b1d741f38a67',
 liveSha256:'bd4c515461fa221ae68330a4e790023c70d1555899fb80ff7d330a09d40a1cd7'
};
function compareProjectSerialization(audited,live){
 const a=JSON.parse(JSON.stringify(audited)),b=JSON.parse(JSON.stringify(live));
 const ac=a.net_settings?.classes,bc=b.net_settings?.classes;
 const classesValid=x=>Array.isArray(x)&&x.length===18&&x.every(v=>v&&typeof v.name==='string'&&Number.isInteger(v.priority))&&new Set(x.map(v=>v.name)).size===x.length;
 const validClasses=classesValid(ac)&&classesValid(bc);
 const legacy=a.net_settings?.netclass_assignments;
 const emptyLegacyToNull=legacy!==null&&typeof legacy==='object'&&!Array.isArray(legacy)&&Object.keys(legacy).length===0&&b.net_settings?.netclass_assignments===null;
 const classOrderBefore=validClasses?ac.map(v=>v.name):[],classOrderAfter=validClasses?bc.map(v=>v.name):[];
 const sortByName=x=>x.sort((u,v)=>u.name<v.name?-1:u.name>v.name?1:0);
 let completeClassObjectsEqual=false,allOtherDataEqual=false;
 if(validClasses&&emptyLegacyToNull){
  sortByName(ac);sortByName(bc);completeClassObjectsEqual=equal(ac,bc);
  a.net_settings.netclass_assignments=null;
  allOtherDataEqual=equal(a,b);
 }
 const exactPatternsEqual=Array.isArray(audited.net_settings?.netclass_patterns)&&audited.net_settings.netclass_patterns.length===110&&equal(audited.net_settings.netclass_patterns,live.net_settings?.netclass_patterns);
 return {pass:validClasses&&emptyLegacyToNull&&completeClassObjectsEqual&&exactPatternsEqual&&allOtherDataEqual,
  classDefinitionCount:validClasses?ac.length:null,classOrderBefore,classOrderAfter,
  completeClassObjectsIncludingPriorityEqual:completeClassObjectsEqual,
  emptyLegacyAssignmentObjectChangedToNull:emptyLegacyToNull,
  exact110PatternObjectsAndOrderPreserved:exactPatternsEqual,
  allOtherProjectDataExactlyEqual:allOtherDataEqual};
}
function projectSerializationSelfTest(audited,live){
 const tests=[];
 const test=(name,mutate)=>{const copy=JSON.parse(JSON.stringify(live));mutate(copy);const rejected=!compareProjectSerialization(audited,copy).pass;tests.push({name,pass:rejected});};
 if(!compareProjectSerialization(audited,live).pass)throw Error('Positive serialization pair must pass before mutation tests');
 test('Class priority change rejected',v=>v.net_settings.classes.find(c=>c.name==='LOGIC').priority+=1);
 test('Class track width change rejected',v=>v.net_settings.classes.find(c=>c.name==='LOGIC').track_width+=.01);
 test('Class clearance change rejected',v=>v.net_settings.classes.find(c=>c.name==='LOGIC').clearance+=.01);
 test('Class deletion rejected',v=>v.net_settings.classes.pop());
 test('Exact net pattern change rejected',v=>v.net_settings.netclass_patterns[0].pattern+='.*');
 test('Pattern target class change rejected',v=>v.net_settings.netclass_patterns[0].netclass='Default');
 test('Pattern priority order change rejected',v=>v.net_settings.netclass_patterns.reverse());
 test('Nonempty legacy assignment rejected',v=>v.net_settings.netclass_assignments={'GND':'Default'});
 test('DRC exclusion change rejected',v=>v.board.design_settings.drc_exclusions=['mutation-only']);
 test('DRC severity change rejected',v=>v.board.design_settings.rule_severities.clearance='ignore');
 test('Board minimum clearance change rejected',v=>v.board.design_settings.rules.min_clearance=.1);
 return {passed:tests.filter(t=>t.pass).length,failed:tests.filter(t=>!t.pass).length,writes:0,tests,qualified:false};
}
module.exports={compareProjectSerialization,projectSerializationSelfTest,SERIALIZATION_PAIR};
if(require.main===module||require.main?.filename===path.join(__dirname,'verify_pre_pcb.js')){
let checks=0;const errors=[];function check(ok,msg){checks++;if(!ok)errors.push(msg);}
let remaining=null,counts=null;
try{
 const e=read(base+'S3_AUDIT_EVIDENCE.json');
 check(e.schemaVersion===1&&e.revision==='S3-DRAFT-10A','Current S3 review revision');
 for(const k of ['qualified','routingComplete','fabricationReady','noiseQualified','currentCapacityQualified'])check(e[k]===false,'Explicit unfinished boundary: '+k);
 check(e.limitations.length>=7,'Remaining routing/electrical/manufacturing work recorded');
 const names=new Set();
 for(const f of e.inputs){if(!valid(f.path)||names.has(f.path)||!/^[a-f0-9]{64}$/.test(f.sha256))throw Error('Invalid pinned input');names.add(f.path);check(sha(f.path)===f.sha256,'Pinned input changed: '+f.path);}
 for(const f of e.preservedInputs)check(valid(f.path)&&sha(f.path)===f.sha256,'Preserved original changed: '+f.path);
 const pcb=e.candidate.board,pro=e.candidate.project;
 let auditedPro=pro;
 if(e.projectSerialization){
  const s=e.projectSerialization;
  check(s.schemaVersion===1&&s.kind===SERIALIZATION_PAIR.kind,'Only the recorded 10A serialization exception is supported');
  for(const f of [s.liveProject,s.auditedProject,s.comparisonReport])check(valid(f)&&names.has(f),'Serialization input is pinned: '+f);
  check(s.liveProject===pro&&s.liveSha256===SERIALIZATION_PAIR.liveSha256&&s.auditedSha256===SERIALIZATION_PAIR.auditedSha256,'Serialization exception identifies the exact approved hash pair');
  check(s.auditedProject!==pro&&sha(pro)===SERIALIZATION_PAIR.liveSha256&&sha(s.auditedProject)===SERIALIZATION_PAIR.auditedSha256,'Live and archived audited project bytes match the recorded pair');
  const comparison=compareProjectSerialization(read(s.auditedProject),read(pro));
  check(comparison.pass,'Only class order and empty legacy assignment serialization changed');
  const report=read(s.comparisonReport);
  check(report.schemaVersion===1&&report.kind===s.kind&&report.pass&&report.qualified===false&&report.nativeRerun===false,'Serialization record makes no new native qualification claim');
  check(report.liveProject===pro&&report.auditedProject===s.auditedProject&&report.liveSha256===s.liveSha256&&report.auditedSha256===s.auditedSha256&&equal(report.comparison,comparison),'Serialization comparison report matches the current exact pair');
  check(report.verifierToolSha256===sha('hardware/controller/tools/verify_s3_routing.js'),'Serialization report belongs to current verifier');
  const st=projectSerializationSelfTest(read(s.auditedProject),read(pro));
  check(st.passed===11&&st.failed===0&&equal(st,report.selfTest),'Live serialization negative checks reject actual rule changes');
  auditedPro=s.auditedProject;
 }
 for(const f of [pcb,pro,...Object.values(e.reports),'hardware/controller/tools/verify_s3_routing.js','hardware/controller/tools/s3_routing_contract.js'])check(names.has(f),'Required input pinned: '+f);
 check(sha(pcb)===e.candidate.sha256,'Candidate PCB identity');
 const o={source:full(e.source.board),board:full(pcb),project:full(pro),placements:full(e.reports.placements),plan:full(e.reports.plan)};
 const c=contract.audit(o);check(c.pass&&c.sourceFilesUnchanged,'Current CAD/placement/copper contract');
 counts=c.counts;check(counts.segments===e.counts.segments&&counts.vias===e.counts.vias&&counts.zones===0,'Recorded segment / via counts and no zones');
 check(c.warnings.length===0,'No phase branch traverses reserved encoder square');
 const recorded=read(e.reports.contract);check(recorded.pass&&recorded.selfTest.passed===13&&recorded.selfTest.failed===0,'Recorded mutation checks');
 check(recorded.inputs.board.sha256===sha(pcb)&&recorded.inputs.plan.sha256===sha(e.reports.plan),'Recorded contract belongs to final copper');
 check(recorded.inputs.project.sha256===sha(auditedPro),'Recorded contract remains bound to the audited project bytes');
 const d=read(e.reports.drc),run=read(e.reports.drcRun),types={};
 for(const v of d.violations)types[v.type]=(types[v.type]||0)+1;
 remaining={violations:d.violations.length,unconnected:d.unconnected_items.length,parity:d.schematic_parity.length,byType:types};
 check(remaining.violations===e.remaining.violations&&remaining.unconnected===e.remaining.unconnected&&remaining.parity===0,'Open native DRC result remains exact');
 check(types.drill_out_of_range===25&&types.hole_clearance===4,'Existing U2 and USB manufacturing issues remain explicit');
 check(!['clearance','shorting_items','courtyards_overlap','copper_edge_clearance','track_dangling','via_dangling'].some(t=>types[t]),'No new copper clearance / short / courtyard / edge / dangling violations');
 check(run.actualExitCode===5&&run.stderr===''&&!run.timedOut&&run.sourceUnchanged,'Native DRC completed with open violations');
 check(run.sourceSha256Before.toLowerCase()===sha(pcb)&&run.sourceSha256After.toLowerCase()===sha(pcb),'Native DRC bound to final PCB');
 const wr=read(e.reports.write);check(wr.outputSha256===sha(pcb)&&wr.planSha256===sha(e.reports.plan)&&wr.projectSha256===sha(auditedPro),'Native copper writer provenance remains bound to audited project');
 check(wr.geometryViolations.length===0&&wr.trackNetReloadVerified&&wr.footprintPadNetContractPreserved,'Geometry and serialized net identity');
 check(wr.stackupGuard.sourceNativeHasStackup&&wr.stackupGuard.savedNativeHasStackup&&wr.stackupGuard.serializedLayerContractPreserved,'Native writer preserved the required stackup before and after saving');
 const sg=read(e.reports.stackupGuardTests);
 check(sg.pass&&sg.toolSha256===sha('hardware/controller/tools/apply_routing_plan.py')&&sg.sourceBase10aSha256===sha(e.reports.unroutedBase)&&sg.regressionSummary.passed===11&&sg.regressionSummary.failed===0&&sg.actualMissingStackupCliProbe.pass&&!sg.actualMissingStackupCliProbe.outputCreated&&!sg.actualMissingStackupCliProbe.reportCreated,'Writer rejected missing stackup and passed the recorded preservation regression');
 check(wr.kelvinIsolationRequired.filter(v=>v.kind==='via').length===2&&counts.zones===0,'Two SN vias await explicit plane isolation');
 const ep=read(e.reports.endpoints);check(ep.pass&&ep.candidateSha256===sha(pcb)&&ep.provenPhysicallyContinuousBranches===17,'17 gate/Kelvin branches physically reach their selected pads');
 const binding=ep.finalBinding;
 check(binding.sourceOutputAndPlanHashesMatch&&binding.writerSourceBytesVerified&&binding.routingPlanSha256===sha(e.reports.plan)&&binding.writerReportSha256===sha(e.reports.write)&&binding.writerSourceSha256===sha(e.reports.unroutedBase),'Gate evidence bound to final plan, writer and unrouted source');
 check(binding.gatePlanMembershipChecks===246&&binding.gatePlanMembershipChecksPassed===246&&ep.planSha256===sha(e.reports.gatePlan),'All gate branch copper belongs to final routing plan');
 const critical=read(e.reports.criticalLayers);check(critical.pass&&critical.boardSha256Before===sha(pcb)&&critical.boardSha256After===sha(pcb),'Native cross-layer HSE audit belongs to final copper');
 check(critical.routeOverlaps.length===0&&critical.padOverlaps.length===0,'No switched-phase copper below audited HSE courtyards/traces/MCU clock pads');
 const scope=critical.scope;
 check(sameSet(scope.targetCourtyards,['Y1','C11','C12','R1'])&&sameSet(critical.frontCourtyards.map(v=>v.reference),scope.targetCourtyards)&&critical.counts.criticalCourtyards===4,'All four HSE courtyards inspected');
 check(sameSet(scope.targetLocalTraceNets,['/OSC_IN','/OSC_OUT','Net-(U1-PF1)'])&&critical.counts.frontHseTraces===10&&critical.frontHseTraces.length===10,'All ten existing HSE trace segments inspected');
 const padIds=a=>a.map(v=>[v.reference,v.number,v.pinName,v.net].join('|'));
 check(sameSet(padIds(scope.targetFrontHsePads),['U1|5|PF0|/OSC_IN','U1|6|PF1|Net-(U1-PF1)'])&&sameSet(padIds(critical.frontHsePads),padIds(scope.targetFrontHsePads))&&critical.counts.frontHsePads===2,'Both actual U1 clock pads inspected');
 check(scope.targetLayer==='F.Cu'&&sameSet(scope.testedOtherCopperLayers,['B.Cu','In1.Cu','In2.Cu'])&&sameSet(scope.watchedCopperNets,['/SW','PHASE_U','PHASE_V','PHASE_W'])&&critical.counts.watchedRoutes===92&&critical.counts.watchedPads===34,'All opposite copper layers and switched-phase sources inspected');
 const criticalTests=read(e.reports.criticalRegression);
 check(criticalTests.pass&&criticalTests.checks.length===9&&criticalTests.checks.every(v=>v.pass)&&criticalTests.scriptSha256===sha('hardware/controller/tools/audit_critical_layers.py'),'Native cross-layer detector regression belongs to current tool');
 const rules=read(e.reports.rules);check(rules.pass&&rules.nativeNetCount===110&&rules.nativeClassCount===17&&rules.negativeProbeFailures.length===0,'Native exact 110-net / 17-class assignment');
 check(rules.inputHashes['stm32G474.kicad_pcb']===sha(pcb)&&rules.inputHashes['stm32G474.kicad_pro']===sha(auditedPro),'Native rule audit remains bound to final PCB and archived audited project');
 const stackup=children(children(parse(fs.readFileSync(full(pcb),'utf8')),'setup')[0],'stackup')[0],reviewedStackup=read(e.reports.stackupNative);
 check(reviewedStackup.pass&&equal(stackup,parse(reviewedStackup.roundtripStackup)),'Final saved stackup equals reviewed native layer record');
 const currentPro=read(pro),oldPro=read(e.source.project);
 check(equal(currentPro.board.design_settings.drc_exclusions,oldPro.board.design_settings.drc_exclusions),'No DRC exclusions introduced');
 check(equal(currentPro.board.design_settings.rule_severities,oldPro.board.design_settings.rule_severities),'Rule severities preserved');
 for(const name of ['stm32G474.kicad_sch','power_stage.kicad_sch','interfaces.kicad_sch','power_input.kicad_sch','usb_service.kicad_sch'])check(sha(path.posix.dirname(pcb)+'/'+name)===sha(path.posix.dirname(e.source.board)+'/'+name),'S2-08 schematic preserved: '+name);
 if(process.argv.includes('--self-test')){const t=contract.selfTest(o);check(t.passed===13&&t.failed===0,'Live mutation self-tests');}
}catch(e){errors.push(e.stack||e.message);}
console.log(JSON.stringify({status:errors.length?'FAIL':'PASS_S3_PARTIAL_ROUTING_PROVENANCE_ONLY',checks,counts,remaining,errors,qualified:false,routingComplete:false,fabricationReady:false},null,2));
if(errors.length)process.exitCode=1;
}
