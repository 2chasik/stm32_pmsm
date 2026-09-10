const fs = require('fs');
const text = fs.readFileSync(process.argv[2], 'utf8');

function balancedBlocks(source, marker) {
  const out = [];
  let from = 0;
  while ((from = source.indexOf(marker, from)) >= 0) {
    let depth = 0, inString = false, escaped = false;
    for (let i = from; i < source.length; i++) {
      const c = source[i];
      if (inString) {
        if (escaped) escaped = false;
        else if (c === '\\') escaped = true;
        else if (c === '"') inString = false;
      } else if (c === '"') inString = true;
      else if (c === '(') depth++;
      else if (c === ')' && --depth === 0) { out.push(source.slice(from, i + 1)); from = i + 1; break; }
    }
  }
  return out;
}

const nets = new Map();
for (const block of balancedBlocks(text, '\n\t\t(net')) {
  const name = block.match(/\(name "([^"]+)"\)/)?.[1];
  if (!name) continue;
  const nodes = [...block.matchAll(/\(node\s+\(ref "([^"]+)"\)\s+\(pin "([^"]+)"\)/g)].map(m => `${m[1]}.${m[2]}`);
  nets.set(name.replace(/^\//, ''), new Set(nodes));
}

const expected = {
  '+3.3V': ['U4.11', 'U4.12', 'C303.1', 'C304.1', 'R306.1'],
  GND: ['U4.5', 'U4.13', 'C303.2', 'C304.2', 'J3.3', 'J5.1', 'D_TVS1.2', 'C_BUS1.2', 'C_BUS4.2', 'C_BUS5.2', 'C_BUS6.2', 'C_BUS7.2', 'C_BUS8.2', 'C_BUS9.2', 'C_BUS10.2'],
  VMOT_RAW: ['J5.2', 'F1.1'],
  VMOT: ['F1.2', 'D_TVS1.1', 'C_IN1.1', 'C_IN2.1', 'C_BUS1.1', 'C_BUS4.1', 'C_BUS5.1', 'C_BUS6.1', 'C_BUS7.1', 'C_BUS8.1', 'C_BUS9.1', 'C_BUS10.1'],
  CUR_U: ['U1.8', 'R10.2'], CUR_V: ['U1.9', 'R11.2'], CUR_W: ['U1.10', 'R12.2'],
  VBUS_SENSE: ['U1.11', 'R401.2', 'R402.1', 'C401.1'],
  TIM1_CH1: ['U1.42', 'U2.37'], TIM1_CH1N: ['U1.21', 'U2.38'],
  TIM1_CH2: ['U1.43', 'U2.39'], TIM1_CH2N: ['U1.24', 'U2.40'],
  TIM1_CH3: ['U1.44', 'U2.41'], TIM1_CH3N: ['U1.25', 'U2.42'],
  DRV_CS: ['U1.18', 'U2.32'], SPI1_SCK: ['U1.19', 'U2.31', 'U4.2'],
  SPI1_MISO: ['U1.20', 'U2.29', 'R307.1'],
  'Net-(U4-MISO)': ['U4.3', 'R307.2'],
  SPI1_MOSI: ['U1.58', 'U2.30', 'U4.4'],
  DRV_EN: ['U1.59', 'U2.33', 'R8.1'], DRV_nFAULT: ['U1.23', 'U2.28'],
  CAN_STB: ['U1.60', 'U3.8', 'R302.1'],
  STATUS_LED: ['U1.38', 'D3.1'],
  USB_DM: ['U1.45', 'U502.7'], USB_DP: ['U1.46', 'U502.8'],
  USB_DM_PORT: ['J6.A7', 'J6.B7', 'U501.1', 'U501.6', 'U502.2'],
  USB_DP_PORT: ['J6.A6', 'J6.B6', 'U501.3', 'U501.4', 'U502.1'],
  USB_VBUS: ['J6.A4', 'J6.A9', 'J6.B4', 'J6.B9', 'U501.5', 'C501.1', 'R503.1'],
  USB_CC1: ['J6.A5', 'R501.1'], USB_CC2: ['J6.B5', 'R502.1'],
  USB_NO_VBUS: ['U1.2', 'Q501.3', 'R505.2', 'U502.6'],
  TEMP_BOARD: ['U1.26', 'R507.2', 'C503.1'],
  NTC_DIV: ['R506.2', 'TH501.1', 'R507.1'],
  CAN_RX: ['U1.34', 'U3.4'], CAN_TX: ['U1.35', 'U3.1'],
  CANH: ['U3.7', 'D301.1', 'R301.1', 'J3.1'],
  CANL: ['U3.6', 'D301.2', 'R301.2', 'J3.2'],
  ENC_CS: ['U1.14', 'U4.1', 'R306.2'],
  ENC_A: ['U1.12', 'R303.2'], ENC_B: ['U1.13', 'R304.2'], ENC_Z: ['U1.51', 'R305.2'],
  PHASE_U: ['U2.9', 'Q1.3', 'Q2.2', 'J2.1'],
  PHASE_V: ['U2.16', 'Q3.3', 'Q4.2', 'J2.2'],
  PHASE_W: ['U2.19', 'Q5.3', 'Q6.2', 'J2.3']
};

const failures = [];
for (const required of [['R13.2', 'D2.2'], ['R14.2', 'D3.2'], ['D2.1', 'J5.1']]) {
  if (![...nets.values()].some(nodes => required.every(node => nodes.has(node)))) failures.push('LED polarity: ' + required.join(' / '));
}
for (const [name, requiredNodes] of Object.entries(expected)) {
  const nodes = nets.get(name);
  if (!nodes) { failures.push(`${name}: net missing`); continue; }
  for (const node of requiredNodes) if (!nodes.has(node)) failures.push(`${name}: missing ${node}`);
}
if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log(`PASS: ${Object.keys(expected).length} critical nets verified.`);
