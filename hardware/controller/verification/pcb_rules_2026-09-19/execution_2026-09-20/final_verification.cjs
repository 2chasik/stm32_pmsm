// Verify documentation evidence and preservation, without changing any CAD/IOC.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const dir=__dirname,root=path.resolve(dir,'../../../../..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8').replace(/^\uFEFF/,'');
const json=p=>JSON.parse(read(p));
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex');
const rel=p=>path.relative(root,path.join(dir,p)).replace(/\\/g,'/');
const before=json(rel('before.json')),manifest=json(rel('execution-manifest.json'));
const extraction=json(rel('native-extraction-check.json'));
function requireCheck(condition,msg){if(!condition)throw Error(msg);}
const protectedInputs=before.protectedInputs.map(x=>({...x,afterSha256:sha(x.path),unchanged:sha(x.path)===x.sha256}));
requireCheck(protectedInputs.every(x=>x.unchanged),'Protected input changed');
const documents=before.owners.map(x=>({...x,snapshotUnchanged:sha(x.snapshot)===x.sha256,afterSha256:sha(x.path)}));
requireCheck(documents.every(x=>x.snapshotUnchanged),'Before snapshot changed');
requireCheck(extraction.every(x=>!x.partDifferences&&!x.netMembershipDifferences),'Native extraction mismatch');
requireCheck(extraction.find(x=>x.board==='E16').sourceSha256===manifest.sources.e16Xml,'E16 source mismatch');
requireCheck(extraction.find(x=>x.board==='P7').sourceSha256===manifest.sources.p7Xml,'P7 source mismatch');
const constraints=read('hardware/controller/docs/PCB_CONSTRAINTS.md');
const route=read('hardware/controller/docs/ROUTING_PLAN.md');
const ids=s=>[...new Set(s.match(/PCBR-[A-Z]\d{2}/g)||[])].sort();
const old=before.owners.find(x=>x.path==='hardware/controller/docs/PCB_CONSTRAINTS.md');
requireCheck(JSON.stringify(ids(constraints))===JSON.stringify(ids(read(old.snapshot))),'PCBR ID set changed');
for(const block of manifest.jointBlocks)requireCheck(constraints.includes('| '+block.id+' '),'Block absent from document: '+block.id);
for(const batch of manifest.autorouteBatches){
 const row=route.split('\n').find(l=>l.startsWith('| '+batch.id+' '));
 requireCheck(Boolean(row),'Missing batch '+batch.id);
 const names=[...row.matchAll(/`([^`]+)`/g)].map(m=>m[1]);
 requireCheck(JSON.stringify(names)===JSON.stringify(batch.nets),'Allowlist differs: '+batch.id);
}
const docsLog=read(rel('docs.log')),schLog=read(rel('schematic-baseline.log')),iocLog=read(rel('ioc.log'));
const docResult=docsLog.match(/PASS: (\d+) documentation\/evidence checks; (\d+) maintained Markdown documents; (\d+) local links/);
const schResult=schLog.match(/PASS: (\d+) schematic requirement\/static assertions/);
const iocResult=iocLog.match(/PASS_BASELINE_ONLY: (\d+) assertions/);
requireCheck(docResult&&schResult&&iocResult,'Required regression lacks PASS result');
requireCheck(iocLog.includes('Mutation tests: 7 detected.'),'IOC mutation result missing');
const report={date:'2026-09-20',status:'PASS_DOCUMENTATION_SCOPE_ONLY',scope:'Documentation ownership, selected pin/net contracts and routing policy; not full circuit or PCB qualification',cadModified:false,pcbPlacementPerformed:false,autorouterExecuted:false,nativeErcDrcExecuted:false,
 checks:{documentation:{exitCode:0,checks:+docResult[1],maintainedDocuments:+docResult[2],localLinks:+docResult[3],log:rel('docs.log')},historicalSchematic:{exitCode:0,assertions:+schResult[1],scope:'Historical E9 static regression; NOT fresh E16 native ERC',log:rel('schematic-baseline.log')},ioc:{exitCode:0,assertions:+iocResult[1],mutationCases:7,firmwareGapsStillOpen:8,log:rel('ioc.log')},nativeExtraction:extraction,jointCoverage:manifest.jointCoverage,p7Coverage:manifest.p7Coverage,endpointContracts:manifest.checks.endpointContracts,netPolicy:manifest.checks,rules:{distinctIds:ids(constraints).length,unchanged:true},documentBatchAllowlistMatches:true,mermaidRendered:false},protectedInputs,documents};
fs.writeFileSync(path.join(dir,'verification.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({status:report.status,checks:report.checks.documentation.checks,protectedInputsUnchanged:protectedInputs.length,snapshotsPreserved:documents.length,endpointContracts:manifest.checks.endpointContracts,pcbrIds:ids(constraints).length}));
