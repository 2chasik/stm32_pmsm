const fs = require('fs');
const path = require('path');

const netlistPath = process.argv[2];
const globalRoot = process.argv[3] || process.env.KICAD10_FOOTPRINT_DIR;
if (!netlistPath) {
  console.error('Usage: node tools/verify_footprints.js <project.net> [KiCad-footprints-directory]');
  process.exit(2);
}

const source = fs.readFileSync(netlistPath, 'utf8');

function balancedBlocks(text, marker) {
  const out = [];
  let from = 0;
  while ((from = text.indexOf(marker, from)) >= 0) {
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let i = from; i < text.length; i++) {
      const c = text[i];
      if (inString) {
        if (escaped) escaped = false;
        else if (c === '\\') escaped = true;
        else if (c === '"') inString = false;
      } else if (c === '"') inString = true;
      else if (c === '(') depth++;
      else if (c === ')' && --depth === 0) {
        out.push(text.slice(from, i + 1));
        from = i + 1;
        break;
      }
    }
  }
  return out;
}

const controllerDir = path.resolve(__dirname, '..');
const failures = [];
let count = 0;

for (const block of balancedBlocks(source, '\n\t\t(comp')) {
  const ref = block.match(/\(ref "([^"]+)"\)/)?.[1];
  const footprint = block.match(/\(footprint "([^"]*)"\)/)?.[1] || '';
  if (!ref) continue;
  count++;
  if (!footprint || footprint === '<empty>') {
    failures.push(`${ref}: footprint is empty`);
    continue;
  }

  const split = footprint.indexOf(':');
  if (split < 1) {
    failures.push(`${ref}: invalid footprint link ${footprint}`);
    continue;
  }
  const library = footprint.slice(0, split);
  const name = footprint.slice(split + 1);
  let candidate;
  if (library === 'MotorDriver_Footprints') {
    candidate = path.join(controllerDir, 'MotorDriver_Footprints.pretty', `${name}.kicad_mod`);
  } else if (globalRoot) {
    candidate = path.join(globalRoot, `${library}.pretty`, `${name}.kicad_mod`);
  }
  if (candidate && !fs.existsSync(candidate)) failures.push(`${ref}: footprint file not found: ${candidate}`);
}

if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log(`PASS: ${count} components have assigned, resolvable footprints.`);
