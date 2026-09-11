// Read-only E9 placement comparison. Never saves CAD, invokes KiCad, applies
// design rules, or returns current/thermal/impedance/fabrication qualification.
// CLI (defaults to U):
//   node hardware/controller/tools/measure_power_placement.js <board> [<comparison-board> ...]
//   node hardware/controller/tools/measure_power_placement.js --phase V <board>
// API: analyzeBoard(boardPath, 'U' | 'V' | 'W', optionalVirtualPlacements).
// Optional virtual placements are explicitly returned, are memory-only, and
// support translation/rotation on the existing face; they are not saved CAD.
//
// Distances minimize over all actual copper pads of each requested terminal.
// The nearest center pair and nearest rectangular-envelope pair can differ;
// both are reported. Envelopes are pad-oriented rectangles, not exact copper
// shapes or axis-aligned boxes. Rounded corners, holes/custom cutouts, copper
// width, obstructions, via layers, and real return paths need separate review.
// Straight crossings use the closest-envelope pair's pad centers and omit
// same-net copper. Absence of crossings does not certify a usable route or
// Kelvin separation. Hull area uses unweighted means of terminal pad centers;
// it measures placement spread, not actual or electromagnetic loop area.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const {parse, children} = require('./schematic_static.js');
const child=(a,k)=>children(a,k)[0], value=(a,k)=>child(a,k)?.[1];
const round=x=>Math.round(x*1e6)/1e6;
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const rotate=(p,degrees)=>{const t=degrees*Math.PI/180,c=Math.cos(t),s=Math.sin(t);return [p[0]*c+p[1]*s,-p[0]*s+p[1]*c];};
const shift=(a,b)=>[a[0]+b[0],a[1]+b[1]];
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function pointSegment(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));return distance(p,[a[0]+t*dx,a[1]+t*dy]);}
function within(p,poly){let sign=0;for(let i=0;i<poly.length;i++){const v=cross(poly[i],poly[(i+1)%poly.length],p);if(Math.abs(v)<1e-9)continue;if(sign&&Math.sign(v)!==sign)return false;sign=Math.sign(v);}return true;}
function intersects(a,b,c,d){const abC=cross(a,b,c),abD=cross(a,b,d),cdA=cross(c,d,a),cdB=cross(c,d,b);return abC*abD<0&&cdA*cdB<0||[pointSegment(a,c,d),pointSegment(b,c,d),pointSegment(c,a,b),pointSegment(d,a,b)].some(n=>n<1e-9);}
function polygonGap(a,b){if(within(a[0],b)||within(b[0],a))return 0;let gap=Infinity;for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++){const aa=a[i],ab=a[(i+1)%a.length],ba=b[j],bb=b[(j+1)%b.length];if(intersects(aa,ab,ba,bb))return 0;gap=Math.min(gap,pointSegment(aa,ba,bb),pointSegment(ab,ba,bb),pointSegment(ba,aa,ab),pointSegment(bb,aa,ab));}return gap;}
function hull(points){const p=[...new Map(points.map(p=>[p.join(','),p])).values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);if(p.length<3)return p;const half=a=>{const h=[];for(const p of a){while(h.length>1&&cross(h.at(-2),h.at(-1),p)<=0)h.pop();h.push(p);}return h;};const a=half(p),b=half([...p].reverse());return a.slice(0,-1).concat(b.slice(0,-1));}
const area=poly=>Math.abs(poly.reduce((sum,p,i)=>sum+p[0]*poly[(i+1)%poly.length][1]-p[1]*poly[(i+1)%poly.length][0],0)/2);
const centroid=pads=>{const sum=pads.reduce((a,p)=>[a[0]+p.at[0],a[1]+p.at[1]],[0,0]);return sum.map(x=>x/pads.length);};
function analyzeBoard(file, phase='U', virtualPlacements={}){
  const bytes=fs.readFileSync(file),ast=parse(bytes.toString('utf8')),fps=new Map(),pads=[];
  for(const f of children(ast,'footprint')){
    const ref=children(f,'property').find(p=>p[1]==='Reference')?.[2],fpAt=child(f,'at').slice(1).map(Number),originalAngle=fpAt[2]||0;
    const override=virtualPlacements[ref],angle=override?.angle===undefined?originalAngle:override.angle;
    if(override?.at){fpAt[0]=override.at[0];fpAt[1]=override.at[1];}
    const fp={ref,at:fpAt.slice(0,2),angle,layer:value(f,'layer'),pads:[]};
    for(const p of children(f,'pad')){
      const layers=child(p,'layers')?.slice(1)||[];if(!p[1]||!layers.some(l=>l.endsWith('.Cu')))continue;
      const pa=child(p,'at').slice(1).map(Number),size=child(p,'size').slice(1).map(Number),at=shift(fp.at,rotate(pa,angle));
      const padAngle=(pa[2]===undefined?originalAngle:pa[2])+angle-originalAngle;
      const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(v=>shift(at,rotate([v[0]*size[0]/2,v[1]*size[1]/2],padAngle)));
      const pad={ref,pin:p[1],net:child(p,'net')?.at(-1),uuid:value(p,'uuid'),at,size,angle:padAngle,layers,corners};
      fp.pads.push(pad);pads.push(pad);
    }fps.set(ref,fp);
  }
  const config={U:{qh:'Q1',ql:'Q2',rh:'R201',rl:'R202',sh:'R207',caps:['C_BUS2','C_BUS3'],gh:'GHA',gl:'GLA',sp:'SPA',j2:'1'},V:{qh:'Q3',ql:'Q4',rh:'R203',rl:'R204',sh:'R208',caps:['C_BUS7','C_BUS8'],gh:'GHB',gl:'GLB',sp:'SPB',j2:'2'},W:{qh:'Q5',ql:'Q6',rh:'R205',rl:'R206',sh:'R209',caps:['C_BUS9','C_BUS10'],gh:'GHC',gl:'GLC',sp:'SPC',j2:'3'}}[phase];
  if(!config)throw Error('Unknown phase');const c=config,ph='PHASE_'+phase;
  const pick=(ref,predicate)=>{const list=fps.get(ref)?.pads.filter(predicate);if(!list?.length)throw Error('Missing terminal '+ref);return list;};
  const net=(ref,n)=>pick(ref,p=>p.net===n),pin=(ref,n)=>pick(ref,p=>p.pin===n);
  const groups={qhDrain:net(c.qh,'VMOT'),qhSource:net(c.qh,ph),qlDrain:net(c.ql,ph),qlSource:net(c.ql,c.sp),shuntSense:net(c.sh,c.sp),shuntGround:net(c.sh,'GND')};
  const endpoints=p=>({ref:p.ref,pin:p.pin,net:p.net,at:p.at.map(round),uuid:p.uuid});
  function link(label,a,b){let minCenter=Infinity,minGap=Infinity,pair,centerPair;for(const x of a)for(const y of b){const center=distance(x.at,y.at);if(center<minCenter){minCenter=center;centerPair=[x,y];}const gap=polygonGap(x.corners,y.corners);if(gap<minGap){minGap=gap;pair=[x,y];}}
    const commonCopper=pair[0].layers.filter(l=>l.endsWith('.Cu')&&pair[1].layers.includes(l));
    const crossed=pads.filter(p=>commonCopper.some(l=>p.layers.includes(l))&&!pair.some(q=>q.uuid===p.uuid||q.net===p.net)
      &&(within(pair[0].at,p.corners)||within(pair[1].at,p.corners)||p.corners.some((a,i)=>intersects(pair[0].at,pair[1].at,a,p.corners[(i+1)%p.corners.length]))));
    return {label,minPadCenterDistanceMM:round(minCenter),closestCenterPair:centerPair.map(endpoints),minRectangleEnvelopeGapMM:round(minGap),closestEnvelopePair:pair.map(endpoints),sameCopperLayer:commonCopper,
      straightCenterSegmentOtherNetEnvelopeCrossings:crossed.map(p=>({ref:p.ref,pin:p.pin,net:p.net}))};
  }
  const shared=[link('highSource_to_lowDrain_PHASE',groups.qhSource,groups.qlDrain),link('lowSource_to_shuntSPA',groups.qlSource,groups.shuntSense)];
  const caps=c.caps.map(ref=>{
    const plus=net(ref,'VMOT'),minus=net(ref,'GND');const edges=[link('capPlus_to_highDrain',plus,groups.qhDrain),...shared,link('shuntGround_to_capMinus',groups.shuntGround,minus)];
    const vertices=[plus,groups.qhDrain,groups.qhSource,groups.qlDrain,groups.qlSource,groups.shuntSense,groups.shuntGround,minus].map(centroid);
    return {ref,externalLinks:edges,externalCenterDistanceSumMM:round(edges.reduce((s,e)=>s+e.minPadCenterDistanceMM,0)),externalEnvelopeGapSumMM:round(edges.reduce((s,e)=>s+e.minRectangleEnvelopeGapMM,0)),worstExternalCenterLinkMM:Math.max(...edges.map(e=>e.minPadCenterDistanceMM)),terminalCenterHullAreaMM2:round(area(hull(vertices))),commonLayerLinks:edges.filter(e=>e.sameCopperLayer.length).length};
  });
  // E9 symbol pins SNA=12, SNB=13, SNC=22. Do not use whichever GND pad is
  // nearest: the negative Kelvin input is a specific amplifier terminal.
  const snPin={U:'12',V:'13',W:'22'}[phase];
  const gates=[link('highGateR_to_highGate',net(c.rh,'Net-('+c.qh+'-G)'),pin(c.qh,'1')),link('lowGateR_to_lowGate',net(c.rl,'Net-('+c.ql+'-G)'),pin(c.ql,'1')),link('driverGH_to_highGateR',net('U2',c.gh),net(c.rh,c.gh)),link('driverGL_to_lowGateR',net('U2',c.gl),net(c.rl,c.gl)),link('highSourceReturn_to_driverSH',groups.qhSource,net('U2',ph)),link('shuntSPA_to_driverSP',groups.shuntSense,net('U2',c.sp)),link('shuntGround_to_driverSN',groups.shuntGround,pin('U2',snPin))];
  const output=link('phaseBranch_to_J2',groups.qhSource.concat(groups.qlDrain),pin('J2',c.j2));
  const selected=[c.qh,c.ql,c.rh,c.rl,c.sh,...c.caps,'J2'];
  return {board:path.resolve(file),sha256:crypto.createHash('sha256').update(bytes).digest('hex'),phase,qualified:false,virtualPlacements,
    metricDefinition:'No thresholds. Each link independently minimizes over copper-pad pairs. Oriented rectangular envelopes approximate copper and underestimate rounded-corner separation; center and envelope minima can select different pairs. Crossings follow closestEnvelopePair centers and omit same-net copper, so they do not establish routing/Kelvin separation or clearance. Links are placement indicators, not routed length/resistance/inductance. Hull uses unweighted terminal pad-center means and is not electromagnetic loop area.',
    footprints:selected.map(ref=>{const f=fps.get(ref);return {ref,at:f.at.map(round),angle:f.angle,layer:f.layer,pads:f.pads.map(p=>({pin:p.pin,net:p.net,at:p.at.map(round),size:p.size,angle:p.angle,layers:p.layers,uuid:p.uuid}))};}),caps,gates,output};
}
module.exports={analyzeBoard};
if(require.main===module){
  const args=process.argv.slice(2),files=[];let phase='U';
  for(let i=0;i<args.length;i++){
    if(args[i]==='--phase'){phase=args[++i];if(!['U','V','W'].includes(phase))throw Error('--phase requires U, V or W');}
    else if(args[i].startsWith('--'))throw Error('Unknown option: '+args[i]);
    else files.push(args[i]);
  }
  if(!files.length)throw Error('Provide one or more PCB paths');
  console.log(JSON.stringify(files.map(f=>analyzeBoard(f,phase)),null,2));
}
