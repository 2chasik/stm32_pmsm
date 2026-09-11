const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root='hardware/controller/verification/s3/';
let s=fs.readFileSync('_review/s3/base10/stm32G474.kicad_pcb','utf8');
const stack=fs.readFileSync(root+'implementation/stackup_review.sexpr','utf8');
if(s.includes('(stackup'))throw Error('Unexpected old stackup');
s=s.replace('\t(setup\n','\t(setup\n'+stack.split(/\r?\n/).filter(Boolean).map(l=>'\t\t'+l+'\n').join(''))
.replace('STM32G474 PMSM - synchronized / J2 solder pads / placement pending','STM32G474 PMSM - S3 routing draft 10')
.replace('(rev "PCB-A8.1-E9-J2-SOLDER")','(rev "S3-DRAFT-10")')
.replace('Existing A6.1 positions preserved; 19 new parts parked outside outline','S2-08 derived; W power group clears clock region; J2 at 3 oclock')
.replace('UNROUTED - NOT FOR FABRICATION - NOT FINAL PLACEMENT','PARTIALLY ROUTED - NOT FOR FABRICATION - CURRENT CAPACITY UNQUALIFIED');
const dest=root+'implementation/unrouted_base10.kicad_pcb';fs.writeFileSync(dest,s,{flag:'wx'});
console.log(JSON.stringify({source:dest,sha256:crypto.createHash('sha256').update(fs.readFileSync(dest)).digest('hex')}));
