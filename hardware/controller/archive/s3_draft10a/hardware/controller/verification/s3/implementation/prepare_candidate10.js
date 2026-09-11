const fs=require('fs'),path=require('path');
const base='hardware/controller/verification/s3/',src=base+'candidate09b/',dest=base+'candidate10/';
if(fs.existsSync(dest))throw Error('Do not overwrite a candidate');
function walk(d){return fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(d+e.name+'/'):[d+e.name]);}
function copy(a,b){fs.mkdirSync(path.dirname(b),{recursive:true});fs.copyFileSync(a,b,fs.constants.COPYFILE_EXCL);}
for(const f of walk(src))if(!/\.kicad_(?:pcb|prl)$/.test(f))copy(f,dest+f.slice(src.length));
copy('_review/s3/power/power_w_left10up50.json',base+'implementation/power_routes10.json');
copy('_review/s3/gate/w_shift/gate_routes10.json',base+'implementation/gate_routes10.json');
const plans=['power_routes10','gate_routes10','sensitive_routes','local_routes'].map(n=>JSON.parse(fs.readFileSync(base+'implementation/'+n+'.json','utf8').replace(/^\uFEFF/,'')));
const p={revision:'S3-DRAFT-10',sourceSha256:'20162ab5345d90612638b2580d7590f016b6254937bddcf98321fcf62a15bffc',qualified:false,segments:plans.flatMap(p=>p.segments),vias:plans.flatMap(p=>p.vias),zonePolicy:'No zones until Kelvin isolation and power return are reviewed',rejectedRoutes:[{name:'W_SH',segments:22,reason:'Switched phase sense crossed encoder center'},{name:'W power output',segments:30,vias:12,reason:'Crossed HSE projection; long alternate detours not adopted'}]};
fs.writeFileSync(base+'implementation/routing_plan10.json',JSON.stringify(p,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({candidate:dest,segments:p.segments.length,vias:p.vias.length}));
