// New review iteration: explicitly inject the reviewed stackup before native routing.
'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const {parse,children}=require('../../../tools/schematic_static.js');
const root=path.resolve(__dirname,'../../../..','..');
const base=path.join(root,'hardware/controller/verification/s3'),imp=path.join(base,'implementation');
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));
const copy=(a,b)=>{fs.mkdirSync(path.dirname(b),{recursive:true});fs.copyFileSync(a,b,fs.constants.COPYFILE_EXCL);};
function walk(d){return fs.readdirSync(d,{withFileTypes:true}).flatMap(v=>v.isDirectory()?walk(path.join(d,v.name)):[path.join(d,v.name)]);}
const placement=path.join(imp,'placement_base10.kicad_pcb');
if(sha(placement)!=='33aeb49688c560d33e16db2e5028c657b8b916a05aaae2471d7e324c1498be94')throw Error('Placement source changed');
let s=fs.readFileSync(placement,'utf8').replace(/\r\n/g,'\n');
if(s.includes('(stackup')||(s.match(/\t\(setup\n/g)||[]).length!==1)throw Error('Expected exactly one plain setup');
const snippet=fs.readFileSync(path.join(imp,'stackup_review.sexpr'),'utf8').trim();
s=s.replace('\t(setup\n','\t(setup\n'+snippet.split(/\r?\n/).map(l=>'\t\t'+l).join('\n')+'\n');
function replaceRequired(a,b){if(!s.includes(a))throw Error('Missing title marker '+a);s=s.replace(a,b);}
replaceRequired('STM32G474 PMSM - synchronized / J2 solder pads / placement pending','STM32G474 PMSM - S3 routing draft 10A');
replaceRequired('(rev "PCB-A8.1-E9-J2-SOLDER")','(rev "S3-DRAFT-10A")');
replaceRequired('Existing A6.1 positions preserved; 19 new parts parked outside outline','S2-08 derived; W power group clears clock region; J2 at 3 oclock');
replaceRequired('UNROUTED - NOT FOR FABRICATION - NOT FINAL PLACEMENT','PARTIALLY ROUTED - NOT FOR FABRICATION - CURRENT CAPACITY UNQUALIFIED');
const actual=children(children(parse(s),'setup')[0],'stackup')[0];
if(JSON.stringify(actual)!==JSON.stringify(parse(snippet))||children(actual,'layer').length!==7)throw Error('Stackup injection mismatch');
const out=path.join(imp,'unrouted_base10a.kicad_pcb');fs.writeFileSync(out,s,{flag:'wx'});
const src=path.join(base,'candidate10'),dest=path.join(base,'candidate10a');
if(fs.existsSync(dest))throw Error('Candidate exists');
for(const f of walk(src))if(!/\.kicad_(?:pcb|prl)$/.test(f))copy(f,path.join(dest,path.relative(src,f)));
const oldsha='20162ab5345d90612638b2580d7590f016b6254937bddcf98321fcf62a15bffc',newsha=sha(out);
const plan=read(path.join(imp,'routing_plan10.json'));plan.revision='S3-DRAFT-10A';plan.sourceSha256=newsha;
fs.writeFileSync(path.join(imp,'routing_plan10a.json'),JSON.stringify(plan,null,2)+'\n',{flag:'wx'});
const gate=JSON.parse(fs.readFileSync(path.join(imp,'gate_routes10.json'),'utf8').replaceAll(oldsha,newsha));
gate.source='hardware/controller/verification/s3/implementation/unrouted_base10a.kicad_pcb';
fs.writeFileSync(path.join(imp,'gate_routes10a.json'),JSON.stringify(gate,null,2)+'\n',{flag:'wx'});
const record={revision:'S3-DRAFT-10A',placementSource:path.relative(root,placement),placementSourceSha256:sha(placement),oldUnroutedBase:oldsha,unroutedBase:out,sourceSha256:newsha,stackupSnippetSha256:sha(path.join(imp,'stackup_review.sexpr')),stackupLayers:7,stackupInjected:true,reason:'10 CRLF input prevented an LF-only setup replacement. Normalize CRLF and require exact AST insertion before writing.',routingSegments:plan.segments.length,routingVias:plan.vias.length,qualified:false};
fs.writeFileSync(path.join(imp,'prepare_record10a.json'),JSON.stringify(record,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(record));
