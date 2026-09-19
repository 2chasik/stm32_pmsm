// Read-only design-input calculations. Does not edit KiCad or firmware inputs.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const dir = __dirname;
const root = path.resolve(dir, '../../../../..');
const read = p => fs.readFileSync(path.join(root, p));
const hash = b => crypto.createHash('sha256').update(b).digest('hex');
const write = (name, data) => fs.writeFileSync(path.join(dir, name), JSON.stringify(data, null, 2) + '\n');
const nets = JSON.parse(fs.readFileSync(path.join(dir, 'e16-nets.json'), 'utf8').replace(/^\uFEFF/, ''));
const groups = {
  LOGIC_POWER: ['+3.3V','BUCK_3V3','USB_3V3','DVDD','USB_LDO_IN','USB_REV_SAFE','USB_VBUS'],
  ANALOG_POWER: ['+3.3VA','DRV_VREF','DRV_VREF_DISCHARGE'],
  VMOT_DC: ['VMOT','VMOT_RAW'],
  PHASE_POWER: ['PHASE_U','PHASE_V','PHASE_W'],
  SOURCE_KELVIN_SHARED: ['SPA','SPB','SPC'],
  GND_SHARED: ['GND'],
  BUCK_SWITCH: ['SW'],
  BUCK_BOOT: ['CB'],
  GATE_AUX: ['CPH','CPL','VCP'],
  GATE_DRIVE: ['GHA','GHB','GHC','GLA','GLB','GLC',...Array.from({length:6},(_,i)=>`Net-(Q${i+1}-G)`)],
  ANALOG: ['BUCK_SENSE','VMOT_ARM_SENSE','CUR_U','CUR_V','CUR_W','SOA','SOB','SOC','FB','MUX_PR1','NTC_DIV','TEMP_BOARD','VBUS_DIV_RAW','VBUS_SENSE'],
  CAN_BUS: ['CANH','CANL'],
  CLOCK: ['OSC_IN','OSC_OUT','OSC_MCU_OUT'],
  USB_DATA: ['USB_DM','USB_DP','USB_DM_PORT','USB_DP_PORT'],
  USB_AUX: ['USB_CC1','USB_CC2','USB_NO_VBUS','USB_VBUS_GATE'],
  LOGIC: ['ARM_CLEAR_N','ARM_LATCH_Q','ARM_MR_N','BOOT0','CAN_RX','CAN_STB','CAN_TX','DRV_CS','DRV_EN','DRV_nFAULT','MCU_DRV_EN','NRST','PERIPH_ISOLATE','SPI1_MISO','SPI1_MOSI','SPI1_SCK','STATUS_LED','SWCLK','SWDIO','Net-(D2-A)','Net-(D3-A)',
    'ENC_A','ENC_A_DC','ENC_A_RAW','ENC_B','ENC_B_DC','ENC_B_RAW','ENC_CS','ENC_CS_DC','ENC_MISO_DC','ENC_MISO_RAW','ENC_MOSI_DC','ENC_SCK_DC','ENC_Z','ENC_Z_DC','ENC_Z_RAW',
    'TIM1_CH1','TIM1_CH1N','TIM1_CH2','TIM1_CH2N','TIM1_CH3','TIM1_CH3N','nSHDN'],
  NC_UNROUTED: nets.filter(n=>n.name.startsWith('unconnected-')).map(n=>n.name)
};
const assignments = nets.map(n => {
  const matches = Object.entries(groups).filter(([,names])=>names.includes(n.name)).map(([c])=>c);
  if(matches.length!==1) throw Error(`${n.name}: ${matches.length} classifications`);
  return {...n, netclass:matches[0], routeMode: matches[0]==='NC_UNROUTED'?'disallow':
    ['LOGIC','USB_AUX'].includes(matches[0])?'manual-first; individually allowlisted only after critical routes':'manual',
    ...(matches[0]==='SOURCE_KELVIN_SHARED'||matches[0]==='GND_SHARED' ? {warning:'Class width is for sense/signal branches ONLY; power branches use the separate copper budget. No intermediate Kelvin plane merge.'}: {})};
});
const expected = Object.values(groups).flat();
if(expected.length!==nets.length || new Set(expected).size!==nets.length) throw Error('Duplicate or stale net name');
const old = JSON.parse(read('hardware/controller/verification/s3/candidate11/stm32G474.kicad_pro'));
const classes = old.net_settings.classes.map(c=>c.name==='USB_DATA'?{...c,track_width:0.291,diff_pair_width:0.291,diff_pair_gap:0.2}:c);
write('netclasses.json', {status:'DESIGN INPUT ONLY, not applied to PCB',source:'E16 native/netlist.xml',sourceSha256:hash(read('hardware/controller/verification/e16/native/netlist.xml')),counts:{all:nets.length,connected:nets.filter(n=>!n.name.startsWith('unconnected-')).length,nc:groups.NC_UNROUTED.length,classes:classes.length},classes,assignments});

