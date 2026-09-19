'use strict';
// Design allocations, deliberately separate from USB conformance / ROM proof.
const g=require('./schematic_static');
const r=g.analyze(process.argv[2]||'hardware/controller/verification/e16/candidate');
const checks=[],check=(name,p)=>checks.push({name,pass:!!p}),net=(ref,p)=>r.components.get(ref).pins.find(x=>x.number===p).net;
check('CS pullup supplied only byDC buck',net('R7','2')==='BUCK_3V3');
check('Fault pullup supplied only byDC buck',net('R9','2')==='BUCK_3V3');
check('NTC excitation disconnected duringUSB/reset/DCinvalid',net('R506','1')==='DRV_VREF');
check('Shared open-drain MISO pullup preserved',net('R6','2')==='+3.3V');
const standing={ldo:350,mux:25,supervisors:15,logic:40,usbSwitch:30,can:15,referenceSwitch:5,reserve:100,
 led:3.43069/9900*1e6,pullups:2*3.43069/(47000*.99)*1e6,outputBleed:3.43069/99000*1e6,
 connectorBleed:5.25/21780*1e6,detect:5.25/(1010000*.99)*1e6,inputLimiter:140,idealDiode:.3,usbPullup:230};
const base=Object.values(standing).reduce((a,b)=>a+b,0),mcu=500,drv=200,total=base+mcu+drv;
check('Allocated suspend target below2500uA',total<2500);
const badMisoMicroA=3.43069/(2200*.99)*1e6;
check('Counterexample SDOLOW mustfail suspend budget',total+badMisoMicroA>2500);
console.log(JSON.stringify({revision:'E16',pass:checks.every(c=>c.pass),checks,allocationsMicroA:standing,baselineMicroA:base,mcuBudgetMicroA:mcu,drvOffBudgetMicroA:drv,totalAllocatedMicroA:total,marginMicroA:2500-total,misoLowExtraMicroA:badMisoMicroA,
 requiredFirmware:['USB service: motor ENABLE held LOW by hardware; do not ARM afterdisconnectwithoutfreshlow-to-highrequest.',
 'PWM/SCK/MOSI/CS outputs LOW or highZ whileDRVunpowered. No high-level pulls on these lines. R6 MISO remains SYS for shared open-drain SPI.',
 'PC0/PC1/PC2 ADC analog/no-pull atreset andservice. NTC/VBUS/current samples INVALID whileARM_CLEAR_N LOW. NTC normalfeed remains switched3.3VA.',
 'AfterstableDC: waitforVREFandADCsettling, calibrate, validatefaults, thennewARMedge. GPIO order and actual ROM state mustbe tested.',
 'Suspend targetMCU<=500uA, aggregateunmodeledDRVoff<=200uA, D3off, CANstandby, noSDOLOW. Measureconnector total<=2.5mA; allocationisnotacomplianceproof.'],
 qualified:false,reason:'VM=0 off-current and ROM GPIO/suspend behaviour are not guaranteed by the powered DRV input-current specification; bench measurements remain mandatory.'},null,2));
if(checks.some(c=>!c.pass))process.exitCode=1;
