// Engineering examples / regression limits, not qualification or motor ratings.
// Read-only. Source inputs and conditional assumptions: docs/ELECTRICAL_FIXES_E9.md.
const assert=require('assert/strict'),fs=require('fs'),path=require('path');
const {analyze}=require('./schematic_static');
const root=path.resolve(__dirname,'../../..'),g=analyze(path.join(root,'hardware/controller'));
const ioc=fs.readFileSync(path.join(root,'firmware/stm32g474_foc/stm32g474.ioc'),'utf8');
assert.equal(g.components.get('R6').value,'2.2k 1%');
assert.match(ioc,/^SPI1.BaudRatePrescaler=SPI_BAUDRATEPRESCALER_256$/m);
assert.equal(g.components.get('L1').value,'LPS4018-223MRC 22uH');
// Conservative receiver threshold assumption: 0.8 VDD. C is an acceptance budget,
// NOT measured capacitance. Include 1% R tolerance, 30ns DRV delay + 20ns reserve.
const spi={r_ohm_max:2200*1.01,cap_budget_pf:100,threshold_fraction:0.8,clock_hz:170e6/256};
spi.rise_to_threshold_ns=-Math.log(1-spi.threshold_fraction)*spi.r_ohm_max*spi.cap_budget_pf*1e-3;
spi.half_period_ns=1e9/(2*spi.clock_hz);
spi.remaining_ns=spi.half_period_ns-30-20-spi.rise_to_threshold_ns;
spi.sink_mA_max=3.6/(2200*.99)*1000; // conservative rail ceiling, not nominal voltage
assert(spi.remaining_ns>300);assert(spi.sink_mA_max<2);
// Normal CCM ripple only. Tolerance and an illustrative 10% incremental L drop.
// These calculations do NOT cover startup, short circuit or hot saturation.
const buck={logic_allocation_A:.25,L_H:22e-6*.8*.9,f_Hz:595e3,Vout_high:.782*(1+33.2e3*1.01/(10e3*.99)),Vdiode_assumed:.5};
const rippleAt=vin=>(vin-buck.Vout_high)*(buck.Vout_high+buck.Vdiode_assumed)/(vin+buck.Vdiode_assumed)/(buck.L_H*buck.f_Hz);
const inductor=[12,25.2].map(vin=>{const ripple=rippleAt(vin),rms=Math.sqrt(buck.logic_allocation_A**2+ripple**2/12);return{vin_V:vin,ripple_pp_A:ripple,peak_A:buck.logic_allocation_A+ripple/2,rms_A:rms,copper_loss_25C_W:rms*rms*.36};});
for(const row of inductor)assert(row.peak_A<.74);
assert(.6+rippleAt(25.2)/2>.74); // demonstrates why 600mA is NOT qualified
const phases=[{phase:'U',caps:['C_BUS2','C_BUS3'],fet:['Q1','Q2'],shunt:'R207'},
 {phase:'V',caps:['C_BUS7','C_BUS8'],fet:['Q3','Q4'],shunt:'R208'},
 {phase:'W',caps:['C_BUS9','C_BUS10'],fet:['Q5','Q6'],shunt:'R209'}];
for(const p of phases)for(const ref of p.caps){const c=g.components.get(ref);assert.equal(c.pins.find(x=>x.number==='1').net,'VMOT');assert.equal(c.pins.find(x=>x.number==='2').net,'GND');}
// Only a sizing illustration: 2uF effective, 2A for 100ns -> 0.1V ideal dV.
// Does not include ESR/ESL/ringing or approve any phase-current operating limit.
const ceramic_example={Ceff_assumed_uF:2,edge_current_example_A:2,edge_duration_example_ns:100,ideal_step_V:2*100e-9/2e-6};
const report={status:'PASS_CONDITIONAL_CALCULATIONS_NOT_HARDWARE',spi,buck,inductor,phases,ceramic_example,
  limitations:['100pF SPI bus capacitance is a design budget; verify assembled bus including probes.',
    '250mA logic current is an allocation, not a verified worst-case bill of current.',
    'L1 startup/short-circuit/hot behavior, buck thermals and load transients remain release gates.',
    'No MLCC bias curve, loop inductance, current rating or regenerative clamp qualification is implied.']};
console.log(JSON.stringify(report,null,2));
