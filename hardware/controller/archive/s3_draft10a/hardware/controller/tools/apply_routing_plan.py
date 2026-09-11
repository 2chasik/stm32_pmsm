"""Apply explicit copper to a NEW review PCB, with native geometry and reload checks.

Preserves every source footprint/pad electrical and placement contract. Does not
approve current capacity, reference-plane continuity, fabrication or operation.
"""
import argparse,ctypes,hashlib,json,math,os,re,threading
from pathlib import Path

def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()

# Review stackup JLC04161H-7628: nominal board 1.6 mm; sourced material
# thicknesses sum to 1.5862 mm. This guard does not qualify impedance or finish.
EXPECTED_STACKUP_LAYERS=[
 ('F.Cu','copper',.035,None,None),
 ('dielectric 1','prepreg',.2104,'7628',4.4),
 ('In1.Cu','copper',.0152,None,None),
 ('dielectric 2','core',1.065,'FR4',4.6),
 ('In2.Cu','copper',.0152,None,None),
 ('dielectric 3','prepreg',.2104,'7628',4.4),
 ('B.Cu','copper',.035,None,None)]

def stackup_contract(text):
 """Parse the actual setup node independent of LF/CRLF and native formatting."""
 roots=[];stack=[roots]
 for token in re.findall(r'"(?:\\.|[^"\\])*"|[()]|[^\s()"]+',text):
  if token=='(':
   node=[];stack[-1].append(node);stack.append(node)
  elif token==')':
   if len(stack)==1:raise ValueError('Unbalanced PCB S-expression')
   stack.pop()
  else:stack[-1].append(token)
 if len(stack)!=1 or len(roots)!=1 or roots[0][0]!='kicad_pcb':raise ValueError('Invalid PCB S-expression')
 def children(node,key):return [v for v in node if isinstance(v,list) and v and v[0]==key]
 def only(node,key):
  matches=children(node,key)
  if len(matches)!=1:raise ValueError('Expected exactly one '+key+' in PCB stackup contract')
  return matches[0]
 def value(node,key,required=True):
  matches=children(node,key)
  if not matches and not required:return None
  entry=only(node,key)
  if len(entry)!=2 or not isinstance(entry[1],str):raise ValueError('Invalid stackup property: '+key)
  return json.loads(entry[1]) if entry[1].startswith('"') else entry[1]
 board=roots[0];setup=only(board,'setup');stackup=only(setup,'stackup')
 nominal=float(value(only(board,'general'),'thickness'))
 if nominal!=1.6:raise ValueError('Review nominal board thickness must remain 1.6 mm')
 raw_layers=children(stackup,'layer');layers=[]
 for node in raw_layers:
  if len(node)<2 or not isinstance(node[1],str):raise ValueError('Invalid stackup layer')
  name=json.loads(node[1]) if node[1].startswith('"') else node[1]
  if any(not isinstance(v,list) or not v or v[0] not in ['type','thickness','material','epsilon_r','loss_tangent'] for v in node[2:]):raise ValueError('Unexpected stackup layer property')
  kind=value(node,'type');thickness=float(value(node,'thickness'));material=value(node,'material',False);epsilon=value(node,'epsilon_r',False)
  epsilon=None if epsilon is None else float(epsilon)
  loss=value(node,'loss_tangent',False)
  # KiCad 10 adds 0.02 on dielectric layers when the source omits loss.
  # Only that documented native default is tolerated; it is not supplier data.
  if loss is not None and (kind=='copper' or float(loss)!=.02):raise ValueError('Unexpected dielectric loss value')
  layers.append((name,kind,thickness,material,epsilon))
 if layers!=EXPECTED_STACKUP_LAYERS:raise ValueError('Review stackup layers/thickness/material/epsilon differ from JLC04161H-7628')
 if value(stackup,'dielectric_constraints')!='yes':raise ValueError('Explicit dielectric constraints are required')
 finish=value(stackup,'copper_finish',False)
 if finish not in [None,'None']:raise ValueError('Unexpected finish; supplier finish is not qualified')
 if any(not isinstance(v,list) or not v or v[0] not in ['layer','dielectric_constraints','copper_finish'] for v in stackup[1:]):raise ValueError('Unexpected stackup property')
 return {'nominalThicknessMM':nominal,'materialThicknessSumMM':round(sum(v[2] for v in layers),7),
  'layers':[{'name':v[0],'type':v[1],'thicknessMM':v[2],'material':v[3],'epsilonR':v[4]} for v in layers],
  'dielectricConstraints':True,'maskThicknessSpecified':False,
  'nativeDefaultsAllowed':{'dielectricLossTangent':.02,'copperFinish':'None'},'qualified':False}

def native_stackup_check(board,p):
 settings=board.GetDesignSettings()
 if not settings.m_HasStackup:raise ValueError('Native board has no explicit stackup')
 if board.GetCopperLayerCount()!=4 or abs(p.ToMM(settings.GetBoardThickness())-1.6)>1e-9:raise ValueError('Native stackup layer count or nominal thickness mismatch')
 return True

