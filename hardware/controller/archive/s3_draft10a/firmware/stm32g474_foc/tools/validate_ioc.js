// Read-only E8 IOC/schematic contract audit. No CubeMX, code generation or hardware access.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const repo = path.resolve(process.argv.slice(2).find(a => !a.startsWith('--')) || path.join(__dirname, '../../..'));
const { analyze } = require(path.join(repo, 'hardware/controller/tools/schematic_static.js'));
const iocPath = path.join(repo, 'firmware/stm32g474_foc/stm32g474.ioc');
const text = fs.readFileSync(iocPath, 'utf8');
const graph = analyze(path.join(repo, 'hardware/controller'));
const contract = [
  ['PF0-OSC_IN','5','RCC_OSC_IN','OSC_IN'], ['PF1-OSC_OUT','6','RCC_OSC_OUT',null],
  ['PC0','8','ADC1_IN6','CUR_U'], ['PC1','9','ADC2_IN7','CUR_V'],
  ['PC2','10','ADC1_IN8','CUR_W'], ['PC3','11','ADC1_IN9','VBUS_SENSE'],
  ['PA0','12','S_TIM2_CH1','ENC_A'], ['PA1','13','S_TIM2_CH2','ENC_B'],
  ['PA2','14','GPIO_Output','ENC_CS'], ['PA4','18','GPIO_Output','DRV_CS'],
  ['PA5','19','SPI1_SCK','SPI1_SCK'], ['PA6','20','SPI1_MISO','SPI1_MISO'],
  ['PA7','21','TIM1_CH1N','TIM1_CH1N'], ['PC5','23','GPXTI5','DRV_nFAULT'],
  ['PB0','24','TIM1_CH2N','TIM1_CH2N'], ['PB1','25','TIM1_CH3N','TIM1_CH3N'],
  ['PB2','26','GPIO_Analog','TEMP_BOARD'], ['PB12','34','FDCAN2_RX','CAN_RX'],
  ['PB13','35','FDCAN2_TX','CAN_TX'], ['PC6','38','GPIO_Output','STATUS_LED'],
  ['PA8','42','S_TIM1_CH1','TIM1_CH1'], ['PA9','43','S_TIM1_CH2','TIM1_CH2'],
  ['PA10','44','S_TIM1_CH3','TIM1_CH3'], ['PA11','45','GPIO_Analog','USB_DM'],
  ['PA12','46','GPIO_Analog','USB_DP'], ['PA13','49','SYS_JTMS-SWDIO','SWDIO'],
  ['PA14','50','SYS_JTCK-SWCLK','SWCLK'], ['PA15','51','GPXTI15','ENC_Z'],
  ['PB5','58','SPI1_MOSI','SPI1_MOSI'], ['PB6','59','GPIO_Output','DRV_EN'],
  ['PB7','60','GPIO_Output','CAN_STB'], ['PC13','2','GPIO_Input','USB_NO_VBUS']
];
const openItems = [
  {id:'FW-01',priority:'P0-before-PWM',item:'ADC1 scans U/W/VBUS with overwrite + end-of-sequence EOC; no DMA/ADC IRQ/sample-consumption code. ADC1/2 independent: synchronous three-phase acquisition is not proven.'},
  {id:'FW-02',priority:'P0-before-PWM',item:'TIM1 break disabled; nFAULT is EXTI only; no IWDG, fault handler or tested stop/re-arm state machine.'},
  {id:'FW-03',priority:'P0-before-PWM',item:'No runtime code: hold all INHx/INLx LOW, wake DRV with ENABLE HIGH, wait tREADY, configure/read back, calibrate, then explicitly arm. ENABLE LOW disables DRV SPI/CSA.'},
  {id:'FW-04',priority:'P1',item:'PB2 is GPIO_Analog reservation, not ADC2_IN12 conversion; NTC slow sampling/filter/calibration/fault limits unimplemented.'},
  {id:'FW-05',priority:'P1',item:'PA11/PA12 reserved, no application USB peripheral. RCC.USBFreq_Value=170MHz is not a valid running USB FS clock; inactive application clock metadata does not configure ROM DFU.'},
  {id:'FW-06',priority:'P0-before-motion',item:'FDCAN nominal bit timing present; frame mode, filters/FIFO, receive handling, heartbeat, command timeout and bus-off recovery not explicitly completed.'},
  {id:'FW-07',priority:'P0-before-generation',item:'IOC targets EWARM V8.50; installed IDE is STM32CubeIDE. Native CubeMX load/save/build not verified; configured G4 V1.6.3 not found in inspected default package cache (V1.6.2 present).'},
  {id:'FW-08',priority:'P0-before-PWM',item:'Shared SPI E9 bring-up 0.6640625MHz, open-drain DRV SDO pull-up, CS gaps, parity/error handling and absolute-angle calibration require implementation and waveform verification.'}
];
function parseIoc(source) {
  const map = new Map(), errors = [];
  for (const [i,line] of source.split(/\r?\n/).entries()) {
    if (!line.trim() || line.trimStart().startsWith('#')) continue;
    const p=line.indexOf('=');
    if(p<1){errors.push('Malformed line '+(i+1));continue;}
    const key=line.slice(0,p), value=line.slice(p+1);
    if(map.has(key)) errors.push('Duplicate key '+key);
    map.set(key,value);
  }
  return {map,errors};
}
function audit(source) {
  const {map:m,errors} = parseIoc(source); let checks=0;
  const check=(ok,msg)=>{checks++;if(!ok)errors.push(msg);};
  const eq=(key,val)=>check(m.get(key)===val,`${key}: expected ${val}; got ${m.get(key)}`);
  const near=(v,w,t,msg)=>check(Number.isFinite(v)&&Math.abs(v-w)<=t,msg);
  check(graph.errors.length===0,'Schematic graph: '+graph.errors.join('; '));
  const rows=[...m].filter(([k])=>/^Mcu\.Pin\d+$/.test(k));
  check(rows.length===Number(m.get('Mcu.PinsNb')),'PinsNb differs from enumeration');
  check(new Set(rows.map(([,v])=>v)).size===rows.length,'Duplicate enumerated pins');
  for(let i=0;i<rows.length;i++)check(m.has('Mcu.Pin'+i),'Missing pin index '+i);
  const names=rows.map(([,v])=>v), physical=names.filter(n=>!n.startsWith('VP_'));
  check(physical.length===contract.length,'Physical pin contract coverage');
  for(const [pin,num,signal,net] of contract){
    check(names.includes(pin),'Missing '+pin); eq(pin+'.Signal',signal);
    const actual=graph.components.get('U1').pins.find(p=>p.number===num);
    check(actual?.name===pin.split('-')[0],pin+' package pin/name mismatch');
    if(net)check(actual?.net===net,pin+' schematic net mismatch');
  }
  check(!names.includes('PC4'),'Old DRV_EN PC4 must stay unused');
  check(graph.components.get('U1').pins.find(p=>p.number==='22').net==='U1.22','PC4 must be NC');
  const outputStates={PB6:'RESET',PB7:'SET',PA2:'SET',PA4:'SET',PC6:'SET'};
  for(const [p,s] of Object.entries(outputStates))eq(p+'.PinState','GPIO_PIN_'+s);
  for(const [p,n] of [['PB6','DRV_EN'],['PB7','CAN_STB'],['PC13','USB_NO_VBUS'],['PC6','STATUS_LED']])eq(p+'.GPIO_Label',n);
  eq('Mcu.Package','LQFP64'); eq('Mcu.CPN','STM32G474RET3');
  eq('RCC.HSE_VALUE','8000000');eq('RCC.PLLM','RCC_PLLM_DIV2');eq('RCC.PLLN','85');
  eq('RCC.PLLSourceVirtual','RCC_PLLSOURCE_HSE');eq('RCC.SYSCLKSource','RCC_SYSCLKSOURCE_PLLCLK');
  for(const k of ['RCC.SYSCLKFreq_VALUE','RCC.APB1Freq_Value','RCC.APB2TimFreq_Value','RCC.FDCANFreq_Value'])eq(k,'170000000');
  eq('SPI1.CLKPolarity','SPI_POLARITY_LOW');eq('SPI1.CLKPhase','SPI_PHASE_2EDGE');
  eq('SPI1.DataSize','SPI_DATASIZE_16BIT');eq('SPI1.NSS','SPI_NSS_SOFT');eq('SPI1.FirstBit','SPI_FIRSTBIT_MSB');
  eq('SPI1.BaudRatePrescaler','SPI_BAUDRATEPRESCALER_256');
  eq('SPI1.CalculateBaudRate','664.0625 KBits/s');
  eq('TIM1.CounterMode','TIM_COUNTERMODE_CENTERALIGNED1');eq('TIM1.ClockDivision','TIM_CLOCKDIVISION_DIV1');
  eq('TIM1.Prescaler','0');eq('TIM1.Period','4249');eq('TIM1.DeadTime','51');
  eq('TIM1.RepetitionCounter','1');eq('TIM1.TIM_MasterOutputTrigger','TIM_TRGO_UPDATE');
  eq('TIM1.AutomaticOutput','TIM_AUTOMATICOUTPUT_DISABLE');eq('TIM1.BreakState','TIM_BREAK_DISABLE');
  eq('TIM2.EncoderMode','TIM_ENCODERMODE_TI12');eq('TIM2.Period','4294967295');
  for(const [adc,channels] of [['ADC1',[6,8,9]],['ADC2',[7]]]){
    eq(adc+'.NbrOfConversion',String(channels.length));eq(adc+'.Mode','ADC_MODE_INDEPENDENT');
    eq(adc+'.ExternalTrigConv','ADC_EXTERNALTRIG_T1_TRGO');eq(adc+'.EnableInjectedConversion','DISABLE');
    eq(adc+'.ClockPrescaler','ADC_CLOCK_SYNC_PCLK_DIV4');
    for(const [i,ch] of channels.entries()){
      eq(`${adc}.Channel-${i}\\#ChannelRegularConversion`,'ADC_CHANNEL_'+ch);
      eq(`${adc}.Rank-${i}\\#ChannelRegularConversion`,String(i+1));
    }
  }
  eq('PC5.GPIO_ModeDefaultEXTI','GPIO_MODE_IT_FALLING');eq('PA15.GPIO_ModeDefaultEXTI','GPIO_MODE_IT_RISING');
  const computed={
    sysclk_hz:8e6/2*85/2,
    pwm_hz_approx:Number(m.get('RCC.APB2TimFreq_Value'))/(2*(Number(m.get('TIM1.Prescaler'))+1)*Number(m.get('TIM1.Period'))),
    deadtime_ns:Number(m.get('TIM1.DeadTime'))/Number(m.get('RCC.APB2TimFreq_Value'))*1e9,
    spi_hz:Number(m.get('RCC.APB2Freq_Value'))/Number((m.get('SPI1.BaudRatePrescaler')||'').split('_').at(-1)),
    can_nominal_bps:Number(m.get('RCC.FDCANFreq_Value'))/(Number(m.get('FDCAN2.NominalPrescaler'))*(1+Number(m.get('FDCAN2.NominalTimeSeg1'))+Number(m.get('FDCAN2.NominalTimeSeg2')))),
    can_sample_point_percent:100*(1+Number(m.get('FDCAN2.NominalTimeSeg1')))/(1+Number(m.get('FDCAN2.NominalTimeSeg1'))+Number(m.get('FDCAN2.NominalTimeSeg2'))),
    adc_clock_hz:Number(m.get('RCC.AHBFreq_Value'))/4,
    adc_current_conversion_us:(12.5+12.5)/(Number(m.get('RCC.AHBFreq_Value'))/4)*1e6
  };
  near(computed.spi_hz,664062.5,0.01,'SPI bring-up bitrate');
  near(computed.can_nominal_bps,1e6,0.01,'CAN nominal bitrate');
  near(computed.pwm_hz_approx,20e3,10,'PWM nominal start frequency');
  near(computed.deadtime_ns,300,0.01,'Deadtime start calculation');
  // E8 contract test: absence is a documented implementation gap, not a successful peripheral.
  check(!names.some(p=>p==='PC4'),'No conflicting ENABLE reservation');
  return {schema:1,status:errors.length?'FAIL':'PASS_BASELINE_ONLY',checks,physicalPins:physical.length,virtualPins:names.length-physical.length,errors,computed,openItems,
    assumptions:['PLL R divisor 2 and FDCAN clock divider 1 are inferred from cached frequencies; native generated RCC/FDCAN code must confirm.', 'Deadtime formula only valid for current DTG<128 and CKD=DIV1. PWM exact frequency/update phase must be measured.', 'This contract freezes reservations and known gaps; update report/tests intentionally when implementing them.']};
}
const report=audit(text);report.iocSha256=crypto.createHash('sha256').update(fs.readFileSync(iocPath)).digest('hex');
if(process.argv.includes('--self-test')){
  const cases=[['wrong ENABLE','PB6.PinState=GPIO_PIN_RESET','PB6.PinState=GPIO_PIN_SET'],['wrong CAN standby','PB7.PinState=GPIO_PIN_SET','PB7.PinState=GPIO_PIN_RESET'],['wrong ADC channel','ADC2.Channel-0\\#ChannelRegularConversion=ADC_CHANNEL_7','ADC2.Channel-0\\#ChannelRegularConversion=ADC_CHANNEL_6'],['wrong SPI mode','SPI1.CLKPhase=SPI_PHASE_2EDGE','SPI1.CLKPhase=SPI_PHASE_1EDGE'],['unsafe SPI speed','SPI1.BaudRatePrescaler=SPI_BAUDRATEPRESCALER_256','SPI1.BaudRatePrescaler=SPI_BAUDRATEPRESCALER_32'],['stale SPI speed cache','SPI1.CalculateBaudRate=664.0625 KBits/s','SPI1.CalculateBaudRate=5.3125 MBits/s'],['duplicate key',null,null]];
  for(const [name,old,value]of cases){const mutant=old?text.replace(old,value):text+'\nPB6.PinState=GPIO_PIN_SET\n';if(mutant===text||!audit(mutant).errors.length)throw Error('Mutation missed: '+name);}
  report.mutationTests={passed:cases.length,names:cases.map(c=>c[0])};
}
if(process.argv.includes('--json')) console.log(JSON.stringify(report,null,2));
else {
  console.log(`${report.status}: ${report.checks} assertions; ${report.physicalPins} physical + ${report.virtualPins} virtual pins.`);
  console.log(JSON.stringify(report.computed,null,2));
  for(const item of report.openItems)console.log(`OPEN ${item.id} [${item.priority}]: ${item.item}`);
  if(report.mutationTests)console.log(`Mutation tests: ${report.mutationTests.passed} detected.`);
  for(const error of report.errors)console.error(error);
  console.log('NOT CubeMX validation, NOT generated/built firmware, NOT authorization to energize a motor.');
}
if(report.errors.length||(process.argv.includes('--strict')&&report.openItems.length))process.exitCode=1;
