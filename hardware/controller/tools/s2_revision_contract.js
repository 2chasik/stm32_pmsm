// Explicit review-copy exceptions: J1 service holes and a separately preserved
// TI land-pattern correction. Placement does not authorize other electrical edits.
'use strict';
const fs = require('fs'), path = require('path');
const {parse, children, analyze} = require('./schematic_static.js');
const child=(a,k)=>children(a,k)[0], val=(a,k)=>child(a,k)?.[1];
const prop=(a,k)=>children(a,'property').find(p=>p[1]===k)?.[2];
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const near=(a,b)=>Math.abs(Number(a)-Number(b))<0.00001;
const ast=p=>parse(fs.readFileSync(p,'utf8'));
const ref=f=>prop(f,'Reference');
const sorted=a=>[...a].sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
// KiCad rotations can quantize local coordinates by one nanometre. Only
// coordinate tuples receive this tolerance; all other fields remain exact.
const coordinateKeys=new Set(['at','start','end','mid','center','xy']);
function geometryEqual(a,b){
  if(!Array.isArray(a)||!Array.isArray(b))return a===b;
  if(a.length!==b.length)return false;
  if(coordinateKeys.has(a[0])&&a[0]===b[0]&&a.slice(1).every(x=>Number.isFinite(Number(x)))&&b.slice(1).every(x=>Number.isFinite(Number(x))))
    return a.slice(1).every((x,i)=>Math.abs(Number(x)-Number(b[i+1]))<=0.00000101);
  return a.every((x,i)=>geometryEqual(x,b[i]));
}
function audit({sourceDir,candidateDir,previousBoard,candidateBoard,fetBaselineBoard}) {
  const errors=[], checks=[];
  const check=(id,pass)=>{checks.push({id,pass:!!pass});if(!pass)errors.push(id);};
  const previous=ast(previousBoard), candidate=ast(candidateBoard);
  const prevFps=new Map(children(previous,'footprint').map(f=>[ref(f),f]));
  const newFps=new Map(children(candidate,'footprint').map(f=>[ref(f),f]));
  const correctedFets=fetBaselineBoard ? new Map(children(ast(fetBaselineBoard),'footprint').map(f=>[ref(f),f])) : prevFps;
  const withoutFp=a=>a.filter(x=>!Array.isArray(x)||x[0]!=='footprint');
  if(fetBaselineBoard){
    const correctedAst=ast(fetBaselineBoard);
    check('FETbaselineOutlineSetupUnchanged',equal(withoutFp(previous),withoutFp(correctedAst)));
    for(const [r,f] of correctedFets)if(!/^Q[1-6]$/.test(r))check('FETbaselineOtherFootprint:'+r,equal(f,prevFps.get(r)));
    const normalizeFet=f=>{
      const copy=JSON.parse(JSON.stringify(f));
      for(const p of children(copy,'pad'))child(p,'at')[1]='PAD_X';
      for(const g of copy.filter(x=>Array.isArray(x)&&String(val(x,'layer')).endsWith('.CrtYd'))){
        const visit=a=>{for(const n of a)if(Array.isArray(n)){if(['start','end','xy'].includes(n[0]))n[1]='COURTYARD_X';else visit(n);}};
        visit(g);
      }
      return copy;
    };
    const checkCorrection=(label,old,fixed)=>{
      check('FETonlyDocumentedCoordinates:'+label,equal(normalizeFet(old),normalizeFet(fixed)));
      const courtyard=f=>f.filter(x=>Array.isArray(x)&&String(val(x,'layer')).endsWith('.CrtYd'));
      const expectedCourtyard=JSON.parse(JSON.stringify(courtyard(old)));
      let expanded=0;
      const expand=a=>{for(const n of a)if(Array.isArray(n)){
        if(['start','end','xy'].includes(n[0])&&near(n[1],-3.3)){n[1]='-3.75';expanded++;}
        else expand(n);
      }};
      expand(expectedCourtyard);
      check('FETexactExpandedCourtyard:'+label,expanded>0&&geometryEqual(expectedCourtyard,courtyard(fixed)));
      const before=children(old,'pad'), after=children(fixed,'pad');
      const pasteMap=[[-1.786,-2.757],[0.113,-0.050],[1.757,1.594],[3.073,2.910]];
      let copperCount=0,pasteCount=0;
      for(let i=0;i<before.length;i++){
        const a=before[i],b=after[i],x=Number(child(a,'at')[1]),layers=child(a,'layers').slice(1);
        let target=x;
        if(['1','3'].includes(a[1])&&layers.some(l=>l.endsWith('.Cu'))){target=-2.770;copperCount++;}
        else if(layers.length===1&&layers[0].endsWith('.Paste')){
          const match=pasteMap.find(([old])=>near(old,x));
          check('FETknownStencilColumn:'+label+':'+i,!!match);
          target=match?.[1];pasteCount++;
        }
        check('FETcorrectedPadX:'+label+':'+i,b&&near(child(b,'at')[1],target));
      }
      check('FET4Copper16Stencil:'+label,copperCount===4&&pasteCount===16);
    };
    for(const r of ['Q1','Q2','Q3','Q4','Q5','Q6'])checkCorrection(r,prevFps.get(r),correctedFets.get(r));
    checkCorrection('localLibrary',ast(path.join(sourceDir,'MotorDriver_Footprints.pretty/CSD18540Q5B_DNK.kicad_mod')),
      ast(path.join(candidateDir,'MotorDriver_Footprints.pretty/CSD18540Q5B_DNK.kicad_mod')));
  }
  check('same118References',equal([...prevFps.keys()].sort(),[...newFps.keys()].sort())&&newFps.size===118);
  const padContract=(p,f)=>p.map(x=>Array.isArray(x)&&x[0]==='at'
    ?['at',x[1],x[2],(((Number(x[3]||0)-Number(child(f,'at')?.[3]||0))%360)+360)%360]:x);
  // Preserve the complete footprint/pad AST, including clearance overrides,
  // padstack/primitives, mask/paste rules and all courtyard artwork. Only
  // placement and existing text-label positions are allowed to change.
  // A native save can reorder sibling pads/graphics. Match them by their
  // preserved UUID (properties by name), without reordering polygon vertices.
  const siblingKey=x=>Array.isArray(x)?JSON.stringify([x[0],val(x,'uuid')??(typeof x[1]==='string'?x[1]:'' )]):JSON.stringify(x);
  const fpContract=f=>f.filter(x=>!Array.isArray(x)||x[0]!=='at').map(x=>{
    if(!Array.isArray(x))return x;
    if(x[0]==='pad')return padContract(x,f);
    if(x[0]==='property'||x[0]==='fp_text')return x.filter(y=>!Array.isArray(y)||y[0]!=='at');
    return x;
  }).sort((a,b)=>siblingKey(a).localeCompare(siblingKey(b))||JSON.stringify(a).localeCompare(JSON.stringify(b)));
  for(const [r,f] of newFps) if(r!=='J1') check('preservedElectricalLandPattern:'+r,geometryEqual(fpContract(f),fpContract(/^Q[1-6]$/.test(r)?correctedFets.get(r):prevFps.get(r))));
  for(const r of ['H1','H2','H3','H4','U4']) check('fixedMechanicalOrOutlet:'+r,equal(newFps.get(r),prevFps.get(r)));
  // J2 copper/body/phase labels stay fixed; only its existing reference position
  // may move to avoid the newly grouped V-phase capacitor solder mask.
  const fixedJ2=f=>f.map(x=>Array.isArray(x)&&x[0]==='property'&&x[1]==='Reference'
    ?x.filter(y=>!Array.isArray(y)||y[0]!=='at'):x);
  check('fixedMechanicalOrOutlet:J2',equal(fixedJ2(newFps.get('J2')),fixedJ2(prevFps.get('J2'))));
  check('boardOutlineSetupAndRoutingUnchanged',equal(withoutFp(previous),withoutFp(candidate)));
  const oldJ1=prevFps.get('J1'), j1=newFps.get('J1');
  const pads=children(j1,'pad').sort((a,b)=>Number(a[1])-Number(b[1]));
  const expectedNets=['+3.3V','SWDIO','SWCLK','NRST','GND'];
  check('J1sameIdentityAndSchematicPath',val(j1,'uuid')===val(oldJ1,'uuid')&&equal(child(j1,'path'),child(oldJ1,'path')));
  check('J1fiveUniqueNumberedHoles',equal(pads.map(p=>p[1]),['1','2','3','4','5']));
  for(const p of pads){
    const old=children(oldJ1,'pad').find(x=>x[1]===p[1]);
    check('J1pinNetIdentity:'+p[1],old&&val(p,'uuid')===val(old,'uuid')&&equal(child(p,'net'),child(old,'net'))&&child(p,'net')?.at(-1).replace(/^\/+/, '')===expectedNets[Number(p[1])-1]);
    check('J1platedHoleAndCopper:'+p[1],p[2]==='thru_hole'&&['circle','rect','roundrect'].includes(p[3])
      &&near(val(p,'drill'),1)&&child(p,'size')?.slice(1).every(n=>near(n,2))
      &&equal([...child(p,'layers').slice(1)].sort(),['*.Cu','*.Mask']));
    const pos=child(p,'at');
    check('J1centered2_54mmRow:'+p[1],pos&&near(pos[1],(Number(p[1])-3)*2.54)&&near(pos[2],0));
  }
  const attrs=child(j1,'attr')?.slice(1)||[];
  check('J1frontServiceFace',val(j1,'layer')==='F.Cu');
  check('J1notPurchasedOrMachinePlaced',['through_hole','exclude_from_bom','exclude_from_pos_files'].every(x=>attrs.includes(x))&&!attrs.includes('dnp'));
  check('J1noConnectorModel',children(j1,'model').length===0);
  // Only J1 instance metadata may differ in schematics. Pin geometry, wires,
  // labels, power symbols, library symbols and every other instance are exact.
  const allowedFields=new Set(['Value','Footprint','Datasheet','Description','MPN','LCSC','LCSC Part #','Manufacturer','Manufacturer_Part_Number']);
  const normalizeJ1=f=>f.filter(x=>!Array.isArray(x)||!(x[0]==='property'&&allowedFields.has(x[1]))&&!['in_bom','in_pos_files'].includes(x[0]));
  const sheets=['stm32G474.kicad_sch','interfaces.kicad_sch','power_input.kicad_sch','power_stage.kicad_sch','usb_service.kicad_sch'];
  const changedSheets=[];
  for(const sheet of sheets){
    const a=ast(path.join(sourceDir,sheet)), b=ast(path.join(candidateDir,sheet));
    if(equal(a,b))continue;
    changedSheets.push(sheet);
    const aj=children(a,'symbol').filter(s=>ref(s)==='J1'),bj=children(b,'symbol').filter(s=>ref(s)==='J1');
    check('J1singleInstance:'+sheet,aj.length===1&&bj.length===1);
    if(aj.length!==1||bj.length!==1)continue;
    check('J1instanceOnlyMetadata:'+sheet,equal(normalizeJ1(aj[0]),normalizeJ1(bj[0])));
    const strip=a=>a.filter(x=>!(Array.isArray(x)&&x[0]==='symbol'&&ref(x)==='J1'));
    check('schematicOtherNodesUnchanged:'+sheet,equal(strip(a),strip(b)));
    check('J1schematicExclusions:'+sheet,val(bj[0],'in_bom')==='no'&&val(bj[0],'in_pos_files')==='no'&&val(bj[0],'on_board')==='yes'&&val(bj[0],'dnp')==='no');
    check('J1schematicPCBImplementationMatch:'+sheet,prop(bj[0],'Value')===prop(j1,'Value')&&prop(bj[0],'Footprint')===j1[1]);
  }
  check('exactlyOneSchematicSheetChanged',changedSheets.length===1);
  const oldModel=analyze(sourceDir),newModel=analyze(candidateDir);
  const graph=m=>sorted([...m.components.values()].flatMap(c=>c.pins.map(p=>[c.ref,p.number,p.net])));
  check('schematicGraphExactlyPreserved',oldModel.errors.length===0&&newModel.errors.length===0&&equal(graph(oldModel),graph(newModel)));
  const localPath=path.join(candidateDir,'MotorDriver_Footprints.pretty',j1[1].split(':').at(-1)+'.kicad_mod');
  check('J1ProjectLocalFootprint',j1[1].startsWith('MotorDriver_Footprints:')&&fs.existsSync(localPath));
  return {pass:!errors.length,checks,errors,changedSheets,j1Footprint:j1[1],electricalGraphPreserved:!errors.includes('schematicGraphExactlyPreserved'),qualified:false};
}
module.exports={audit};
