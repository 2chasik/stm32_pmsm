// Manufacturer-model arithmetic review; neither production minima nor bench qualification.
const fs=require('fs'),path=require('path');
const d=path.resolve(__dirname,'../verification/e14');
const out={revision:'E14-DRAFT',pass:true,checks:0,errors:[],hardwareQualified:false,calculations:{}};
const check=(v,m)=>{out.checks++;if(!v){out.pass=false;out.errors.push(m)}};
function csv(file,headers){const text=fs.readFileSync(path.join(d,'sources',file),'utf8');for(const h of headers)check(text.includes(h),file+' missing condition '+h);return text.split(/\r?\n/).filter(l=>/^[-\d]/.test(l)).map(l=>l.split(',').slice(0,2).map(Number));}
const c=out.calculations;
c.capacitors={};
for(const [ref,file,mpn,qty,target] of [
 ['C602','C602-temperature-3p6V-10mVrms.csv','GRM21BR71C475KE51',1,1.5],
 ['C22_C802','C22-temperature-3p6V-10mVrms.csv','GRM32ER71C226KEA8',2,10]]){
 const all=csv(file,[mpn,'In Production','c_temp_capacitance','DC3.6V','AC0.01Vrms']);
 const samples=all.filter(([t])=>t>=-40&&t<=85);
 check(samples[0][0]===-40&&samples.at(-1)[0]===85,'Temperature endpoints '+ref);
 const min=samples.reduce((a,b)=>b[1]<a[1]?b:a),max=samples.reduce((a,b)=>b[1]>a[1]?b:a);
 c.capacitors[ref]={modelMpn:mpn,qty,dcV:3.6,acRmsV:.01,rangeC:[-40,85],samples:samples.length,minAtC:min[0],typicalMinPerPartUF:min[1]*1e6,typicalMaxPerPartUF:max[1]*1e6,toleranceFactor:.9,agingAllocation:.9,modelReserveFactor:.9,designFloorUF:qty*min[1]*1e6*.9*.9*.9,targetUF:target};
 check(c.capacitors[ref].designFloorUF>=target,ref+' model-derived design reserve');
}
c.capacitors.note='Combined bias/temperature model already includes temperature: do not multiply another 0.85 X7R factor. Tolerance, aging allocation and model reserve are design factors, not a manufacturer guarantee. 10mVrms is a model condition, not measured ripple.';
c.capacitors.C22singleWithReserveUF=c.capacitors.C22_C802.designFloorUF/2;
check(c.capacitors.C22singleWithReserveUF<10,'One 22uF part has insufficient chosen reserve');
c.capacitors.C602nominalMaxWithToleranceAndTempUF=4.7*1.1*1.15;
check(c.capacitors.C602nominalMaxWithToleranceAndTempUF<47,'TPS709 output capacitance upper comparison');
const esr=csv('C602-esr-3p6V-minus40C.csv',['GRM21BR71C475KE51','#r,','DC3.6V -40degC']);
const near=esr.reduce((a,b)=>Math.abs(b[0]-1e5)<Math.abs(a[0]-1e5)?b:a);
c.capacitors.C602esr={frequencyHz:near[0],typicalOhm:near[1],comparisonLimitOhm:.2,conditions:'3.6V/-40C; a representative ~100kHz model sample, not an all-frequency or production bound'};
check(near[1]<.2,'TPS709 ESR representative comparison');
c.buck={frequencyHz:{min:595000,typical:700000,max:805000},vfbRangeV:[.747,.765,.782],upperResistorOhm:33200,lowerResistorOhm:10000,resistorTolerance:.01,outputLoadBudgetA:.25,rows:[]};
const b=c.buck;b.outputMaxV=.782*(1+33200*1.01/(10000*.99));b.outputMinV=.747*(1+33200*.99/(10000*1.01));
check(b.outputMaxV<3.6,'Bias model voltage bounds regulated output');
for(const vin of [12,24,30,45.4]){
 // Non-synchronous buck CCM model with conservative diode drop; exclude ringing/core loss.
 const L=22e-6*.8,vd=.9,vsw=0,duty=(b.outputMaxV+vd)/(vin-vsw+vd);
 const ripple=(vin-vsw-b.outputMaxV)*duty/(L*b.frequencyHz.min),peak=.25+ripple/2;
 const row={vin,diodeDropAssumptionV:vd,switchDropAssumptionV:vsw,LminH:L,duty,rippleA:ripple,peakA:peak,copperLossAt25CW:(.25**2+ripple**2/12)*.09965};b.rows.push(row);
 check(peak<.45,'Inductor normal peak '+vin);
}
b.transientInputNote='45.4V is TVS data-sheet pulse clamp comparison, not permission to run continuously there; wiring overshoot is not modeled.';
const capF=c.capacitors.C22_C802.designFloorUF*1e-6;
b.twoCycleDroopAt250mAStepV=2*.25/(595000*capF);
b.energyOvershootAt250mAToZeroV=Math.sqrt(b.outputMaxV**2+22e-6*1.2*.25**2/capF)-b.outputMaxV;
b.idealCapacitiveRippleMaxV=Math.max(...b.rows.map(r=>r.rippleA))/(8*595000*capF);
check(b.twoCycleDroopAt250mAStepV<.05,'First two cycles load-step droop allocation');
check(b.energyOvershootAt250mAToZeroV<.02,'Stored-energy overshoot comparison');
b.limitations='LMR16006 equations 5..8 are first-order sizing, not loop stability simulation; measure light-load ECO ripple, full response, startup and hot current limit. 44uF nominal is within 4.7..100uF starting range.';
c.inductor={mpn:'XAL5050-223MEC',dcrMaxAt25COhm:.09965,isat30PercentTypicalAt25CA:3.6,drvLimitMaxAt12V25CA:1.7,ratio:3.6/1.7,bodyMaxMm:[5.48,5.68,5.1],recommendedPadMm:[1.18,4.7],padCenterPitchMm:3.31,orientation:'Winding-start/dash towards SW',hotFaultQualified:false};
check(c.inductor.ratio>2,'Typical 25C saturation comparison only');
c.currentInputs={pulldownOhm:100000,pulldownTolerance:.01,mcuLeakMaxA:.15e-6,additionalLeakAllocationA:1e-6,estimatedIdleV:(.15e-6+1e-6)*101000,nominalGain:100000/(100000+100),maxLoadPerChannelA:3.6/99000};
check(c.currentInputs.estimatedIdleV<.3,'Allocated passive leakage below DRV SOx VREF+0.3V at VREF=0');
c.currentInputs.note='PC0/2 FT_a and PC1 TT_a leakage comparison within MCU rails; all must remain analog/high impedance with pulls off. Does not protect an actively driven GPIO or guarantee DRV-off leakage. Firmware, ROM entry and reset/ramp behavior require verification.';
c.fuse={mpn:'3403.0284.23',nominalA:10,ratedDCV:125,breakingDCA:1500,voltageDropTypicalAt10AV:.073,meltingI2tTypicalAt100AA2s:180,maxPrearcAt20AS:120,maxPrearcAt100AS:.1,minHoldAt12p5AS:3600,manufacturerTestCopper:{widthMm:7.5,thicknessUm:140},qualified:false};
c.fuse.impliedTypicalResistanceOhm=.073/10;c.fuse.powerAt6AUsingThatResistanceW=36*c.fuse.impliedTypicalResistanceOhm;
c.fuse.rectangular20A120sExposureA2s=20**2*120;
check(c.fuse.rectangular20A120sExposureA2s>180,'Do not confuse typical melting I2t at 100A with moderate-fault clearing');
c.fuse.note='0.263W is only an R comparison from a different current/temperature. 48000 A2s is a rectangular pre-arcing exposure scenario, not total clearing I2t or a cable rating. Source protection/current limiting, actual fuse temperature and total clearing energy remain open.';
c.usbSuspend={previousAllocatedBeforeMcuMicroA:2072,additionalDrivenInputCountScenario:9,poweredInputMaxAt5VMicroA:70,additionalInputScenarioMicroA:9*70,totalScenarioBeforeMcuMicroA:2072+9*70,connectorLimitMicroA:2500,qualified:false};
c.usbSuspend.note='DRV logic input current max is specified with powered VM, not VM=0. This 5V/9-high scenario is a sensitivity check, not the actual 3.3V ROM state. E13 428uA MCU remainder must not be treated as closed because DRV bias paths/off currents were not bounded.';
check(c.usbSuspend.totalScenarioBeforeMcuMicroA>2500,'Suspend allocation not proved by previous budget');
out.inheritedEvidence='E13 USB/cable arithmetic is preserved; this report supersedes its buck-frequency/capacitance assumptions and qualifies its suspend budget. It is not a rerun of all E13 calculations.';
console.log(JSON.stringify(out,null,2));if(!out.pass)process.exitCode=1;
