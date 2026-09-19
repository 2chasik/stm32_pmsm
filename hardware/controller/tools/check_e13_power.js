// Conditional design arithmetic, not a simulated or measured circuit.
const fs=require('fs');const out={revision:'E13-DRAFT',pass:true,checks:0,errors:[],hardwareQualified:false,calculations:{}};
const check=(ok,msg)=>{out.checks++;if(!ok){out.pass=false;out.errors.push(msg)}};
const calc=out.calculations;
calc.usb={connectorMinV:4.35,connectorMaxV:5.25,serviceTargetA:0.045,switchLimitMinA:0.050,switchLimitMaxA:0.100,
 note:'45mA is a required measured operating budget, not a proved ROM maximum. Current-limit rating excludes input IQ and connector bleed.'};
// Guard resistances use published max values at the specified test voltages.
calc.usb.guardDropV=0.05*(0.120+0.135);
calc.usb.ldoInputMinV=4.35-calc.usb.guardDropV;
calc.usb.ldoDropoutComparisonV=calc.usb.ldoInputMinV-3.3*1.01-0.650;
check(calc.usb.ldoDropoutComparisonV>0.30,'USB LDO 50mA headroom comparison');
calc.usb.ldoLossW=(5.25-3.3)*0.045;
calc.usb.ldoRiseC=calc.usb.ldoLossW*212.1;
check(calc.usb.ldoRiseC<20,'USB nominal-load thermal comparison');
calc.usb.switchPlusExternalMaxA=0.1+0.00014+0.0000003+5.25/(22000*0.99)+5.25/(1010000*0.99);
check(calc.usb.switchPlusExternalMaxA>0.1,'Do not advertise hard 100mA connector cap');
calc.usb.reverseLeakAssumptionA=8e-6;
calc.usb.connectorSteadyV=8e-6*22000*1.01;
check(calc.usb.connectorSteadyV<0.2,'U801 specified leakage alone held below 0.2V');
calc.usb.reverseCaveat='LM66100 VOUT-VIN<=5.5V, CE>VIN+80mV, -40..105C. Excludes ESD/PCB/data leakage and removal transient; RCB activation 0.5A typ/1A max is not zero-backflow.';
calc.usb.directInputCapNominalF=0.1e-6+0.1e-6;
calc.usb.directInputChargeMaxC=calc.usb.directInputCapNominalF*1.1*5.25;
check(calc.usb.directInputChargeMaxC<2e-6,'Small unswitched bypass charge');
calc.usb.downstreamChargeScenarioC=1e-6*5.25+30e-6*3.3;
calc.usb.startupScenarioS=calc.usb.downstreamChargeScenarioC/(0.050-0.045);
check(calc.usb.startupScenarioS>0.02,'Near-limit load can take >20ms; do not use unloaded rise-time as guarantee');
const standing={ldoAllocation:350,muxAllocation:25,supervisorsAllocation:15,logicAllocation:40,usbSwitchAllocation:30,canStandbyMaxAt85C:15,referenceSwitchAllocation:5,leakageReserve:100,
 powerLedZeroVf:3.43069/9900*1e6,pullups47k:2*3.43069/(47000*.99)*1e6,usbOutputBleed:3.43069/99000*1e6,ntcZeroOhms:3.43069/9900*1e6,
 connectorBleed:5.25/21780*1e6,detectDivider:5.25/(1010000*.99)*1e6,inputLimiterAllocation:140,idealDiodeMax:0.3,usbPullupAllocation:230};
calc.suspend={allocationsMicroA:standing,totalBeforeMcuMicroA:Object.values(standing).reduce((a,b)=>a+b,0),limitMicroA:2500,qualified:false};
calc.suspend.mcuAvailableMicroA=2500-calc.suspend.totalBeforeMcuMicroA;
check(calc.suspend.mcuAvailableMicroA>400,'Conditional suspend MCU budget');
calc.suspend.caveat='Allocations are not all manufacturer maximums. ROM suspend behavior and total connector current require measurement; D3 must be off and CAN standby. No USB compliance claim.';
calc.pullups={savingAt3V3A:2*3.3*(1/10000-1/47000),highLevelLeakBudgetA:(3.17-2.4)/(47000*1.01),note:'HIGH must remain >=2.4V; total sink leakage per node must stay below this budget. Edge/ramp validation required.'};
check(calc.pullups.highLevelLeakBudgetA>16e-6,'Pull-up leakage budget');
calc.buck=[];
for(const vin of [12,24,30]){const vout=3.43069,L=22e-6*.8,fsw=400e3,load=.25;const ripple=vout*(1-vout/vin)/(L*fsw),peak=load+ripple/2;
 calc.buck.push({vin,LminH:L,frequencyAssumptionHz:fsw,loadA:load,rippleA:ripple,peakA:peak,copperLossW:(load*load+ripple*ripple/12)*.0997});check(peak<.5,'Normal buck peak below 0.5A at '+vin);}
