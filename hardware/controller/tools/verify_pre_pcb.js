// Read-only P6 provenance + mechanical/topology check. Never invokes KiCad/hardware.
'use strict';
const fs=require('fs'), path=require('path'), crypto=require('crypto');
const root=path.resolve(__dirname,'../../..');
if(process.argv.includes('--historical-s2-08')){
 require('../archive/s2_draft08/hardware/controller/tools/verify_s2_placement.js');return;
}
if(!process.argv.some(a=>/^--historical-/.test(a))&&fs.existsSync(path.join(root,'hardware/controller/verification/s3/S3_AUDIT_EVIDENCE.json'))){
 require('./verify_s3_routing.js');return;
}
// S2 is a review copy, never a replacement for the source PCB. Historical
// P7/P6 audits retain their pinned changed-input overlays.
if (!process.argv.includes('--historical-p6')) {
 const s2=path.join(root,'hardware/controller/verification/s2/S2_AUDIT_EVIDENCE.json');
 require(!process.argv.includes('--historical-p7')&&fs.existsSync(s2)
  ? './verify_s2_placement.js' : './verify_motor_solder.js');
 return;
}
const historical=p=>{
 const prefix='hardware/controller/.history/';
 if(p.startsWith(prefix))return path.join(root,'hardware/controller/archive/p6_history_inputs',p.slice(prefix.length));
 const a=path.join(root,'hardware/controller/archive/p6_baseline',p);return fs.existsSync(a)?a:path.join(root,p);
};
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const read=p=>JSON.parse(fs.readFileSync(historical(p),'utf8').replace(/^\uFEFF/,''));
const base='hardware/controller/verification/p6/';
let checks=0;const errors=[];const check=(ok,msg)=>{checks++;if(!ok)errors.push(msg);};
try {
 const e=read(base+'P6_AUDIT_EVIDENCE.json');
 check(e.revision==='P6-A8-E9-SYNC'&&e.qualified===false&&e.phase==='RECORDED','Unqualified P6 scope / completed evidence recording');
 check(Array.isArray(e.inputs)&&e.inputs.length>0,'Nonempty SHA-pinned inputs');
 const names=new Set();
 for(const f of e.inputs){
  if(typeof f.path!=='string'||path.isAbsolute(f.path)||f.path.includes(':')||f.path.split('/').some(x=>!x||x==='..'||x==='.')||names.has(f.path))throw Error('Invalid/duplicate path');
  names.add(f.path);check(sha(historical(f.path))===f.sha256,'Historical P6 input changed: '+f.path);
 }
 for(const p of ['hardware/controller/stm32G474.kicad_pcb','hardware/controller/stm32G474.kicad_sch','hardware/controller/tools/check_pcb_constraints.js','hardware/controller/tools/verify_pre_pcb.js',base+'native_drc_final.json',base+'native_erc_initial.json',base+'native_netlist.xml'])check(names.has(p),'Required evidence/input pinned: '+p);
 const boardSha=sha(historical('hardware/controller/stm32G474.kicad_pcb'));
 const run=read(base+'run_records/9c1acb52b9b9433f8898d4699d69de3e.json');
 check(run.actualExitCode===5&&!run.timedOut&&!run.stderr&&run.sourceUnchanged===true,'Recorded native DRC completed with violations, no timeout/stderr');
 check(run.sourceSha256Before.toLowerCase()===boardSha&&run.sourceSha256After.toLowerCase()===boardSha,'Native DRC belongs to current board');
 const d=read(base+'native_drc_final.json'), erc=read(base+'native_erc_initial.json');
 check(d.schematic_parity.length===0,'Native schematic parity zero');
 check(d.violations.length===231&&d.unconnected_items.length===296,'Known unfinished DRC baseline, not clean');
 check(erc.sheets.length===5&&erc.sheets.every(s=>s.violations.length===0),'Recorded five-sheet E9 ERC zero');
 check(e.regressions.length>=10&&e.regressions.every(r=>r.exitCode===r.expectedExitCode&&!r.error),'Recorded regression exits incl. strict failures');
 if(!errors.length && !process.argv.includes('--historical-p6')){
  const m=require('./check_pcb_constraints.js');const r=m.run();const t=m.selfTest();
  check(r.syncPassed&&r.mechanicalDatumPassed,'Current E9 topology / mechanical datum');
  check(r.counts.pcbFootprints===118&&r.placement.outsideOutlineOrigins.length===19,'118 footprints; 19 intentionally parked');
  check(r.counts.tracks===0&&r.counts.vias===0&&r.counts.zones===0,'Unrouted scope unchanged');
  check(t.tests===24&&t.failed===0,'24 geometry/mutation tests');
 }
} catch(e){errors.push(e.stack||e.message);}
console.log(JSON.stringify({status:errors.length?'FAIL':'PASS_HISTORICAL_P6_PROVENANCE_ONLY',checks,errors,qualified:false,placementReady:false,fabricationReady:false},null,2));
if(errors.length)process.exitCode=1;
