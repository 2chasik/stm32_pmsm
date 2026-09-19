// Electrical arithmetic/ideal-state checks for E12. Not SPICE or hardware qualification.
const result={revision:'E12-DRAFT',pass:true,checks:0,failures:[],states:[],calculations:{},hardwareQualified:false};
function check(ok,msg){result.checks++;if(!ok){result.pass=false;result.failures.push(msg)}}
for(const dc of [false,true])for(const usb of [false,true])for(const reset of [false,true])for(const vmotGood of [false,true]){
 const clear=dc&&vmotGood&&!usb&&!reset;
 const state={dc,usb,reset,vmotGood,encoderPowered:dc,signalConnected:clear,drvReferenceOn:clear,armStillRequiresNewEdge:true};
 check(!usb||(!state.signalConnected&&!state.drvReferenceOn),'USB must isolate peripherals');
 check(dc||(!state.encoderPowered&&!state.signalConnected&&!state.drvReferenceOn),'USB cannot power encoder');
 result.states.push(state);
}
// U701 IOZ/Ioff max 1uA; use resistor maximum, not nominal, for off voltage.
const pullMax=100e3*1.01,leak=1e-6;
result.calculations.encoderPortOffVoltageV=leak*pullMax;
check(leak*pullMax<0.3,'Encoder-side pin remains below 0.3V for specified switch leakage alone');
result.calculations.adcOffVoltageV=leak*pullMax;
check(leak*pullMax<0.3,'ADC-side off voltage for specified switch leakage alone');
// Exact divider including U701 Ron and R709: solve loaded two-node resistive network.
const scale=(hi,lo,pull,ron)=>1+hi/lo+hi/pull+ron*(1+hi/lo)/pull;
const scales=[];
for(const hi of [148500,151500])for(const lo of [9900,10100])for(const pull of [99000,101000])for(const ron of [0,9])scales.push(scale(hi,lo,pull,ron));
const min=Math.min(...scales),max=Math.max(...scales);
result.calculations.busDivider={nominalScale:scale(150000,10000,100000,0),scaleMin:min,scaleMax:max,at30V:{min:30/max,max:30/min},sourceResistanceMaxOhm:((151500*10100/(151500+10100)+9)*101000)/(151500*10100/(151500+10100)+9+101000),filterCapNominalF:10e-9};
check(30/min<3,'ADC below 3V for review envelope 30V, including resistor tolerances');
check(min>17&&max<18,'Firmware divider contract must be 17.5 with calibration, not 16');
const sourceR=result.calculations.busDivider.sourceResistanceMaxOhm;
result.calculations.adcInputLeakageErrorAt1uA={adcV:sourceR*1e-6,busV:sourceR*1e-6*max,assumedCombinedLeakageA:1e-6};
result.calculations.filterNominalTimeConstantS=(9375*100000/(9375+100000))*10e-9;
result.calculations.powerLedCurrentCeilingA=3.431/(10000*0.99);
check(result.calculations.powerLedCurrentCeilingA<0.00035,'Power LED bounded at 350uA even with zero LED forward drop');
result.calculations.vref={loadAssumptionA:0.003+3.431/9900,onResistanceStressAssumptionOhm:0.5,dropStressV:(0.003+3.431/9900)*0.5,qodTypicalOhm:24,externalQodOhm:100,outputCapNominalF:100e-9,nominal90To10DischargeS:2.2*(124*10000/(124+10000))*100e-9};
check(result.calculations.vref.dropStressV<0.002,'VREF drop under 2mV under stated load/Ron assumptions');
result.limitations=[
 'Ideal states omit delays, brownout intervals, metastability and power ramp behavior.',
 'U701 rated -40..85C; board temperature envelope cannot exceed it without part replacement.',
 '1uA calculations cover specified switch leakage only, not board contamination or all IC input leakage.',
 'TPS22919 Ron stress estimate uses the 1.8V/125C table value; actual 3.3V rail/drop must be measured.',
 'TPS22919 rise/discharge timing values are typical; 100ms firmware wait is a design contract, not a datasheet max proof.',
 'ADC scale and added source impedance require firmware calibration and adequate STM32 sampling time.',
 'No USB suspend/current/inrush/host-backfeed, L1/F1/TVS or physical qualification is implied.'
];
console.log(JSON.stringify(result,null,2));if(!result.pass)process.exitCode=1;
