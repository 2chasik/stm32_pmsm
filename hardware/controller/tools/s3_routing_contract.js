// Read-only S3 provenance/copper contract. Native DRC and electrical review remain separate.
'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('assert');
const {parse,children}=require('./schematic_static.js');
const SOURCE08_SHA='1bda11f1d56c0d90e45a792a1f544e8739de10b7371a77b85464beac2e97af96';
// S3-11 authorized placement keys: previous 13 plus F1, D_TVS1, U2, C21, D1, L1, FB1, C503, R507.
// W-group coordinates (including its further x -0.5 mm shift) must match the full 22-ref placement plan.
const MOVABLE=new Set(['C15','R201','R203','R204','TH501','R13','Q5','Q6','R205','R206','R209','C_BUS9','C_BUS10','F1','D_TVS1','U2','C21','D1','L1','FB1','C503','R507']);
const FIXED=['H1','H2','H3','H4','U4','J2'];
const CU=new Set(['F.Cu','In1.Cu','In2.Cu','B.Cu']);
const POWER_NET=/^(?:PHASE_[UVW]|VMOT(?:_RAW)?|SP[ABC]|\/SW)$/;
const child=(a,k)=>children(a,k)[0], val=(a,k)=>child(a,k)?.[1];
const prop=(a,k)=>children(a,'property').find(v=>v[1]===k)?.[2];
const ref=f=>prop(f,'Reference'), clone=x=>JSON.parse(JSON.stringify(x));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const nm=x=>Math.round(Number(x)*1e6), mm=x=>nm(x)/1e6;
const angle=x=>((Number(x||0)%360)+360)%360;
const xy=a=>a.slice(1,3).map(Number);
const numericTupleKeys=new Set(['at','start','end','mid','center','xy']);
function geometryEqual(a,b){
  if(!Array.isArray(a)||!Array.isArray(b))return a===b;
  if(a.length!==b.length)return false;
  if(a[0]===b[0]&&numericTupleKeys.has(a[0])&&a.slice(1).every(x=>Number.isFinite(Number(x)))&&b.slice(1).every(x=>Number.isFinite(Number(x))))
    return a.slice(1).every((x,i)=>Math.abs(Number(x)-Number(b[i+1]))<=.00000101);
  return a.every((x,i)=>geometryEqual(x,b[i]));
}
function fpContract(f){
  const fa=Number(child(f,'at')?.[3]||0);
  const result=f.filter(x=>!Array.isArray(x)||x[0]!=='at').map(x=>{
    if(!Array.isArray(x))return x;
    if(x[0]==='pad')return x.map(v=>Array.isArray(v)&&v[0]==='at'?['at',v[1],v[2],angle(Number(v[3]||0)-fa)]:v);
    // KiCad may keep an existing label upright during a footprint rotation.
    // Label placement does not alter pad shape/net/side; label content remains exact.
    if(x[0]==='property'||x[0]==='fp_text')return x.filter(v=>!Array.isArray(v)||v[0]!=='at');
    return x;
  });
  const key=x=>Array.isArray(x)?JSON.stringify([x[0],val(x,'uuid')??x[1]??'']):JSON.stringify(x);
  return result.sort((a,b)=>key(a).localeCompare(key(b))||JSON.stringify(a).localeCompare(JSON.stringify(b)));
}
function netName(a){const n=child(a,'net');return n?.at(-1)||'';}
function padNets(board){return new Set(children(board,'footprint').flatMap(f=>children(f,'pad').map(netName)).filter(Boolean));}
function sortedStrings(a){return a.map(x=>JSON.stringify(x)).sort();}
function segmentKey(s){
  const ends=[s.start.map(nm),s.end.map(nm)].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  return [s.net,s.layer,nm(s.width),...ends];
}
function viaKey(v){return [v.net,v.at.map(nm),nm(v.diameter),nm(v.drill),[...(v.layers||['F.Cu','B.Cu'])].sort()];}
function readCopper(board){
  return {segments:children(board,'segment').map(s=>({net:netName(s),layer:val(s,'layer'),width:Number(val(s,'width')),start:xy(child(s,'start')),end:xy(child(s,'end')),uuid:val(s,'uuid')})),
    vias:children(board,'via').map(v=>({net:netName(v),at:xy(child(v,'at')),diameter:Number(val(v,'size')),drill:Number(val(v,'drill')),layers:child(v,'layers')?.slice(1),uuid:val(v,'uuid'),type:v.slice(1).filter(x=>typeof x==='string')}))};
}
function multisetDifference(expected,actual){
  const counts=a=>{const m=new Map();for(const x of a)m.set(x,(m.get(x)||0)+1);return m;};
  const e=counts(expected),a=counts(actual),missing=[],extra=[];
  for(const [k,n]of e)if(n>(a.get(k)||0))missing.push({item:JSON.parse(k),count:n-(a.get(k)||0)});
  for(const [k,n]of a)if(n>(e.get(k)||0))extra.push({item:JSON.parse(k),count:n-(e.get(k)||0)});
  return {missing,extra};
}
function pointSegmentDistance(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],d=dx*dx+dy*dy,t=d?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/d)):0;return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);}
function segmentIntersectsBox(a,b,box){
  let lo=0,hi=1;
  for(let k=0;k<2;k++){const d=b[k]-a[k];if(Math.abs(d)<1e-15){if(a[k]<box[k]||a[k]>box[k+2])return false;continue;}
    const x=(box[k]-a[k])/d,y=(box[k+2]-a[k])/d;lo=Math.max(lo,Math.min(x,y));hi=Math.min(hi,Math.max(x,y));if(lo>hi)return false;}
  return true;
}
function capsuleHitsCentral(a,b,r){
  const box=[94,94,106,106];if(segmentIntersectsBox(a,b,box))return true;
  const pd=p=>Math.hypot(Math.max(94-p[0],0,p[0]-106),Math.max(94-p[1],0,p[1]-106));
  let d=Math.min(pd(a),pd(b));
  for(const c of [[94,94],[106,94],[106,106],[94,106]])d=Math.min(d,pointSegmentDistance(c,a,b));
  return d<=r+1e-9;
}
function powerRole(v,via=false){
  const description=[v.name,v.kind,v.connection,v.role,v.powerRole].filter(Boolean).join(' ');
  const explicitPower=v.highCurrent===true||v.power===true||/power|trunk|phase_output|(?:source|destination)_\d/.test(description);
  if(!via&&Number(v.width)>=.5&&POWER_NET.test(v.net))return 'high_current';
  if(explicitPower)return 'high_current';
  if(via&&POWER_NET.test(v.net)&&!v.kind&&!/\b[UVW]_SH(?:\.|\b)/.test(description))return 'high_current';
  if(POWER_NET.test(v.net))return 'shared_net_signal_or_supply_branch';
  return 'signal';
}
function auditData({sourceText,boardText,placements,plan,project,sourceAst,boardAst}){
  const source=sourceAst||parse(sourceText),board=boardAst||parse(boardText),checks=[],errors=[],warnings=[];
  const check=(id,pass,detail)=>{const c={id,pass:!!pass};if(detail!==undefined)c.detail=detail;checks.push(c);if(!pass)errors.push(id);};
  check('source08Sha256',sha(sourceText)===SOURCE08_SHA);
  const oldList=children(source,'footprint'),newList=children(board,'footprint'),old=new Map(oldList.map(f=>[ref(f),f])),now=new Map(newList.map(f=>[ref(f),f]));
  check('118UniqueReferences',oldList.length===118&&newList.length===118&&old.size===118&&now.size===118&&equal([...old.keys()].sort(),[...now.keys()].sort()));
  const wanted=placements.placements||placements;
  check('onlyAuthorizedPlacementKeys',equal(Object.keys(wanted).sort(),[...MOVABLE].sort()));
  for(const [r,f]of now){
    const before=old.get(r);if(!before){check('unknownFootprint:'+r,false);continue;}
    check('preservedFootprintPadContract:'+r,geometryEqual(fpContract(before),fpContract(f)));
    const a=child(f,'at'),o=child(before,'at');
    if(MOVABLE.has(r)){
      const w=wanted[r];check('plannedPlacement:'+r,Array.isArray(w)&&w.length===4&&Math.abs(Number(a[1])-w[0])<.00000101&&Math.abs(Number(a[2])-w[1])<.00000101&&angle(a[3])===angle(w[2])&&val(f,'layer')===w[3]);
    }else check('unchangedPlacement:'+r,geometryEqual(a,o)&&val(f,'layer')===val(before,'layer'));
  }
  for(const r of FIXED)check('fixedMechanicalOutlet:'+r,geometryEqual(old.get(r),now.get(r)));
  const geometryTypes=new Set(['gr_line','gr_arc','gr_rect','gr_circle','gr_poly','gr_curve']);
  const outline=b=>b.filter(x=>Array.isArray(x)&&geometryTypes.has(x[0])&&val(x,'layer')==='Edge.Cuts');
  check('exactMechanicalOutline',geometryEqual(outline(source),outline(board)));
  const strip=b=>b.filter(x=>!Array.isArray(x)||!['footprint','segment','via','arc','zone','title_block'].includes(x[0])).map(x=>Array.isArray(x)&&x[0]==='setup'?x.filter(n=>!Array.isArray(n)||n[0]!=='stackup'):x);
  check('otherBoardGeometryAndSetupPreserved',geometryEqual(strip(source),strip(board)));
  check('nominalThickness1_6',Number(val(child(board,'general'),'thickness'))===1.6);
  const pads=newList.flatMap(f=>children(f,'pad')),uuids=pads.map(p=>val(p,'uuid'));
  check('uniquePreservedPadUuids',uuids.every(Boolean)&&new Set(uuids).size===uuids.length&&equal(uuids.slice().sort(),oldList.flatMap(f=>children(f,'pad').map(p=>val(p,'uuid'))).sort()));
  const nets=padNets(board),oldNets=padNets(source);
  check('110ExactPadNets',nets.size===110&&oldNets.size===110&&equal([...nets].sort(),[...oldNets].sort()));
  check('noZones',children(board,'zone').length===0);
  check('noRoutedArcs',children(board,'arc').length===0);
  check('sourceUnrouted',children(source,'segment').length===0&&children(source,'via').length===0&&children(source,'zone').length===0);
  check('planRemainsUnqualified',plan.qualified===false);
  const actual=readCopper(board),expected={segments:plan.segments||[],vias:plan.vias||[]};
  const segmentDiff=multisetDifference(sortedStrings(expected.segments.map(segmentKey)),sortedStrings(actual.segments.map(segmentKey)));
  const viaDiff=multisetDifference(sortedStrings(expected.vias.map(viaKey)),sortedStrings(actual.vias.map(viaKey)));
  check('exactPlannedSegmentMultiset',!segmentDiff.missing.length&&!segmentDiff.extra.length,segmentDiff);
  check('exactPlannedViaMultiset',!viaDiff.missing.length&&!viaDiff.extra.length,viaDiff);
  const rules=project.board?.design_settings?.rules||{};
  check('projectMinima',rules.min_clearance>=.2&&rules.min_track_width>=.2&&rules.min_copper_edge_clearance>=.5&&rules.min_hole_clearance>=.25&&rules.min_through_hole_diameter>=.3);
  const all=[...actual.segments,...actual.vias];
  check('routedNetsKnown',all.every(x=>nets.has(x.net)));
  check('noNcRouting',all.every(x=>!x.net.startsWith('unconnected-')));
  check('trackMinimum020',actual.segments.every(s=>Number.isFinite(s.width)&&s.width>=.2-1e-9));
  check('viaMinimum060_030',actual.vias.every(v=>Number.isFinite(v.diameter)&&Number.isFinite(v.drill)&&v.diameter>=.6-1e-9&&v.drill>=.3-1e-9&&(v.diameter-v.drill)/2>=.1-1e-9));
  check('supportedCopperLayers',actual.segments.every(s=>CU.has(s.layer))&&actual.vias.every(v=>equal([...(v.layers||[])].sort(),['B.Cu','F.Cu'])&&v.type.length===0));
  check('finiteNonzeroSegments',actual.segments.every(s=>s.start.concat(s.end).every(Number.isFinite)&&Math.hypot(s.end[0]-s.start[0],s.end[1]-s.start[1])>=.00001));
  check('finiteViaPositions',actual.vias.every(v=>v.at.every(Number.isFinite)));
  const reservations=[];
  for(const [kind,items]of [['segment',expected.segments],['via',expected.vias]])for(let i=0;i<items.length;i++){
    const v=items[i],isVia=kind==='via',role=powerRole(v,isVia),a=isVia?v.at:v.start,b=isVia?v.at:v.end,r=(isVia?v.diameter:v.width)/2;
    const hit=capsuleHitsCentral(a,b,r);
    if(role==='high_current'){
      if(!isVia&&v.layer==='In1.Cu')reservations.push({kind,index:i,name:v.name,net:v.net,issue:'highCurrentOnIn1'});
      if(hit)reservations.push({kind,index:i,name:v.name,net:v.net,issue:'highCurrentCentralSquare',widthOrDiameter:r*2});
    }else if(POWER_NET.test(v.net)&&hit)warnings.push({id:'sharedPowerNetSignalInsideCentralSquare',kind,index:i,name:v.name,net:v.net,role,qualified:false});
  }
  check('powerLayerAndCentralReservation',reservations.length===0,reservations);
  const tagged=[...expected.segments,...expected.vias].filter(v=>v.kelvinIsolation===true);
  return {schemaVersion:1,revision:'S3_ROUTING_CONTRACT',pass:errors.length===0,checks,errors,warnings,
    sourceSha256:sha(sourceText),boardSha256:boardText?sha(boardText):null,
    counts:{footprints:newList.length,pads:pads.length,nets:nets.size,segments:actual.segments.length,vias:actual.vias.length,zones:children(board,'zone').length},
    allowedMovedReferences:[...MOVABLE],planMetadata:{kelvinIsolationTaggedItems:tagged.length,kelvinIsolationVerified:false,sharedPowerNetSignalWarnings:warnings.length},
    qualification:{geometryContractOnly:true,electricalReviewComplete:false,kelvinReturnQualified:false,noiseQualified:false,currentCapacityQualified:false,fabricationQualified:false},qualified:false};
}
function loadArgs(options){
  for(const k of ['source','board','placements','plan','project'])if(!options[k])throw Error('Required option: '+k);
  const files=Object.fromEntries(['source','board','placements','plan','project'].map(k=>[k,path.resolve(options[k])]));
  const bytes=Object.fromEntries(Object.entries(files).map(([k,p])=>[k,fs.readFileSync(p)]));
  return {files,bytes,sourceText:bytes.source.toString('utf8'),boardText:bytes.board.toString('utf8'),
    placements:JSON.parse(bytes.placements.toString('utf8').replace(/^\uFEFF/,'')),plan:JSON.parse(bytes.plan.toString('utf8').replace(/^\uFEFF/,'')),project:JSON.parse(bytes.project.toString('utf8').replace(/^\uFEFF/,''))};
}
function audit(options){
  const data=loadArgs(options),result=auditData(data);
  result.inputs=Object.fromEntries(Object.entries(data.files).map(([k,p])=>[k,{path:p,sha256:sha(data.bytes[k])}]));
  result.sourceFilesUnchanged=Object.entries(data.files).every(([k,p])=>sha(fs.readFileSync(p))===sha(data.bytes[k]));
  if(!result.sourceFilesUnchanged){result.pass=false;result.errors.push('inputChangedDuringRead');}
  return result;
}
function selfTest(options){
  const data=loadArgs(options),base=auditData(data);assert(base.pass,'Positive board must pass before mutation tests: '+base.errors.join(','));
  const source=parse(data.sourceText),board=parse(data.boardText),tests=[];
  const test=(name,change,expectedId)=>{const d={...data,sourceAst:clone(source),boardAst:clone(board),plan:clone(data.plan),placements:clone(data.placements),project:clone(data.project)};change(d);const r=auditData(d);const pass=!r.pass&&r.errors.some(x=>x===expectedId||x.startsWith(expectedId));tests.push({name,pass,detected:r.errors});assert(pass,name);};
  const fp=(d,r)=>children(d.boardAst,'footprint').find(f=>ref(f)===r);
  test('J2 outlet movement rejected',d=>child(fp(d,'J2'),'at')[1]=String(Number(child(fp(d,'J2'),'at')[1])+.5),'fixedMechanicalOutlet:J2');
  test('pad net mutation rejected',d=>{const q=children(fp(d,'C15'),'pad')[0];child(q,'net')[1]=netName(q)==='GND'?'VMOT':'GND';},'preservedFootprintPadContract:C15');
  test('local pad geometry mutation rejected',d=>{const q=children(fp(d,'C15'),'pad')[0];child(q,'at')[1]=String(Number(child(q,'at')[1])+.01);},'preservedFootprintPadContract:C15');
  test('unplanned track net rejected',d=>{const s=children(d.boardAst,'segment')[0];child(s,'net')[1]=netName(s)==='GND'?'VMOT':'GND';},'exactPlannedSegmentMultiset');
  test('narrow track rejected independently of matching plan',d=>{const s=children(d.boardAst,'segment')[0],key=JSON.stringify(segmentKey(readCopper(d.boardAst).segments[0]));const planned=d.plan.segments.find(v=>JSON.stringify(segmentKey(v))===key);child(s,'width')[1]='0.1';planned.width=.1;},'trackMinimum020');
  test('extra GND zone rejected',d=>d.boardAst.push(['zone',['net','GND'],['layer','F.Cu']]),'noZones');
  test('unapproved MCU movement rejected',d=>child(fp(d,'U1'),'at')[2]=String(Number(child(fp(d,'U1'),'at')[2])+.1),'unchangedPlacement:U1');
  test('extra duplicate copper rejected',d=>d.boardAst.push(clone(children(d.boardAst,'segment')[0])),'exactPlannedSegmentMultiset');
  test('undersized via rejected independently of plan',d=>{const v=children(d.boardAst,'via')[0],key=JSON.stringify(viaKey(readCopper(d.boardAst).vias[0]));const planned=d.plan.vias.find(v=>JSON.stringify(viaKey(v))===key);child(v,'size')[1]='0.5';planned.diameter=.5;},'viaMinimum060_030');
  const add=(d,s)=>{d.plan.segments.push(s);d.boardAst.push(['segment',['start',...s.start.map(String)],['end',...s.end.map(String)],['width',String(s.width)],['layer',s.layer],['net',s.net],['uuid','mutation-only']]);};
  test('high current in central square rejected',d=>add(d,{name:'power_mutation',net:'PHASE_U',layer:'In2.Cu',width:3,start:[93,99],end:[107,99]}),'powerLayerAndCentralReservation');
  test('wide track corner clips square rejected',d=>add(d,{name:'power_mutation',net:'PHASE_U',layer:'In2.Cu',width:3,start:[93,92.6],end:[95,92.6]}),'powerLayerAndCentralReservation');
  test('high current on In1 rejected',d=>add(d,{name:'power_mutation',net:'PHASE_U',layer:'In1.Cu',width:3,start:[115,110],end:[118,110]}),'powerLayerAndCentralReservation');
  test('NC routing rejected even when plan agrees',d=>add(d,{name:'nc_mutation',net:[...padNets(d.boardAst)].find(n=>n.startsWith('unconnected-')),layer:'B.Cu',width:.2,start:[115,110],end:[118,110]}),'noNcRouting');
  return {passed:tests.length,failed:0,writes:0,tests,qualified:false};
}
module.exports={audit,auditData,selfTest,SOURCE08_SHA,readCopper,segmentKey,viaKey,capsuleHitsCentral,powerRole};
if(require.main===module){
  try{const args=process.argv.slice(2),o={};for(const key of ['source','board','placements','plan','project']){const i=args.indexOf('--'+key);if(i>=0)o[key]=args[i+1];}
    const r=audit(o);if(args.includes('--self-test'))r.selfTest=selfTest(o);console.log(JSON.stringify(r,null,2));process.exitCode=r.pass?0:1;
  }catch(e){console.error(e.stack||e.message);process.exitCode=2;}
}
