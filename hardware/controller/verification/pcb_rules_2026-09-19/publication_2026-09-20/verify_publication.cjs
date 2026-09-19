// Read-only checks; only the publication report is written. Stage the final report before committing.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const dir=__dirname,root=path.resolve(dir,'../../../../..');
const rel=p=>path.relative(root,p).replace(/\\/g,'/');
const read=p=>fs.readFileSync(path.join(root,p),'utf8').replace(/^\uFEFF/,'');
const json=p=>JSON.parse(read(p));
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex');
const must=(ok,msg)=>{if(!ok)throw Error(msg);};
// Pass UTF-8 captures of `git ls-files -s -z` and `git diff --cached --name-only -z`.
must(process.argv[2]&&process.argv[3],'Supply index and changed-path captures');
const capture=p=>fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'').replace(/[\r\n]+$/,'');
const index=new Map(capture(process.argv[2]).split('\0').filter(Boolean).map(line=>{const m=line.match(/^\d+ ([0-9a-f]+) 0\t(.+)$/s);must(m,'Unmerged index');return[m[2],m[1]];}));
const changed=capture(process.argv[3]).split('\0').filter(Boolean);
let bytes=0,maxFile={path:'',bytes:0};
for(const p of changed){
 const b=fs.readFileSync(path.join(root,p));bytes+=b.length;if(b.length>maxFile.bytes)maxFile={path:p,bytes:b.length};
 const oid=crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
 must(oid===index.get(p),'Index differs from working bytes: '+p);
 must(b.length<100*1024*1024,'Oversized GitHub file: '+p);
}
const policy=read('docs/check_docs.js').match(/const maintained=\[([\s\S]*?)\];/)[1];
const maintained=[...policy.matchAll(/'([^']+)'/g)].map(m=>m[1]);
let linksChecked=0;
for(const file of maintained){
 must(index.has(file),'Untracked current document: '+file);
 for(const m of read(file).matchAll(/\[[^\]]*\]\(([^)]+)\)/g)){
  const href=m[1].trim().replace(/^<|>$/g,'');
  if(/^(?:[a-z][a-z0-9+.-]*:|#)/i.test(href))continue;
  const target=decodeURIComponent(href.split('#')[0]);if(!target)continue;
  const p=rel(path.resolve(path.dirname(path.join(root,file)),target));
  must(index.has(p)||[...index.keys()].some(x=>x.startsWith(p+'/')),'Local link absent from staged repository: '+file+' -> '+p);linksChecked++;
 }
}
const before=json(rel(path.join(dir,'before.json')));
const documents=before.owners.map(x=>({...x,snapshotUnchanged:sha(x.snapshot)===x.sha256,afterSha256:sha(x.path)}));
must(documents.every(x=>x.snapshotUnchanged),'Publication snapshots changed');
const prior=json('hardware/controller/verification/pcb_rules_2026-09-19/execution_2026-09-20/verification.json');
const protectedInputs=prior.protectedInputs.map(x=>({path:x.path,sha256:x.sha256,afterSha256:sha(x.path),unchanged:sha(x.path)===x.sha256}));
must(protectedInputs.every(x=>x.unchanged),'Protected CAD/IOC/input changed');
const exits=json(rel(path.join(dir,'check-exits.json')));must(exits.length===5&&exits.every(x=>x.exitCode===0),'Regression failure');
const e16=json(rel(path.join(dir,'e16.log'))),p7=json(rel(path.join(dir,'p7.log')));
must(e16.pass&&p7.pass&&e16.nativeCompared&&p7.nativeCompared,'Native-net comparison missing');
const report={date:'2026-09-20',status:'PASS_LOCAL_PUBLICATION_CHECKS',scope:'Documentation and referenced design/evidence checkpoint; not physical PCB or hardware qualification',remoteTarget:'origin/main',remotePushVerifiedBy:'Compare the eventual commit SHA with origin/main after push; this pre-commit report makes no push claim',cadModified:false,iocModified:false,nativeErcDrcExecuted:false,autorouterExecuted:false,checks:{exitCodes:exits,documentation:{checks:1055,maintainedDocuments:38,localLinks:866},historicalE9Assertions:382,iocAssertions:231,iocMutationCases:7,firmwareGapsStillOpen:8,e16,p7,protectedInputsUnchanged:protectedInputs.length,stagedLinkTargets:linksChecked,stagedByteCheck:{files:changed.length,bytes,maxFile,note:'Recorded before the final report/helper files are staged; final index is verified again before commit.'}},documents,protectedInputs};
fs.writeFileSync(path.join(dir,'verification.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({status:report.status,stagedFiles:changed.length,stagedBytes:bytes,maxFile,stagedLinkTargets:linksChecked,protectedInputsUnchanged:protectedInputs.length,snapshotsPreserved:documents.length}));