const design = {
  date:'2026-09-20', status:'Pre-layout design allocations; physical fit and qualification not claimed',
  userUpdate:{magnet:'Existing user magnet: diameter 4mm, thickness 2mm; grade and magnetization unverified',fasteners:'M3',dxf:'Preserve existing Rev-B',otherCables:'No existing mandatory product',housing:'User can remodel and raise spacing as needed'},
  fabrication:{supplier:'JLCPCB design candidate',layers:4,nominalOrderThicknessMm:1.6,stackup:'JLC04161H-7628',displayedFinishedThicknessMm:1.59,thicknessToleranceFraction:0.10,
    displayedLayersMm:[0.035,0.2104,0.0152,1.065,0.0152,0.2104,0.035],
    discrepancy:'Calculator displays outer Cu 35um; 2026-09-09 help table states finished 1oz=1.6mil=40.64um. Do not claim these are one verified cross-section. Manufacturer confirmation required before release.',
    minimumOuterCopperForResistanceModelUm:28,minimumBarrelCopperForResistanceModelUm:15,minimumValuesAre:'Project procurement/model requirements, not verified supplier guarantees',
    finish:'ENIG',mask:'green',ordinaryTrackClearanceMm:0.2,copperEdgeMm:0.5,ordinaryViaMm:[0.6,0.3],powerViaMm:[0.8,0.4],silkHeightStrokeGapMm:[1,0.15,0.2],
    assembly:'Two-sided SMT; board connectors and large components F.Cu; J1/J2 no paste, no CPL/BOM; hand solder motor wires after SMT',
    thermalViaChoice:'U2 existing 0.20mm holes: specify filled and capped for via-in-pad; obtain DFM acceptance and price. Not equivalent to tenting.'},
  usb:{calculatorUrl:'https://jlcpcb.com/pcb-impedance-calculator/',type:'Differential Pair (Non coplanar), soldermask present',signalLayer:'L1',referenceLayer:'L2 GND',targetOhm:90,inputGapMm:0.2,displayedWidthMm:0.2906,displayedGapMm:0.1999,chosenWidthGapMm:[0.291,0.2],
    requestedToleranceFraction:0.1,freeTestToleranceFraction:0.2,freeTestNotAcceptedAs90Ohm10Percent:true,
    maxIntraPairSkewMm:0.5,maxEachDataPathLengthMm:40,allowedLayerTransitions:0,minSideCopperGapMm:0.65,
    notes:'Skew/length/side-clearance are project layout allocations, not USB specification limits. Short symmetric pad neck-downs must be logged. Supplier must reconfirm rounded width and copper model.'},
  mechanical:{datumMm:[100,100],radiusMm:29.5,cutXmm:77.5,holesMm:[[118.384776,81.615223],[81.615224,81.615223],[81.615223,118.384775],[118.384776,118.384776]],holeDiameterMm:3.5,
    selectedM3Envelope:{maxHeadOrWasherDiameterMm:6,maxAssembledHeadHeightMm:3.2,copperAndComponentKeepoutDiameterMm:8,toolAccessDiameterMm:8,extraWasher:'Not included; adding one reopens stack height/diameter budget'},
    requiredMinimumHousingClearanceFromPcbSurfaceMm:{F:14,B:4},
    heightBudgetMm:{FcomponentAssemblyMax:11,FventClearance:2,FrelativeMotion:0.5,Fremaining:0.5,BordinaryAssemblyMax:3,BrelativeMotion:0.5,Bremaining:0.5},
    heightNotes:'New enclosure requirements, NOT measured existing housing dimensions. Encoder/magnet exception handled separately. Mounted maximum includes solder/protruding pins; do not add PCB thickness twice.',
    requiredFside:['U2 and entire buck group including L1/D1/C20/C21/C22/C802/R3/R4','F1','C_BUS1','C_BUS4','C_BUS5','C_BUS6','J3','J5','J6','U1','U3','SW1','SW2','D2','D3'],
    requiredBside:['U4 at shaft centre','J2 at 3 oclock'],j2PadCentresMm:[[125.4,94.5],[125.4,100],[125.4,105.5]],
    magnet:{diameterMm:4,thicknessMm:2,keepExisting:true,requiredMagnetization:'Diametric two-pole; existing part not yet checked',packageSurfaceGapAdjustmentMm:[0.5,2.5],adjustmentStepMaxMm:0.1,minimumMechanicalGapAfterToleranceMm:0.3,totalRadialOffsetTargetMm:0.2,
      note:'Adjustment travel is a chosen housing requirement, NOT a qualified magnetic working range. Final gap must meet AS5047P field/diagnostic limits with this actual magnet. The M3 clearance holes alone do not establish concentricity.'}},
  electrical:{dcRmsA:6,dcPeakA:10,dcPeakDurationMs:100,phaseRmsDesignPointA:5,phasePeakReviewA:10,phasePeakDuration:'Not specified; not copied from DC peak',
    dcCopperLoopMaxOhmAt80C:0.015,phasePathMaxOhmAt80C:0.012,powerNeckMinWidthMm:1,powerNeckMaxLengthMm:1,powerLayerChangeMinVias:8,
    thermalTargets:{housingAirMaxC:40,localBoardMaxC:80,powerCaseScreenMaxC:85,bulkCanMaxC:70,junctionDesignMaxC:125,traceRiseMaxK:20},
    thermalNotes:'Selected prototype acceptance targets, not simulations. Check component-specific lower limits as well. Package case measurement is not junction temperature.',
    cable:{mpn:'igus CF9.15.02',conductors:2,sectionMm2:1.5,maxOneWayM:1.5,maxAmbientC:40,bundling:'individual',motion:'drag-chain bend; not torsion qualified'},
    regen:{peakW:50,eventJ:5,averageW:10,brakeOhm:10,system:'External P7; disconnected joint regeneration remains unqualified'}},
  layoutAllocations:{units:'mm, project targets; pad-edge path lengths, not centre distances',bypassPowerPinToCapMax:3,bypassReturnToViaMax:1,gateResistorToGateMax:2,driverGatePathMax:20,shuntSensePathMax:20,currentAdcFilterToMcuMax:3,hseWholeNetMax:10,signalLayerChangeGroundViaDistanceMax:1,
    note:'These screen out poor placement; they do not certify loop inductance, EMI or magnetic accuracy. Failure requires explicit recalculation/change record, never silent exception.'},
  sources:{stackup:'https://jlcpcb.com/pcb-impedance-calculator/',fab:'https://jlcpcb.com/capabilities/pcb-capabilities',laminate:'https://jlcpcb.com/help/article/multi-layer-pcb-standard-laminated-structures',driver:'https://www.ti.com/lit/ds/symlink/drv8323r.pdf',capacitor:'https://industrial.panasonic.com/ww/products/pt/hybrid-aluminum/models/EEHZV1H121P'}
};
write('design-inputs.json',design);
const rho20=1.724e-8, alpha=0.00393, temp=80;
const rho=rho20*(1+alpha*(temp-20));
const trace=(name,lengthMm,widthMm,copperUm,currentA)=>{const r=rho*lengthMm*1e-3/(widthMm*1e-3*copperUm*1e-6);return{name,lengthMm,widthMm,copperUm,currentA,resistanceOhm:r,dropV:currentA*r,powerW:currentA*currentA*r}};
const traces=[trace('DC supply+return equivalent total length',40,3,28,6),trace('Phase single route',40,3,28,5),trace('One short pad neck',1,1,28,10)];
const length=1.59*1.1, drill=.4, plating=.015;
const barrelArea=Math.PI*(Math.pow(drill/2+plating,2)-Math.pow(drill/2,2));
const viaR=rho*length*1e-3/(barrelArea*1e-6);
const effectiveVias=8*.5; // deliberate 50% effective sharing allocation, not a proven distribution
const rParallel=viaR/effectiveVias;
const rs=100,rp=100000,cap=1e-9,shunt=.002,gain=20,adcRef=3.3;
const transfer=rp/(rp+rs),tau=(rs*rp/(rs+rp))*cap;
const quiet={deadtimeUs:0.3,edgeAndBlankingAllocationUs:0.7,csaSettlingAllocationUs:1.2,rcSettlingToHalf12bitLsbUs:tau*Math.log(8192)*1e6,adcAcquisitionUs:12.5/42.5,marginUs:0.5};
const quietTotal=Object.values(quiet).reduce((a,b)=>a+b,0);
write('calculations.json', {
  status:'Design allocation calculations, not actual routed geometry or thermal qualification',copper:{rho20OhmM:rho20,alphaPerK:alpha,temperatureC:temp,traces,
    via:{boardMaxThicknessMm:length,finishedHoleModelMm:drill,platingModelMm:plating,barrelAreaMm2:barrelArea,singleResistanceOhm:viaR,physicalCount:8,effectiveCount:effectiveVias,groupResistanceOhm:rParallel,groupDropAt10AV:10*rParallel,groupLossAt10AW:100*rParallel},
    dcLoopWithTwoTransitionsOhm:traces[0].resistanceOhm+2*rParallel,phaseWithOneTransitionOhm:traces[1].resistanceOhm+rParallel,
    warnings:['Minimum Cu/barrel values are procurement requirements awaiting confirmation','No thermal simulation or fault I2t withstand is inferred','Two DC transitions means one supply and one return layer transition; additional transitions/necks consume remaining budget','Inner copper and zones require their own path geometry; no automatic equivalence to outer 3mm trace']},
  currentSense:{shuntOhm:shunt,gain,filterSeriesOhm:rs,pulldownOhm:rp,capF:cap,dcTransfer:transfer,effectiveVPerA:shunt*gain*transfer,adcLsbA:adcRef/4096/(shunt*gain*transfer),csaOffsetMaxEquivalentA:.004/shunt,csaGainToleranceFraction:.03,
    tauSeconds:tau,quietWindowComponentsUs:quiet,quietWindowSumUs:quietTotal,selectedMinimumQuietWindowUs:4,pwmPeriodUs:50,adcConversionAfterAcquisitionUs:12.5/42.5,
    notes:['CSA 600ns at gain20 is typical, 0.5V step to 1%; 1.2us here is a chosen allocation, not a guaranteed worst-case','Independent zero and gain calibration required; sample timing, ADC source impedance and temperature drift still require verification','4us applies to the measured low-side valid interval; no fixed duty cap derived without actual modulation/trigger schedule']},
  measurementAcceptanceTargets:{zeroResidualA:0.1,gainErrorFractionAtCalibration:0.03,noiseRmsA:0.05,kelvinSharedResistanceMaxOhm:20e-6,
    kelvinErrorAt5AA:5*20e-6/shunt,conditions:'Prototype target at each calibration temperature; not guaranteed from component tolerances. Hardware/firmware must demonstrate before operation.'},
  geometry:{chordLengthMm:2*Math.sqrt(29.5**2-22.5**2),housingRequiredPcbToPcbTotalEnvelopeMaxMm:14+4+length},
  inheritedEvidence:{e14PowerSha256:hash(read('hardware/controller/verification/e14/power-review.json')),e16UsbSha256:hash(read('hardware/controller/verification/e16/usb-calculations.json'))}
});
console.log(JSON.stringify({nets:nets.length,connected:nets.length-groups.NC_UNROUTED.length,nc:groups.NC_UNROUTED.length,dcLoopOhm:traces[0].resistanceOhm+2*rParallel,phasePathOhm:traces[1].resistanceOhm+rParallel,quietWindowUs:quietTotal}));
