'use strict';
const fs=require('fs'),path=require('path'),g=require('../../controller/tools/schematic_static');
const dir=process.argv[2]||'hardware/power_guard/verification/p7/candidate-final/P7_Footprints.pretty';
const checks=[],check=(name,p)=>checks.push({name,pass:!!p}),near=(x,y)=>Math.abs(x-y)<1e-8;
const pads=file=>g.children(g.parse(fs.readFileSync(file,'utf8')),'pad').map(p=>({n:p[1],at:g.child(p,'at').slice(1).map(Number),size:g.child(p,'size').slice(1).map(Number),layers:g.child(p,'layers').slice(1)}));
const f=pads(path.join(dir,'LFPAK56E_SOT1023.kicad_mod'));
for(let i=0;i<4;i++){const p=f.find(p=>p.n===String(i+1));check('SOT1023 lead'+(i+1),p&&near(p.at[0],-1.905+i*1.27)&&near(p.at[1],2.725)&&near(p.size[0],.7)&&near(p.size[1],1.15));}
const drain=f.filter(p=>p.n==='5');check('Two overlapping continuous drain rectangles',drain.length===2&&drain.some(p=>p.size[0]===4.2&&p.size[1]===4.6&&p.at[1]===-1.2)&&drain.some(p=>p.size[0]===4.7&&p.size[1]===1.5&&p.at[1]===-2.75));
check('Four lead and13drain paste apertures',f.filter(p=>p.layers.length===1&&p.layers[0]==='F.Paste').length===17);
const r=pads(path.join(dir,'WSLP2512_4mR.kicad_mod'));
check('WSLP4mR two3.05x3.68 lands',r.length===2&&r.every(p=>p.size[0]===3.05&&p.size[1]===3.68));
check('WSLP4mR gap1.27',near(r[1].at[0]-r[0].at[0]-3.05,1.27));
const ep=pads(path.join(process.env.KICAD10_FOOTPRINT_DIR,'Package_SO.pretty/TSSOP-16-1EP_4.4x5mm_P0.65mm.kicad_mod')).filter(p=>p.n==='17');
const extent=i=>Math.max(...ep.map(p=>p.at[i]+p.size[i]/2))-Math.min(...ep.map(p=>p.at[i]-p.size[i]/2));
check('LT3013FE16 exposed copper2.94x3.58',near(extent(0),2.94)&&near(extent(1),3.58));
console.log(JSON.stringify({pass:checks.every(c=>c.pass),checks,manufacturerDrawingCompared:true,assemblyProcessQualified:false},null,2));if(checks.some(c=>!c.pass))process.exitCode=1;