def main():
 ap=argparse.ArgumentParser(description=__doc__)
 for name in ['source','project','plan','output','report','expected-source-sha256']:ap.add_argument('--'+name,required=True)
 a=ap.parse_args();src=Path(a.source).resolve();pro=Path(a.project).resolve();out=Path(a.output).resolve();rep=Path(a.report).resolve();planfile=Path(a.plan).resolve()
 if out.exists() or rep.exists() or src==out:raise ValueError('New output and report paths required')
 if sha(src)!=a.expected_source_sha256:raise ValueError('Source SHA mismatch')
 source_stackup=stackup_contract(src.read_text(encoding='utf-8-sig'))
 before=sha(src);prohash=sha(pro);ctypes.windll.kernel32.SetErrorMode(0x8003)
 timer=threading.Timer(55,lambda:os._exit(124));timer.daemon=True;timer.start()
 import pcbnew as p
 manager=p.GetSettingsManager();manager.LoadProject(str(pro));b=p.LoadBoard(str(src));b.SetProject(manager.GetProject(str(pro)));b.BuildConnectivity()
 native_stackup_check(b,p)
 if len(b.GetTracks()) or len(b.Zones()):raise ValueError('Use an unrouted source and one complete merged plan; existing copper is not checked by this writer')
 layers={'F.Cu':p.F_Cu,'In1.Cu':p.In1_Cu,'In2.Cu':p.In2_Cu,'B.Cu':p.B_Cu};alllayers=list(layers.values())
 nets={n.GetNetname():n.GetNetCode() for n in b.GetNetsByNetcode().values() if n.GetNetname()}
 vec=lambda xy:p.VECTOR2I(p.FromMM(xy[0]),p.FromMM(xy[1]))
 xy=lambda v:[round(p.ToMM(v.x),6),round(p.ToMM(v.y),6)]
 def fp_contract(board):
  return sorted((f.GetReference(),f.m_Uuid.AsString(),f.GetFPIDAsString(),f.GetValue(),f.GetLayer(),tuple(xy(f.GetPosition())),f.GetOrientationDegrees(),int(f.GetAttributes()),
   sorted((q.m_Uuid.AsString(),q.GetNumber(),q.GetNetname(),tuple(xy(q.GetPosition())),tuple(xy(q.GetSize())),tuple(xy(q.GetDrillSize())),int(q.GetShape()),tuple(q.GetLayerSet().Seq())) for q in f.Pads())) for f in board.GetFootprints())
 initial=fp_contract(b);plan=json.loads(planfile.read_text(encoding='utf-8-sig'));entries=[];violations=[]
 for i,s in enumerate(plan.get('segments',[])):
  if s['net'] not in nets or s['width']<.2 or s['layer'] not in layers:raise ValueError('Unknown net/layer or subminimum width')
  if not all(math.isfinite(x) for x in s['start']+s['end']+[s['width']]):raise ValueError('Nonfinite track')
  if math.dist(s['start'],s['end'])<.00001:continue
  t=p.PCB_TRACK(b);t.SetStart(vec(s['start']));t.SetEnd(vec(s['end']));t.SetWidth(p.FromMM(s['width']));t.SetLayer(layers[s['layer']]);t.SetNetCode(nets[s['net']]);entries.append((s,'track',i,t))
 for i,s in enumerate(plan.get('vias',[])):
  if s['net'] not in nets or s['diameter']<.6 or s['drill']<.3 or (s['diameter']-s['drill'])/2<.1:raise ValueError('Unknown net or unsupported via')
  t=p.PCB_VIA(b);t.SetPosition(vec(s['at']));t.SetWidth(p.FromMM(s['diameter']));t.SetDrill(p.FromMM(s['drill']));t.SetLayerPair(p.F_Cu,p.B_Cu);t.SetNetCode(nets[s['net']]);entries.append((s,'via',i,t))
 identities=[t.m_Uuid.AsString() for _,_,_,t in entries]
 if len(identities)!=len(set(identities)):raise ValueError('Duplicate planned copper UUID')
 pads=[(f,q) for f in b.GetFootprints() for q in f.Pads()]
 for s,kind,i,t in entries:
  box=t.GetBoundingBox();box.Inflate(p.FromMM(.251));used=alllayers if kind=='via' else [t.GetLayer()]
  for f,q in pads:
   if not box.Intersects(q.GetBoundingBox()):continue
   if q.GetNetname()!=s['net']:
    for l in used:
     if q.IsOnLayer(l) and t.GetEffectiveShape(l).Collide(q.GetEffectiveShape(l),p.FromMM(.2)-1):
      violations.append({'index':i,'kind':kind,'name':s.get('name'),'type':'pad_clearance','against':f.GetReference()+'.'+q.GetNumber(),'net':q.GetNetname(),'layer':b.GetLayerName(l)});break
    if q.GetDrillSize().x and t.GetEffectiveShape(used[0]).Collide(q.GetEffectiveHoleShape(),p.FromMM(.25)-1):violations.append({'index':i,'kind':kind,'name':s.get('name'),'type':'hole_clearance','against':f.GetReference()+'.'+q.GetNumber()})
   if kind=='via' and q.GetDrillSize().x and t.GetEffectiveHoleShape().Collide(q.GetEffectiveHoleShape(),p.FromMM(.25)-1):violations.append({'index':i,'kind':kind,'type':'hole_to_hole','against':f.GetReference()+'.'+q.GetNumber()})
  pts=[s['at']] if kind=='via' else [s['start'],s['end']];r=(s['diameter'] if kind=='via' else s['width'])/2
  if any(min(x-77.5,29.5-math.hypot(x-100,y-100))-r<.5-1e-6 for x,y in pts):violations.append({'index':i,'kind':kind,'name':s.get('name'),'type':'copper_edge'})
 for ai,(s,kind,i,t) in enumerate(entries):
  for v,kind2,j,u in entries[ai+1:]:
   box=t.GetBoundingBox();box.Inflate(p.FromMM(.251))
   if not box.Intersects(u.GetBoundingBox()):continue
   if s['net']!=v['net'] and any(t.IsOnLayer(l) and u.IsOnLayer(l) and t.GetEffectiveShape(l).Collide(u.GetEffectiveShape(l),p.FromMM(.2)-1) for l in alllayers):violations.append({'index':i,'kind':kind,'name':s.get('name'),'type':'track_clearance','otherIndex':j,'otherKind':kind2,'otherName':v.get('name')})
   if kind==kind2=='via' and t.GetEffectiveHoleShape().Collide(u.GetEffectiveHoleShape(),p.FromMM(.25)-1):violations.append({'index':i,'kind':kind,'type':'via_hole_clearance','otherIndex':j})
 rep.parent.mkdir(parents=True,exist_ok=True)
 result={'source':str(src),'sourceSha256':before,'projectSha256':prohash,'planSha256':sha(planfile),'nativeVersion':p.Version(),'newTracks':sum(k=='track' for _,k,_,_ in entries),'newVias':sum(k=='via' for _,k,_,_ in entries),'geometryViolations':violations,'qualified':False}
 if violations:
  rep.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({'written':False,'violations':len(violations),'first':violations[:20]}));timer.cancel();return 2
 for _,_,_,t in entries:b.Add(t)
 def track_contract(board):
  return sorted((t.m_Uuid.AsString(),t.GetNetname(),t.GetLayer(),tuple(xy(t.GetStart())),tuple(xy(t.GetEnd())),round(p.ToMM(t.GetWidth(p.F_Cu) if isinstance(t,p.PCB_VIA) else t.GetWidth()),6),round(p.ToMM(t.GetDrillValue()),6) if isinstance(t,p.PCB_VIA) else None) for t in board.GetTracks())
 expected=track_contract(b);out.parent.mkdir(parents=True,exist_ok=True)
 if not p.SaveBoard(str(out),b,True):raise ValueError('Native save failed')
 loaded=p.LoadBoard(str(out));actual=track_contract(loaded)
 native_stackup_check(loaded,p)
 saved_stackup=stackup_contract(out.read_text(encoding='utf-8-sig'))
 if saved_stackup!=source_stackup:raise ValueError('Saved stackup contract changed; do not adopt output')
 if fp_contract(loaded)!=initial or actual!=expected:raise ValueError('Reload changed footprint or track/net contract; do not adopt output')
 if sha(src)!=before or sha(pro)!=prohash:raise ValueError('Input changed during routing write')
 isolation=[dict(name=s.get('name'),kind=kind,uuid=t.m_Uuid.AsString(),requestedUuid=s.get('uuid'),net=s['net'],at=s.get('at'),start=s.get('start'),end=s.get('end'),planeExclusionImplemented=False) for s,kind,_,t in entries if s.get('kelvinIsolation')]
 result.update(output=str(out),outputSha256=sha(out),sourceUnchanged=True,projectUnchanged=True,footprintPadNetContractPreserved=True,trackNetReloadVerified=True,tracksAfter=len(loaded.GetTracks()),zonesAfter=len(loaded.Zones()),trackContracts=actual,kelvinIsolationRequired=isolation,
  stackupGuard={'sourceNativeHasStackup':True,'savedNativeHasStackup':True,'serializedLayerContractPreserved':True,'contract':saved_stackup,'qualified':False})
 rep.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({k:v for k,v in result.items() if k not in ['trackContracts','geometryViolations','kelvinIsolationRequired']}));timer.cancel();return 0
if __name__=='__main__':raise SystemExit(main())
