const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

async function main() {
  const files = process.argv.slice(2);
  if (!files.length) throw new Error('usage: node render_svg.js <file.svg> [...]');
  for (const file of files) {
    const output = file.replace(/\.svg$/i, '.png');
    await sharp(fs.readFileSync(file), { density: 180 })
      .flatten({ background: '#ffffff' })
      .png()
      .toFile(output);
    console.log(path.resolve(output));
  }
}

main().catch((error) => {
  console.error(error.stack || error);
  process.exit(1);
});
