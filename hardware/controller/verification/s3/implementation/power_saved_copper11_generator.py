"""Read-only exact native power-subset binding and W-output continuity audit."""
import ctypes,threading,os,json,hashlib
from pathlib import Path
from collections import defaultdict,Counter

ctypes.windll.kernel32.SetErrorMode(0x8003)
timer=threading.Timer(50,lambda:os._exit(124));timer.daemon=True;timer.start()
import pcbnew as p
base=Path('hardware/controller/verification/s3/implementation').resolve()
board_path=Path('hardware/controller/verification/s3/candidate11/stm32G474.kicad_pcb').resolve()
expected='a3b589b0ff623116508aad31e232457516567ab7bae7cbf3e3510c2c7ff685f5'
output=base/'power_saved_copper11.json'
assert not output.exists(),'Fresh report required'
sha=lambda path:hashlib.sha256(Path(path).read_bytes()).hexdigest()
assert sha(board_path)==expected
paths={k:base/f for k,f in [('powerPlan','power_routes11.json'),('integration','w_output_integration11.json'),('mergedPlan','routing_plan11.json'),('writerReport','write_report11.json')]}
hashes={k:sha(path) for k,path in paths.items()}
data={k:json.loads(path.read_text(encoding='utf-8-sig')) for k,path in paths.items()}
power,delta,merged,writer=[data[k] for k in ['powerPlan','integration','mergedPlan','writerReport']]
assert sha(power['source'])==power['sourceSha256']
assert writer['outputSha256']==expected and Path(writer['output']).resolve()==board_path
assert writer['planSha256']==hashes['mergedPlan']
assert writer['sourceUnchanged'] and writer['trackNetReloadVerified']
board=p.LoadBoard(str(board_path))
xy=lambda a:tuple(round(p.ToMM(x),6) for x in [a.x,a.y])
pt=lambda a:tuple(round(float(x),6) for x in a)
layers={'F.Cu':p.F_Cu,'In1.Cu':p.In1_Cu,'In2.Cu':p.In2_Cu,'B.Cu':p.B_Cu}
def native_contract(z):
 via=isinstance(z,p.PCB_VIA)
 assert via or not isinstance(z,p.PCB_ARC)
 return (z.m_Uuid.AsString(),z.GetNetname(),z.GetLayer(),xy(z.GetStart()),xy(z.GetEnd()),round(p.ToMM(z.GetWidth(p.F_Cu) if via else z.GetWidth()),6),round(p.ToMM(z.GetDrillValue()),6) if via else None)
def plan_signature(s,kind):
 if kind=='via':return (s['net'],p.F_Cu,pt(s['at']),pt(s['at']),round(float(s['diameter']),6),round(float(s['drill']),6))
 return (s['net'],layers[s['layer']],pt(s['start']),pt(s['end']),round(float(s['width']),6),None)
actual=[native_contract(z) for z in board.GetTracks()]
written=[(c[0],c[1],c[2],pt(c[3]),pt(c[4]),c[5],c[6]) for c in writer['trackContracts']]
assert Counter(actual)==Counter(written),'Actual board differs from entire writer contract'
by_geometry=defaultdict(list)
for c in actual:by_geometry[c[1:]].append(c[0])
native={z.m_Uuid.AsString():z for z in board.GetTracks()}
assert len(native)==len(actual)
assert len(power['segments'])==125 and len(power['vias'])==36
matched=[]
for kind,key in [('track','segments'),('via','vias')]:
 for s in power[key]:
  assert sum(m==s for m in merged[key])==1,'Power member absent or duplicated in final merged plan: '+s['name']
  ids=by_geometry[plan_signature(s,kind)]
  assert len(ids)==1,'Power member lacks one exact saved native UUID: '+s['name']
  z=native[ids[0]]
  assert isinstance(z,p.PCB_VIA)==(kind=='via')
  matched.append(dict(name=s['name'],kind=kind,uuid=ids[0],net=s['net'],layer=board.GetLayerName(z.GetLayer()),start=list(xy(z.GetStart())),end=list(xy(z.GetEnd())),widthMM=round(p.ToMM(z.GetWidth(p.F_Cu) if kind=='via' else z.GetWidth()),6),drillMM=round(p.ToMM(z.GetDrillValue()),6) if kind=='via' else None))