calc.inductor={mpn:'XAL5050-223MEC',saturation30PercentTypicalAt25CA:3.6,buckLimitMaxAt12V25CA:1.7,comparisonRatio:3.6/1.7,bodyMaxMm:[5.48,5.68,5.1],hotShortCircuitQualified:false};
check(calc.inductor.comparisonRatio>2,'Inductor saturation comparison >2 (different definition from old 10% figure)');
calc.capacitors={C602:{nominalUF:4.7,toleranceFactor:.9,temperatureFactor:.85,agingAllocationFactor:.9,effectiveRequiredUF:1.5},C22:{nominalUF:22,toleranceFactor:.9,temperatureFactor:.85,agingAllocationFactor:.9,effectiveDesignTargetUF:10}};
for(const c of Object.values(calc.capacitors)){c.requiredBiasRetention=(c.effectiveRequiredUF||c.effectiveDesignTargetUF)/(c.nominalUF*c.toleranceFactor*c.temperatureFactor*c.agingAllocationFactor);check(c.requiredBiasRetention<1,'Capacitor retention target possible');}
calc.capacitors.note='Retention thresholds are purchasing/model acceptance conditions, not measured manufacturer curves. No substitution based on nominal capacitance alone.';
calc.fuse={legacyA:30,selectedA:10,mpn:'3403.0284.23',dcRatedV:125,dcBreakingA:1500,phaseRmsDesignA:5,idealSvpwmDcA:Math.sqrt(3)/2*Math.sqrt(2)*5,phasePeakDesignA:10,idealPeakEnvelopeDcA:Math.sqrt(3)/2*10,status:'DESIGN_CANDIDATE',reason:'Backup fuse; does not guarantee selectivity with current-limited PSU. Upstream branch protection and cable thermal/fault tests remain required.'};
check(calc.fuse.idealSvpwmDcA>6&&calc.fuse.idealSvpwmDcA<6.2,'Do not equate phase RMS to fuse current');
calc.cable={copperAreaMm2:1.5,oneWayMaxM:1.5,resistanceMaxOhmPerMAt20C:.0143,copperTempCoefficientPerC:.00393,calculationConductorC:80,continuousRmsBudgetA:6,peakBudgetA:10,peakDurationMaxS:.1,extraRoundTripResistanceBudgetOhm:.020,
 specification:'Flexible stranded copper, >=105C insulation, >=60VDC; moving section requires manufacturer continuous-flex/torsion rating and bend-radius compliance. Area/current alone is not flex-life qualification.'};
const w=calc.cable;w.roundTripOhmAt80C=2*w.oneWayMaxM*w.resistanceMaxOhmPerMAt20C*(1+w.copperTempCoefficientPerC*(w.calculationConductorC-20));
w.dropAt6AV=6*w.roundTripOhmAt80C;w.dropAt10AV=10*w.roundTripOhmAt80C;w.lossAt6AW=36*w.roundTripOhmAt80C;
w.totalDropAt6AV=6*(w.roundTripOhmAt80C+w.extraRoundTripResistanceBudgetOhm);
w.totalDropAt10AV=10*(w.roundTripOhmAt80C+w.extraRoundTripResistanceBudgetOhm);
w.continuousDropFractionAt12V=w.totalDropAt6AV/12;
check(w.continuousDropFractionAt12V<.04,'Cable plus connection budget <4% at 12V / 6A');
check(w.totalDropAt10AV<.75,'Peak path drop <0.75V');
w.maxBackgroundAFor10Percent10APulses=Math.sqrt((6*6-.1*10*10)/.9);
check(w.maxBackgroundAFor10Percent10APulses<6,'Peak duty must respect 6A RMS envelope');
calc.fuse.maximumPhaseRmsAtDc6AIdeal=6/(Math.sqrt(3)/2*Math.sqrt(2));
calc.fuse.normalCarryTestComparison='UMT-H manufacturer endurance condition 0.60*In at70C; 10A*0.60=6A. Not a guarantee of full-board temperature.';
calc.fuse.at20AMaxPreArcingS=120;calc.fuse.at100AMaxPreArcingS=.1;
calc.fuse.branchProtection='A board fuse downstream of the cable cannot clear a short upstream of itself. Add 58VDC 10A branch fuse at distributor before each pair; verify fault pulse/clearing at PSU hiccup and bulk-cap discharge.';
console.log(JSON.stringify(out,null,2));if(!out.pass)process.exitCode=1;
