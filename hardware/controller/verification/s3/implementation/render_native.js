const fs=require('fs'),path=require('path'),sharp=require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp');
const dir=process.argv[2];if(!dir)throw Error('SVG directory required');
(async()=>{for(const name of fs.readdirSync(dir).filter(n=>n.endsWith('.svg'))){const out=path.join(dir,name.replace(/\.svg$/,'.png'));await sharp(path.join(dir,name),{density:300}).resize({width:1500}).flatten({background:'#ffffff'}).png().toFile(out);console.log(out);}})().catch(e=>{console.error(e.message);process.exitCode=1;});