assert len({q['uuid'] for q in matched})==161
w_names={q['name'] for q in delta['newSegments']+delta['newVias']}
assert len(delta['newSegments'])==30 and len(delta['newVias'])==12 and len(w_names)==42
w_members=[q for q in matched if q['name'] in w_names]
assert len(w_members)==42 and all(q['net']=='PHASE_W' for q in w_members)
fps={f.GetReference():f for f in board.GetFootprints()}
sources=[q for q in fps['Q6'].Pads() if q.GetNumber()=='2' and q.GetNetname()=='PHASE_W' and p.ToMM(q.GetSize().x)>3]
destinations=[q for q in fps['J2'].Pads() if q.GetNumber()=='3' and q.GetNetname()=='PHASE_W']
assert len(sources)==1 and len(destinations)==1
source,destination=sources[0],destinations[0]
# Deliberately include only these 42 output objects and the two endpoint pads;
# no local halfbridge, other gate/phase copper or other pad can bridge a gap.
objects=[source,destination]+[native[q['uuid']] for q in w_members]
def contact(a,b):
 return any(a.IsOnLayer(L) and b.IsOnLayer(L) and a.GetEffectiveShape(L).Collide(b.GetEffectiveShape(L),0) for L in layers.values())
adj=[set() for _ in objects]
for i,z in enumerate(objects):
 for j in range(i):
  if contact(z,objects[j]):adj[i].add(j);adj[j].add(i)
reached={0};pending=[0]
while pending:
 i=pending.pop()
 for j in adj[i]-reached:reached.add(j);pending.append(j)
connected=1 in reached;all_connected=all(i in reached for i in range(2,len(objects)))
assert connected and all_connected,'Dedicated W output path is incomplete'
record_endpoint=lambda ref,q:dict(ref=ref,pin=q.GetNumber(),uuid=q.m_Uuid.AsString(),net=q.GetNetname(),at=list(xy(q.GetPosition())),size=list(xy(q.GetSize())))
report=dict(schema='native-saved-power-subset-v1',board=str(board_path),boardSha256Before=expected,boardSha256After=sha(board_path),sourceUnchanged=sha(board_path)==expected,nativeVersion=p.Version(),qualified=False,
 inputs={k:dict(path=str(path),sha256=hashes[k]) for k,path in paths.items()},
 source=dict(path=power['source'],sha256=power['sourceSha256']),
 entireWriterContractMatchesSavedCopper=True,exactPowerPlanMergedMembership=True,allPowerMembersMatchUniqueSavedNativeUuid=True,
 counts=dict(boardSegments=sum(not isinstance(z,p.PCB_VIA) for z in board.GetTracks()),boardVias=sum(isinstance(z,p.PCB_VIA) for z in board.GetTracks()),boardZones=len(board.Zones()),powerSegments=125,powerVias=36,powerMatchedNativeObjects=len(matched)),
 matchedPowerObjects=matched,
 wOutput=dict(segments=30,vias=12,source=record_endpoint('Q6',source),destination=record_endpoint('J2',destination),onlyOutputObjectsAndTwoEndpointPadsUsed=True,allOutputObjectsConnected=all_connected,Q6DrainToJ2Pad3Connected=connected,matchedUuids=[q['uuid'] for q in w_members],checkedNodeCount=len(objects),reachedNodeCount=len(reached),contactClearanceMM=0),
 passIdentityAndWContinuity=True,
 limits=['This is actual saved copper presence and physical continuity, not current sharing, resistance, loop inductance, thermal/noise or manufacturing qualification.','Other U/V/local power endpoint paths are not independently traversed here.','No GND plane fill or same-net Kelvin merge/return assessment is performed by this audit.'])
assert all(sha(path)==hashes[k] for k,path in paths.items())
assert report['sourceUnchanged']
output.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
print(json.dumps(dict(report=str(output),reportSha256=sha(output),counts=report['counts'],passIdentityAndWContinuity=True,wOutput={k:v for k,v in report['wOutput'].items() if k not in ['matchedUuids']},qualified=False),indent=2))
timer.cancel()
