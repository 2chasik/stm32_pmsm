// Ideal functional sequence model for the independently checked E11 topology.
// No SPICE, analog propagation, metastability, power-ramp or fault-rating claim.
const cases=[];let state={q:0,en:0};
function step(name,{usb=0,nrst=1,dcGood=1,vmGood=1,released=1,en=state.en},expected){
 const clear=!(nrst&&!usb&&dcGood&&vmGood&&released);
 const rising=!state.en&&en;
 if(clear)state.q=0;else if(rising)state.q=1;
 state.en=en;
 const drv=state.q&&en?1:0;
 cases.push({name,inputs:{usb,nrst,dcGood,vmGood,released,en},clear,q:state.q,drv,expected,pass:drv===expected});
}
step('Startup held in reset',{nrst:0,en:0},0);
step('DC settling delay blocks an early edge',{released:0,en:1},0);
step('Release alone cannot arm held-high PB6',{},0);
step('Explicit PB6 low', {en:0},0);
step('Explicit rising edge after release',{en:1},1);
step('PB6 low directly disables',{en:0},0);
step('Normal subsequent arm',{en:1},1);
step('USB insert asynchronously clears while PB6 high',{usb:1},0);
step('USB removal delay',{released:0},0);
step('USB removal with PB6 high stays inhibited',{},0);
step('New low after USB',{en:0},0);
step('New edge after USB',{en:1},1);
step('DC brownout clears',{dcGood:0},0);
step('DC restored, PB6 high',{},0);
step('Low after DC restored',{en:0},0);
step('New edge after DC restored',{en:1},1);
step('Motor bus low while buck still regulated',{vmGood:0},0);
step('Motor bus restored, PB6 high',{},0);
step('Low after motor bus restored',{en:0},0);
step('New edge after motor bus restored',{en:1},1);
step('External reset clears',{nrst:0},0);
step('Reset release, PB6 high',{},0);
step('USB only denies arm even with MCU toggling',{usb:1,dcGood:0,en:0},0);
step('USB only rising edge',{usb:1,dcGood:0,en:1},0);
// Worst corners: TPS3808G01 ±2%, divider ±0.1%, SENSE leakage ±25nA;
// maximum hysteresis 3% of threshold. Buck: TI FB .747.. .782, R3/R4 ±1%.
const thresholdMin=.405*.98*(1+61900*.999/(10000*1.001))-25e-9*61900*1.001;
const thresholdMax=.405*1.02*(1+61900*1.001/(10000*.999))+25e-9*61900*1.001;
const releaseMax=thresholdMax*1.03;
const buckMin=.747*(1+33200*.99/(10000*1.01));
const buckMax=.782*(1+33200*1.01/(10000*.99));
const vmMin=.405*.98*(1+221000*.999/(10000*1.001))-25e-9*221000*1.001;
const vmMax=.405*1.02*(1+221000*1.001/(10000*.999))+25e-9*221000*1.001;
const calculation={fallingNominalV:.405*(1+6.19),thresholdMinV:thresholdMin,thresholdMaxV:thresholdMax,releaseMaxV:releaseMax,buckMinV:buckMin,buckMaxV:buckMax,releaseHeadroomV:buckMin-releaseMax,senseTimeConstantUs:61900*10000/(61900+10000)*1e-9*1e6,vmNominalV:.405*(1+22.1),vmThresholdMinV:vmMin,vmThresholdMaxV:vmMax,vmReleaseMaxV:vmMax*1.03,releaseDelayMs:[12,28],firmwareWaitMs:100};
const pass=cases.every(c=>c.pass)&&releaseMax<buckMin&&buckMax<3.6&&vmMax*1.03<12;
console.log(JSON.stringify({revision:'E11-DRAFT',pass,checks:cases.length+3,cases,calculation,scope:'Ideal logic sequences and component-limit arithmetic only; no measured signals',hardwareQualified:false},null,2));
if(!pass)process.exitCode=1;
