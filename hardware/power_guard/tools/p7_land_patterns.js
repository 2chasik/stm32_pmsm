'use strict';
// Manufacturer top-view land patterns: Nexperia SOT1023 p3, Vishay WSLP p2.
const fs=require('fs'),path=require('path');
const pad=(n,x,y,w,h,layers)=>`(pad "${n}" smd rect (at ${x} ${y}) (size ${w} ${h}) (layers ${layers.map(s=>JSON.stringify(s)).join(' ')}))`;
function footprint(name,desc,body){return `(footprint "${name}" (version 20241229) (generator "pcbnew") (layer "F.Cu") (descr ${JSON.stringify(desc)}) (attr smd) (solder_mask_margin 0.075)
(fp_text reference "REF**" (at 0 -4.6) (layer "F.SilkS") (effects (font (size 1 1) (thickness 0.15))))
(fp_text value "${name}" (at 0 4.6) (layer "F.Fab") (effects (font (size 1 1) (thickness 0.15))))
${body.join('\n')})\n`;}
function write(dir){
 const f=[];
 // Drain cap and main body are overlapping pad 5 pieces with continuous copper.
 f.push(pad(5,0,-1.2,4.2,4.6,['F.Cu','F.Mask']),pad(5,0,-2.75,4.7,1.5,['F.Cu','F.Mask']));
 for(const [i,x] of [-1.905,-.635,.635,1.905].entries()){
  f.push(pad(i+1,x,2.725,.7,1.15,['F.Cu','F.Mask']),pad('',x,2.725,.6,1.05,['F.Paste']),pad('',x,-3,.6,.9,['F.Paste']));
 }
 for(const x of [-1.15,0,1.15])for(const y of [-1.15,-.3,.55])f.push(pad('',x,y,.9,.6,['F.Paste']));
 f.push('(fp_rect (start -2.725 -3.775) (end 2.725 3.575) (stroke (width 0.05) (type solid)) (fill none) (layer "F.CrtYd"))',
 '(fp_rect (start -2.65 -3.4) (end 2.65 1.3) (stroke (width 0.1) (type solid)) (fill none) (layer "F.Fab"))',
 '(fp_circle (center -2.45 2.7) (end -2.35 2.7) (stroke (width 0.15) (type solid)) (fill solid) (layer "F.SilkS"))');
 fs.writeFileSync(path.join(dir,'LFPAK56E_SOT1023.kicad_mod'),footprint('LFPAK56E_SOT1023','PSMN4R8-100YSE; Nexperia SOT1023 recommended reflow land pattern Rev2 p3; top view',f));
 fs.writeFileSync(path.join(dir,'WSLP2512_4mR.kicad_mod'),footprint('WSLP2512_4mR','Vishay WSLP2512 0.001..0.006 ohm: a3.05 b3.68 inner-gap1.27 mm; doc30122 p2',[
  pad(1,-2.16,0,3.05,3.68,['F.Cu','F.Paste','F.Mask']),pad(2,2.16,0,3.05,3.68,['F.Cu','F.Paste','F.Mask']),
  '(fp_rect (start -3.43 -1.72) (end 3.43 1.72) (stroke (width 0.1) (type solid)) (fill none) (layer "F.Fab"))',
  '(fp_rect (start -3.94 -2.1) (end 3.94 2.1) (stroke (width 0.05) (type solid)) (fill none) (layer "F.CrtYd"))'
 ]));
}
module.exports={write};
