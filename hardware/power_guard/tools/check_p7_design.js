'use strict';
// Electrical design allocations for prototype layout. No measurements fabricated.
const slew=require('./check_slew_startup'), thermal=require('./check_input_protection');
const ep=(n,t)=>[n*(1-t),n*(1+t)], combos=ds=>ds.reduce((r,d)=>r.flatMap(a=>d.map(x=>[...a,x])),[[]]);
const range=(ds,f)=>{const v=combos(ds).map(r=>f(...r));return {min:Math.min(...v),max:Math.max(...v),corners:v.length}};
const precision=.001+25e-6*75;
const bias=range([[1.20,1.28],ep(70600,precision),ep(10000,precision),[-100e-9,100e-9]],(v,a,b,i)=>v*(1+a/b)+i*a);
const threshold=(ref,fb)=>range([ref,[-.004,.004],ep(101000,precision),ep(10300,precision),ep(1e6,precision),fb,[-50e-9,50e-9]],(v,o,a,b,c,f,i)=>(v+o)*(1+a/b+a/c)-f*a/c+i*a);
const on=threshold([2.48,2.52],[0,.1]),off=threshold([2.48,2.52],[bias.min-.1,bias.max]);
// KCL inverse with independent input bias; each comparator's threshold is separately swept.
function window(which,thresholdV){return range([ep(54900,precision),ep(825,precision),ep(10000,precision),thresholdV,[-25e-9,25e-9],[-15e-9,15e-9]],(a,b,c,v,i,j)=>{
 if(which==='UV'){const w=(v-b*j)/(1+b/c);return v+a*((v-w)/b+i)}
 const u=v+b*(v/c+j);return u+a*((u-v)/b+i);
});}
const uvRise=window('UV',[.396,.404]),uvFall=window('UV',[.387,.400]),ovRise=window('OV',[.396,.404]),ovFall=window('OV',[.387,.400]);
const degradedOn=threshold([uvFall.min,2.52],[0,.1]);
const start=slew.run({senseOhm:.004,senseTolerance:.17,timerCapacitanceF:10e-9,slewCapacitanceF:300e-9,slewEffectiveTolerance:.20,loadsW:[0,9]});
const cable={mpn:'igus CF9.15.02',crossSectionMm2:1.5,oneWayM:1.5,ambientMaxC:40,loadedCores:2,unbundled:true,manufacturerBaseA:21,derating40C:.91};
cable.capacityA=cable.manufacturerBaseA*cable.derating40C;
// Flexible class-6 1.5mm2 IEC60228 resistance upper screen 13.7 ohm/km at20C.
cable.loopOhmAt100C=2*cable.oneWayM*13.7/1000*(1+.00393*80);
cable.dropAt6A=cable.loopOhmAt100C*6;cable.lossAt6A=cable.loopOhmAt100C*36;
const faultTime=start.timer.faultFromZeroS.max+.001;
const worstFaultW=Math.max(...start.shortStress.map(s=>s.sensitivityUpperPowerW));
const hot={mountingBaseLimitC:85,turnoffTailAllocationS:.001,totalFaultScreenS:faultTime,graphZthKperW:thermal.zthGraph(faultTime),graphMargin:1.2};
hot.faultTjScreenC=85+worstFaultW*hot.graphZthKperW*1.2;
hot.startupPeakW=Math.max(...start.cases.map(c=>c.peakFetPowerW));hot.startupUpperTjC=85+hot.startupPeakW*.51*1.2;
const brake={resistor:'Ohmite HS100 10R F',ohm:10,resistanceAcceptanceFraction:.03,heatsink:'AH50600V05000FE',ambientLimitC:40,normalRegenPeakW:50,eventBudgetJ:5,averageBudgetW:10,loopDelayAllocationS:50e-6};
brake.minimumOnAbsorptionW=degradedOn.min**2/(brake.ohm*(1+brake.resistanceAcceptanceFraction));
brake.maximumInstantaneousW=28**2/(brake.ohm*(1-brake.resistanceAcceptanceFraction));
brake.mountedDeratedContinuousW=100*(200-40)/(200-25);
brake.delayHeadroomS=.5*384e-6*(28**2-on.max**2)/brake.normalRegenPeakW;
brake.localIsolatedCapacitorHeadroomJ=.5*384e-6*(30**2-28**2);
const req=range([[bias.min,bias.max],ep(12000,.01),ep(8200,.01),[-100e-6,100e-6]],(v,a,b,i)=>(v/a-i)/(1/a+1/b));
const pg={maxSinkA:2.52/(68000*.99)+5e-6,maxQualifiedSinkA:50e-6,nominalDelayS:100e-9*1.6/3e-6};
const checks=[];const check=(name,ok)=>checks.push({name,pass:!!ok});
check('216 prescribed startup corners fit limit',start.summary.screenFailCount===0);
check('10A total peak remains below minimum current limit',start.conditions.currentLimitsA.min>10);
check('Cable ampacity exceeds total current-limit maximum including17percent Rs envelope',cable.capacityA>start.conditions.currentLimitsA.max);
check('Startup thermal upper screen below165C',hot.startupUpperTjC<165);check('Fault thermal screen below165C under1ms tail allocation',hot.faultTjScreenC<165);
check('Healthy ref can release UV monitor',2.48>uvRise.max);check('Healthy ref does not enter OV monitor',2.52<ovRise.min);check('Healthy ref can recover from OV',2.52<ovFall.min);
check('No false braking below25.2V down to falling UV trip',degradedOn.min>25.2);
check('Brake on below28V',on.max<28);check('PG pullup within50uA sink spec',pg.maxSinkA<pg.maxQualifiedSinkA);
check('Open clamp high exceeds2.4V and staysbelow5.5V',req.min>2.4&&req.max<5.5);
check('50W regen below absorption atlowestON',brake.minimumOnAbsorptionW>50);
check('Resistor pulse never relies on overload rating under28V',brake.maximumInstantaneousW<brake.mountedDeratedContinuousW);
check('50us loop budget belowenergyheadroom',brake.loopDelayAllocationS<brake.delayHeadroomS);
const out={revision:'P7',pass:checks.every(c=>c.pass),checks,biasV:bias,brakeOnV:on,brakeOffV:off,window:{uvRise,uvFall,ovRise,ovFall,degradedOn},currentLimitA:start.conditions.currentLimitsA,cable,hot,brake,brakeRequestHighV:req,pg,startupSummary:start.summary,
 allocationLimits:['Rs +/-17% combines initial1%, TCR150ppm/C at75C excursion and load-life1%+0.5mOhm; layout Kelvin required. This does not guarantee arbitrary ageing.',
 'C31/C34/C35 three GRM31C5C2A104JA01L total300nF;20percent effective envelope includes tolerance5%, thermal0.3%, endurance3%, solder2.5% and reserve; inspect damaged components separately.',
 '82k PLIM +/-30% sensitivity is an engineering screen, not an IC guaranteed full-temperature accuracy.',
 'CdV gate-current model excludes PNP leakage and feedback transients; startup9W and1ms tail are bench acceptance limits.',
 '50us brake loop, 384uF bus minimum,3percent hot resistor resistance and85C FET mounting base are acceptance allocations, not measured results.',
 'Negative bus clamp at fast circuit-breaker peak needs PCB parasitic/transient validation;30A diode VF spec is not a40A clamp guarantee.',
 'Local isolated joint energy is NOT qualified.22.272mJ cap headroom is not motor/load energy and excludes inductive spikes. Full-arm payload/speed are unknown.',
 'USB ROM/suspend and reverse source behaviour remain measurements to perform; no motor ARM or manufacturing release.']};
console.log(JSON.stringify(out,null,2));if(!out.pass)process.exitCode=1;
