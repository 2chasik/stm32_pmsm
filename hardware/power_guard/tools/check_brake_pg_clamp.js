'use strict';

// P6 design candidate only. No CAD, filesystem, network or hardware writes.
// PG directly clamps BRAKE_REQ instead of passing through comparator B.
// Input-current and feedback-voltage ranges are ALLOCATIONS, not guaranteed IC
// limits. Static consistency is not startup/ref-settling qualification.
const DEFAULTS = Object.freeze({
  pullupOhm: 12000, pulldownOhm: 8200,
  resistorInitial: 0.01, resistorTcr: 100e-6, deltaC: 65,
  biasMinV: 9.67513159739621, biasMaxV: 10.178501423196519,
  externalCurrentAbsA: 100e-6,
  pgLowMaxV: 0.4, pgSinkTestA: 1e-3, pgRecommendedMaxV: 5,
  driverLowV: 1, driverHighV: 2.4,
  pgRiseMinRatio: 0.85, pgFallMinRatio: 0.83,
  comparatorOffsetSupplyMinV: 5,
});
const endpoints = (v,t) => [v*(1-t),v*(1+t)];
function extrema(dimensions, fn) {
  let min=Infinity,max=-Infinity,count=0;
  function each(i, row) {
    if (i===dimensions.length) {
      const v=fn(...row); if(!Number.isFinite(v))throw Error('Non-finite corner');
      min=Math.min(min,v);max=Math.max(max,v);count++;return;
    }
    for(const v of dimensions[i])each(i+1,[...row,v]);
  }
  each(0,[]);return {min,max,count};
}
function calculate(overrides={}) {
  if(!overrides || typeof overrides!=='object' || Array.isArray(overrides))throw Error('Named overrides required');
  for(const k of Object.keys(overrides))if(!(k in DEFAULTS))throw Error('Unknown parameter: '+k);
  const p={...DEFAULTS,...overrides};
  for(const [k,v] of Object.entries(p))if(!Number.isFinite(v)||v<0)throw Error('Invalid '+k);
  if(!p.pullupOhm||!p.pulldownOhm||p.biasMinV>p.biasMaxV)throw Error('Invalid range');
  const tolerance=p.resistorInitial+p.resistorTcr*p.deltaC;
  if(tolerance>=1)throw Error('Invalid tolerance');
  const rt=endpoints(p.pullupOhm,tolerance),rb=endpoints(p.pulldownOhm,tolerance);
  // Positive i is current leaving the node; negative i is injection.
  const released=extrema([rt,rb,[p.biasMinV,p.biasMaxV],[-p.externalCurrentAbsA,p.externalCurrentAbsA]],
    (t,b,v,i)=>v*b/(t+b)-i*t*b/(t+b));
  // Conservative clamp sink: omit pulldown assistance and allow injection.
  const clampCurrentMaxA=p.biasMaxV/rt[0]+p.externalCurrentAbsA;
  const pgEarliestRiseBiasV=p.pgRiseMinRatio*p.biasMinV;
  const pgLatestFallBiasV=p.pgFallMinRatio*p.biasMinV;
  const precise=0.001+25e-6*65;
  const schmitt=(lo,hi)=>extrema([endpoints(100000,precise),endpoints(10300,precise),
    endpoints(1000000,precise),[2.48,2.52],[-0.004,0.004],[-50e-9,50e-9],[lo,hi]],
    (t,b,h,ref,os,ib,fb)=>(ref+os)*(1+t/b+t/h)-fb*t/h+ib*t);
  const on=schmitt(0,0.1),off=schmitt(9.5,10.3);
  // Same-temperature nominal counterexample of incomplete REF settling:
  // B says ready at BIAS=9V,VREF=2.20V but A can request braking at BUS=25.2V.
  // No claim this waveform occurs in the actual LM4040/TPS7A16 circuit.
  const refCounterexample={biasV:9,referenceV:2.2,busV:25.2};
  refCounterexample.readyV=refCounterexample.referenceV/2;
  refCounterexample.qualifierV=refCounterexample.biasV*10000/85000;
  refCounterexample.referenceReady=refCounterexample.readyV>refCounterexample.qualifierV;
  refCounterexample.onThresholdV=refCounterexample.referenceV*(1+100000/10300+100000/1000000);
  refCounterexample.brakeRequest=refCounterexample.busV>refCounterexample.onThresholdV;
  const checks=[
    ['released_high',released.min>p.driverHighV],
    ['released_pg_voltage',released.max<p.pgRecommendedMaxV],
    ['pg_clamp_low',p.pgLowMaxV<p.driverLowV],
    ['pg_clamp_current',clampCurrentMaxA<=p.pgSinkTestA],
    ['pg_rise_above_offset_supply',pgEarliestRiseBiasV>p.comparatorOffsetSupplyMinV],
    ['pg_fall_above_offset_supply',pgLatestFallBiasV>p.comparatorOffsetSupplyMinV],
    ['unchanged_threshold_order',25.2<off.min&&off.max<on.min&&on.max<28],
  ].map(([id,pass])=>({id,pass}));
  return {scope:'P6 proposed PG clamp DC screen; CAD not changed by this tool',parameters:p,
    tolerance,released,clampCurrentMaxA,pgEarliestRiseBiasV,pgLatestFallBiasV,
    on,off,refCounterexample,checks,allAllocatedScreensPass:checks.every(c=>c.pass),
    qualified:false,openConditions:[
      'PG function requires MOTOR_BUS >=3V; rapid collapse and stored BIAS are outside this static proof',
      'PG deassertion delay, startup delay and reference settling are not bounded here',
      '100uA node-current allocation and UCC logic behavior below recommended VDD need validation',
      'Reference ready comparator is not an absolute VREF window detector; see counterexample',
      'Q2 gate waveform, cold-start regenerative energy, fault tolerance and thermal tests remain open',
    ]};
}
function selfTest(){
  const assert=require('node:assert/strict'),tests=[];
  const test=(name,fn)=>{fn();tests.push({name,pass:true});};
  const r=calculate(),near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9);
  test('allocated screens pass',()=>assert.equal(r.allAllocatedScreensPass,true));
  test('not qualified',()=>assert.equal(r.qualified,false));
  test('temperature tolerance',()=>near(r.tolerance,0.0165));
  test('independent on min',()=>near(r.on.min,26.62033047666063));
  test('independent on max',()=>near(r.on.max,27.416585163250897));
  test('independent off min',()=>near(r.off.min,25.601574610808488));
  test('independent off max',()=>near(r.off.max,26.4652565757086));
  test('all divider corners',()=>assert.equal(r.released.count,16));
  test('input load is included',()=>assert.ok(calculate({externalCurrentAbsA:0}).released.min>r.released.min));
  test('ref counterexample preserved',()=>assert.ok(r.refCounterexample.referenceReady&&r.refCounterexample.brakeRequest));
  const bad=(name,p,id)=>test(name,()=>assert.equal(calculate(p).checks.find(c=>c.id===id).pass,false));
  bad('old 4k7 overloads PG',{pullupOhm:4700},'pg_clamp_current');
  bad('large bottom overstresses PG',{pulldownOhm:100000},'released_pg_voltage');
  bad('small bottom loses high',{pulldownOhm:1000},'released_high');
  bad('excess current allocation rejected',{externalCurrentAbsA:0.001},'released_high');
  bad('wrong supply window rejected',{biasMinV:4},'pg_rise_above_offset_supply');
  test('invalid resistor',()=>assert.throws(()=>calculate({pullupOhm:0})));
  test('nonfinite value',()=>assert.throws(()=>calculate({deltaC:NaN})));
  test('unknown key',()=>assert.throws(()=>calculate({wrong:1})));
  test('reversed supply',()=>assert.throws(()=>calculate({biasMinV:11})));
  test('nominal divider identity',()=>{const n=calculate({biasMinV:10,biasMaxV:10,resistorInitial:0,resistorTcr:0,externalCurrentAbsA:0});near(n.released.min,10*8200/20200);});
  return {pass:true,testCount:tests.length,tests};
}
module.exports={DEFAULTS,calculate,selfTest};
if(require.main===module){
  const args=process.argv.slice(2);
  if(args.some(a=>!['--self-test','--strict'].includes(a))){process.stderr.write('Usage: check_brake_pg_clamp.js [--self-test] [--strict]\n');process.exitCode=2;}
  else{const result=args.includes('--self-test')?selfTest():calculate();console.log(JSON.stringify(result,null,2));
    if(args.includes('--strict'))process.exitCode=1;
    else if(result.allAllocatedScreensPass===false)process.exitCode=1;}
}
