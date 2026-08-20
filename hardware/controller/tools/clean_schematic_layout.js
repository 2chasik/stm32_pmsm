const fs = require('fs');

function blocksAtTopLevel(text, keyword) {
  const blocks = [];
  let depth = 0;
  let inString = false;
  let escaped = false;
  let start = -1;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === '"') inString = false;
      continue;
    }
    if (c === '"') { inString = true; continue; }
    if (c === '(') {
      if (depth === 1 && text.startsWith(`(${keyword}`, i)) start = i;
      depth++;
    } else if (c === ')') {
      depth--;
      if (start >= 0 && depth === 1) {
        blocks.push([start, i + 1]);
        start = -1;
      }
    }
  }
  return blocks;
}

function childBlock(block, prefix) {
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = 0; i < block.length; i++) {
    const c = block[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === '"') inString = false;
      continue;
    }
    if (c === '"') { inString = true; continue; }
    if (c === '(') {
      if (depth === 1 && block.startsWith(prefix, i)) {
        const start = i;
        depth++;
        for (i++; i < block.length; i++) {
          const d = block[i];
          if (inString) {
            if (escaped) escaped = false;
            else if (d === '\\') escaped = true;
            else if (d === '"') inString = false;
          } else if (d === '"') inString = true;
          else if (d === '(') depth++;
          else if (d === ')' && --depth === 1) return [start, i + 1];
        }
      }
      depth++;
    } else if (c === ')') depth--;
  }
  return null;
}

function updateProperty(block, name, x, y, angle, hide = false, fontSize = null) {
  const span = childBlock(block, `(property "${name}"`);
  if (!span) return block;
  let prop = block.slice(span[0], span[1]);
  prop = prop.replace(/\(at\s+[-\d.]+\s+[-\d.]+(?:\s+[-\d.]+)?\)/, `(at ${x.toFixed(2)} ${y.toFixed(2)} ${angle})`);
  if (hide && !/\(hide yes\)/.test(prop)) {
    const effects = prop.indexOf('(effects');
    prop = prop.slice(0, effects) + '(hide yes)\n\t\t\t' + prop.slice(effects);
  }
  if (fontSize !== null) {
    prop = prop.replace(/\(size\s+[-\d.]+\s+[-\d.]+\)/, `(size ${fontSize} ${fontSize})`);
  }
  return block.slice(0, span[0]) + prop + block.slice(span[1]);
}

function cleanFile(path) {
  let text = fs.readFileSync(path, 'utf8');
  const renameMaps = {
    'power_stage.kicad_sch': {
      J_MOTOR: 'J2', RG_GHA: 'R201', RG_GLA: 'R202', RG_GHB: 'R203', RG_GLB: 'R204', RG_GHC: 'R205', RG_GLC: 'R206',
      RSH_U: 'R207', RSH_V: 'R208', RSH_W: 'R209'
    },
    'interfaces.kicad_sch': {
      C_CAN_VCC: 'C301', C_CAN_VIO: 'C302', C_ENC_A: 'C303', C_ENC_B: 'C304', C_ENC_Z: 'C305',
      D_CAN_ESD: 'D301', D_ENC_A: 'D302', D_ENC_B: 'D303', D_ENC_Z: 'D304',
      J_CAN: 'J3', J_ENC: 'J4', RTERM_CAN: 'R301', R_CAN_STB: 'R302', R_ENC_A: 'R303', R_ENC_B: 'R304', R_ENC_Z: 'R305'
    },
    'power_input.kicad_sch': {
      C_VBUS: 'C401', J_PWR_IN: 'J5', R_VBUS_TOP: 'R401', R_VBUS_BOT: 'R402'
    }
  };
  const map = renameMaps[path.replace(/^.*[\\/]/, '')] || {};
  for (const [oldRef, newRef] of Object.entries(map)) text = text.replaceAll(`"${oldRef}"`, `"${newRef}"`);
  const spans = blocksAtTopLevel(text, 'symbol').reverse();
  for (const [start, end] of spans) {
    let block = text.slice(start, end);
    const ref = block.match(/\(property "Reference" "([^"]+)"/)?.[1];
    const lib = block.match(/\(lib_id "([^"]+)"/)?.[1] || '';
    const anchor = block.match(/\(lib_id "[^"]+"\)[\s\S]*?\(at\s+([\d.-]+)\s+([\d.-]+)(?:\s+([\d.-]+))?\)/);
    if (!ref || !anchor) continue;
    const x = Number(anchor[1]);
    const y = Number(anchor[2]);
    if (ref.startsWith('#PWR') || ref.startsWith('#FLG')) {
      block = updateProperty(block, 'Reference', x, y, 0, true, 1.0);
    } else if (lib.startsWith('Device:') || /^Q\d+$/.test(ref) || /^R(G|SH)_/.test(ref)) {
      block = updateProperty(block, 'Reference', x + 3.8, y - 3.2, 0, false, 1.0);
      block = updateProperty(block, 'Value', x + 3.8, y + 3.2, 0, false, 1.0);
    } else if (lib.startsWith('Connector_')) {
      block = updateProperty(block, 'Reference', x + 5.0, y - 5.0, 0, false, 1.0);
      block = updateProperty(block, 'Value', x + 5.0, y + 5.0, 0, false, 1.0);
    }
    if (/power_stage\.kicad_sch$/i.test(path)) {
      if (/^RG_/.test(ref)) {
        block = updateProperty(block, 'Reference', x, y, 0, true, 1.0);
        block = updateProperty(block, 'Value', x, y, 0, true, 1.0);
      } else if (/^Q[1-6]$/.test(ref)) {
        block = updateProperty(block, 'Value', x, y, 0, true, 1.0);
      } else if (/^C_BUS[1-3]$/.test(ref)) {
        block = updateProperty(block, 'Value', x, y, 0, true, 1.0);
      }
    }
    if (/interfaces\.kicad_sch$/i.test(path) && /^(R_ENC_|D_ENC_)/.test(ref)) {
      block = updateProperty(block, 'Reference', x, y, 0, true, 1.0);
      block = updateProperty(block, 'Value', x, y, 0, true, 1.0);
    }
    if (/power_input\.kicad_sch$/i.test(path) && /^R_VBUS_(TOP|BOT)$/.test(ref)) {
      block = updateProperty(block, 'Reference', x, y, 0, true, 1.0);
      block = updateProperty(block, 'Value', x, y, 0, true, 1.0);
    }
    text = text.slice(0, start) + block + text.slice(end);
  }
  fs.writeFileSync(path, text);
}

for (const path of process.argv.slice(2)) cleanFile(path);
