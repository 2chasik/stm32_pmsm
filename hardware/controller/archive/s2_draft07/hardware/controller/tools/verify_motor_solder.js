// Read-only P7 audit. --historical-p7 replays pinned provenance/recorded checks
// through a changed-input overlay; it does not qualify the current placement.
'use strict';
const fs=require('fs'), path=require('path'), crypto=require('crypto');
const root=path.resolve(__dirname,'../../..');
const historical=process.argv.includes('--historical-p7');
const full=p=>{
 const archived=path.join(root,'hardware/controller/archive/p7_baseline',p);
 return historical&&fs.existsSync(archived)?archived:path.join(root,p);
}, sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const read=p=>JSON.parse(fs.readFileSync(full(p),'utf8').replace(/^\uFEFF/,''));
const base='hardware/controller/verification/p7/';
let checks=0; const errors=[], check=(ok,msg)=>{checks++;if(!ok)errors.push(msg);};
try {
 const e=read(base+'P7_AUDIT_EVIDENCE.json');
 check(e.revision==='P7-J2-SOLDER' && e.qualified===false,'P7 unqualified scope');
 const names=new Set();
 for(const f of e.inputs){
  if(typeof f.path!=='string'||path.isAbsolute(f.path)||f.path.includes(':')||f.path.split('/').some(x=>!x||x==='..'||x==='.')||names.has(f.path))throw Error('Invalid/duplicate input path');
  names.add(f.path);check(sha(full(f.path))===f.sha256,'Changed after P7 audit: '+f.path);
 }
 for(const p of ['stm32G474.kicad_pcb','stm32G474.kicad_pro','stm32G474.kicad_sch','interfaces.kicad_sch','power_input.kicad_sch','power_stage.kicad_sch','usb_service.kicad_sch','tools/verify_motor_solder.js','tools/check_pcb_constraints.js'])check(names.has('hardware/controller/'+p),'Required P7 input pinned: '+p);
 const m=require('./check_pcb_constraints.js');
 const r=historical?read(base+'constraints_final.json'):m.run();
 const t=historical?r.selfTest:m.selfTest();
 check(r.files.boardSHA256===sha(full('hardware/controller/stm32G474.kicad_pcb')),'P7 constraints belong to pinned board');
 check(r.syncPassed&&r.mechanicalDatumPassed,(historical?'Recorded':'Live')+' topology and mechanical datum');
 check(r.footprintIntegrity.localJ2.pass&&r.footprintIntegrity.embeddedJ2.pass,(historical?'Recorded':'Live')+' J2 geometry/exclusions');
 check(r.counts.pcbFootprints===118&&r.placement.outsideOutlineOrigins.length===19,'118 footprints,19 parked');
 check(r.counts.tracks===0&&r.counts.vias===0&&r.counts.zones===0,'Unrouted scope');
 check(t.tests===45&&t.failed===0,'45 geometry/mutation tests');
 const d=read(base+'native_drc_final.json'), erc=read(base+'native_erc.json');
 check(d.schematic_parity.length===0,'Native schematic parity zero');
 check(d.violations.length===224&&d.unconnected_items.length===296,'Recorded unfinished DRC baseline');
 check(d.violations.filter(v=>JSON.stringify(v).includes('J2')).length===0,'No reported J2-specific DRC violations');
 check(erc.sheets.length===5&&erc.sheets.every(s=>s.violations.length===0),'Recorded ERC zero under preserved rules');
 for(const run of e.nativeRuns){
  const n=read(run.path);check(n.actualExitCode===run.expectedExitCode&&!n.stderr&&!n.timedOut&&n.sourceUnchanged,'Native completed without crash/profile stderr: '+run.action);
  if(run.finalBoard)check(n.sourceSha256Before.toLowerCase()===r.files.boardSHA256&&n.sourceSha256After.toLowerCase()===r.files.boardSHA256,'Native report final board hash');
 }
 check(e.regressions.every(x=>x.exitCode===x.expectedExitCode),'Recorded regression exits');
 check(e.netTopologyUnchanged===true&&e.otherFootprintsPreserved===117,'Scoped J2-only graph/placement transform');
 const pro=read('hardware/controller/stm32G474.kicad_pro');
 check(pro.net_settings.netclass_assignments===null&&pro.net_settings.netclass_patterns.length===0,'Known netclass assignment gap remains explicit');
}catch(e){errors.push(e.stack||e.message);}
console.log(JSON.stringify({status:errors.length?'FAIL':historical?'PASS_HISTORICAL_P7_PROVENANCE_ONLY':'PASS_P7_SYNC_AND_PROVENANCE_ONLY',checks,errors,qualified:false,placementReady:false,routingReady:false,fabricationReady:false},null,2));
if(errors.length||process.argv.includes('--strict'))process.exitCode=1;
