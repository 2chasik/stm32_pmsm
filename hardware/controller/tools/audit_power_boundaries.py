"""Read-only native projection audit including inherited power pads and new routes.

HSE projection applies to PHASE_U/V/W and /SW on every copper layer.
The encoder [94,106]^2 reserve additionally checks VMOT/RAW and SPA/B/C.
Optional Kelvin exceptions require the final gate plan, complete merged plan,
writer report and saved native copper to agree. They never exempt a power pad.
This is a geometry reservation check, not an EMI/current/thermal qualification.
"""
import argparse,ctypes,hashlib,json,os,threading
from collections import Counter,defaultdict
from pathlib import Path

def sha(path):return hashlib.sha256(Path(path).read_bytes()).hexdigest()
def require(condition,message):
 if not condition:raise ValueError(message)

def verified_kelvin_exemptions(p,b,board_path,board_sha,gate_path,writer_path,merged_path):
 """Bind purpose to native identities; requested UUIDs are never trusted.

 Every saved track/via is compared with the writer's full reload contract and
 with the complete merged plan before any branch can receive an exception.
 Ambiguous duplicate geometry is rejected rather than guessing an identity.
 This checks native branch continuity and endpoints, not electrical isolation
 from other same-net power copper (the separate Kelvin merge audit owns that).
 """
 paths=[gate_path,writer_path,merged_path]
 if not any(paths):return [],dict(enabled=False,verified=False,reason='No optional evidence supplied; every power route remains subject to the encoder check')
 require(all(paths),'Kelvin exceptions require --gate-plan, --writer-report and --merged-plan together')
 gate_path,writer_path,merged_path=[Path(x).resolve() for x in paths]
 hashes=[sha(x) for x in [gate_path,writer_path,merged_path]]
 gate,writer,merged=[json.loads(x.read_text(encoding='utf-8-sig')) for x in [gate_path,writer_path,merged_path]]
 require(Path(writer['output']).resolve()==board_path,'Writer output path does not identify audited PCB')
 require(writer['outputSha256']==board_sha,'Writer output SHA does not identify audited PCB')
 require(writer['planSha256']==hashes[2],'Writer plan SHA differs from actual merged plan')
 require(all(writer.get(k) is True for k in ['sourceUnchanged','projectUnchanged','footprintPadNetContractPreserved','trackNetReloadVerified']),'Writer preservation/reload checks did not pass')
 require(writer.get('geometryViolations')==[],'Writer contains geometry violations')
 writer_source=Path(writer['source']).resolve()
 require(sha(writer_source)==writer['sourceSha256'],'Writer source bytes no longer match source SHA')
 require('source' in gate and 'sourceSha256' in gate,'Gate plan source provenance missing')
 gate_source=Path(gate['source']).resolve()
 require(sha(gate_source)==gate['sourceSha256'],'Gate source bytes no longer match gate source SHA')
 layers={'F.Cu':p.F_Cu,'In1.Cu':p.In1_Cu,'In2.Cu':p.In2_Cu,'B.Cu':p.B_Cu}
 xy=lambda v:tuple(round(p.ToMM(x),6) for x in [v.x,v.y])
 point=lambda v:tuple(round(float(x),6) for x in v)
 def actual_contract(t):
  via=isinstance(t,p.PCB_VIA)
  require(via or not isinstance(t,p.PCB_ARC),'Arc copper cannot use the straight-segment writer contract')
  return (t.m_Uuid.AsString(),t.GetNetname(),t.GetLayer(),xy(t.GetStart()),xy(t.GetEnd()),round(p.ToMM(t.GetWidth(p.F_Cu) if via else t.GetWidth()),6),round(p.ToMM(t.GetDrillValue()),6) if via else None)
 def report_contract(c):
  require(len(c)==7,'Malformed writer track contract')
  return (c[0],c[1],c[2],point(c[3]),point(c[4]),round(float(c[5]),6),None if c[6] is None else round(float(c[6]),6))
 def plan_contract(s,kind):
  if kind=='via':return (s['net'],p.F_Cu,point(s['at']),point(s['at']),round(float(s['diameter']),6),round(float(s['drill']),6))
  return (s['net'],layers[s['layer']],point(s['start']),point(s['end']),round(float(s['width']),6),None)
 actual=[actual_contract(t) for t in b.GetTracks()]
 reported=[report_contract(c) for c in writer['trackContracts']]
 require(len({c[0] for c in actual})==len(actual),'Duplicate native copper UUID')
 require(len({c[0] for c in reported})==len(reported),'Duplicate writer copper UUID')
 require(Counter(actual)==Counter(reported),'Saved native copper differs from writer reload contracts')
 require(writer['tracksAfter']==len(actual),'Writer saved copper count differs from actual PCB')
 require(writer['zonesAfter']==len(b.Zones()),'Writer zone count differs from actual PCB')
 planned=[]
 for kind,key in [('track','segments'),('via','vias')]:
  for s in merged.get(key,[]):
   if kind=='track' and point(s['start'])==point(s['end']):continue
   planned.append(plan_contract(s,kind))
 require(Counter(planned)==Counter(c[1:] for c in actual),'Complete merged plan does not match every saved native copper object')
 by_geometry=defaultdict(list)
 for c in reported:by_geometry[c[1:]].append(c[0])
 native={t.m_Uuid.AsString():t for t in b.GetTracks()}
 pads={q.m_Uuid.AsString():(f,q) for f in b.GetFootprints() for q in f.Pads()}
 branches=gate.get('connections')
 require(isinstance(branches,list),'Final flattened gate plan must include explicit connections')
 require(len({q['id'] for q in branches})==len(branches),'Duplicate gate connection ID')
 branch_by_id={q['id']:q for q in branches};exemptions=[];matched_branches=[]
 flattened=[]
 for kind,key in [('track','segments'),('via','vias')]:
  require(isinstance(gate.get(key),list),'Final gate plan missing '+key)
  require(len({s.get('name') for s in gate[key]})==len(gate[key]) and all(s.get('name') for s in gate[key]),'Gate member names missing or duplicated')
  for s in gate[key]:
   if s.get('kind')!='Kelvin_positive':continue
   require(s.get('connection') in branch_by_id,'Kelvin member lacks explicit gate connection')
   branch=branch_by_id[s['connection']]
   require(branch['kind']=='Kelvin_positive' and branch['net']==s['net'] and s['net'] in ['SPA','SPB','SPC'],'Invalid Kelvin branch kind/net')
   require(float(branch['width'])==.2 and branch['status'] in ['proposed','routed'],'Kelvin branch must be a routed 0.2 mm sense branch')
   if kind=='track':require(float(s['width'])==.2 and s['layer'] in ['F.Cu','B.Cu'],'Kelvin track must be outer-layer 0.2 mm')
   else:
    require(float(s['diameter'])==.6 and float(s['drill'])==.3,'Kelvin via must be 0.6/0.3 mm')
    require(s.get('layers',['F.Cu','B.Cu'])==['F.Cu','B.Cu'],'Kelvin via must span F.Cu through B.Cu')
   require(sum(m==s for m in merged.get(key,[]))==1,'Gate member lacks unique exact merged-plan membership: '+s['name'])
   signature=plan_contract(s,kind);identities=by_geometry[signature]
   require(len(identities)==1,'Gate member has ambiguous or missing saved native identity: '+s['name'])
   uid=identities[0];obj=native[uid]
   require(isinstance(obj,p.PCB_VIA)==(kind=='via'),'Actual saved copper type differs from gate member')
   if kind=='via':require(obj.IsOnLayer(p.F_Cu) and obj.IsOnLayer(p.B_Cu),'Kelvin via is not through F/B')
   flattened.append((s,kind,uid))
 # Bind each eligible branch to its native driver/shunt pins and require all
 # its copper to form one physical component touching both endpoint pads.
 expected_pins={'SPA':('11','R207'),'SPB':('14','R208'),'SPC':('21','R209')}
 def contact(a,c):return any(a.IsOnLayer(L) and c.IsOnLayer(L) and a.GetEffectiveShape(L).Collide(c.GetEffectiveShape(L),0) for L in layers.values())
 for connection in sorted({s['connection'] for s,_,_ in flattened}):
  branch=branch_by_id[connection];pin,shunt=expected_pins[branch['net']]
  ends=[]
  for label,ref,pin_expected in [('from','U2',pin),('to',shunt,'1')]:
   endpoint=branch[label]
   require(endpoint['ref']==ref and endpoint['pin']==pin_expected,'Kelvin branch endpoint is not expected driver/shunt pin')
   require(endpoint['uuid'] in pads,'Kelvin endpoint UUID missing from saved PCB')
   f,q=pads[endpoint['uuid']]
   require(f.GetReference()==ref and q.GetNumber()==pin_expected and q.GetNetname()==branch['net'],'Kelvin endpoint UUID/net/ref/pin differs from actual saved pad')
   at=p.VECTOR2I(p.FromMM(endpoint['at'][0]),p.FromMM(endpoint['at'][1]))
   require(any(q.IsOnLayer(L) and q.GetEffectiveShape(L).Collide(at,0) for L in layers.values()),'Kelvin endpoint tap is outside actual saved pad')
   ends.append(q)
  members=[(s,k,u) for s,k,u in flattened if s['connection']==connection]
  all_branch=[s for key in ['segments','vias'] for s in gate[key] if s.get('connection')==connection]
  require(len(all_branch)==len(members),'Mixed-purpose or nonqualifying copper in Kelvin branch')
  objects=[native[u] for _,_,u in members]
  reached={i for i,t in enumerate(objects) if contact(t,ends[0])};pending=list(reached)
  while pending:
   i=pending.pop()
   for j,t in enumerate(objects):
    if j not in reached and contact(objects[i],t):reached.add(j);pending.append(j)
  require(len(reached)==len(objects) and any(contact(t,ends[1]) for t in objects),'Kelvin branch lacks native continuity between specified endpoints')
  matched_branches.append(dict(connection=connection,net=branch['net'],sourceEndpoint=branch['from'],targetEndpoint=branch['to'],nativeEndpointContactVerified=True,allBranchObjectsConnected=True,memberCount=len(members)))
  for s,kind,uid in members:
   exemptions.append(dict(uuid=uid,net=s['net'],kind=kind,reason='verified_kelvin_positive',connection=connection,gatePlanMemberName=s['name']))
 require(len({e['uuid'] for e in exemptions})==len(exemptions),'One native object assigned to multiple Kelvin members')
 require([sha(x) for x in [gate_path,writer_path,merged_path]]==hashes,'Optional evidence changed during audit')
 require(sha(writer_source)==writer['sourceSha256'] and sha(gate_source)==gate['sourceSha256'],'Source bytes changed during Kelvin identity audit')
 provenance=dict(enabled=True,verified=True,gatePlan=str(gate_path),writerReport=str(writer_path),mergedPlan=str(merged_path),gatePlanSha256=hashes[0],writerReportSha256=hashes[1],mergedPlanSha256=hashes[2],writerSource=str(writer_source),writerSourceSha256=writer['sourceSha256'],gateSource=str(gate_source),gateSourceSha256=gate['sourceSha256'],nativeSavedCopperMatchesAllWriterContracts=True,mergedPlanMatchesAllNativeCopper=True,uniqueExactMergedMembership=True,matchedBranches=matched_branches,matchedObjects=len(exemptions),sameNetIntermediateMergeReviewed=False)
 return exemptions,provenance

def audit(board_path,expected,gate_path=None,writer_path=None,merged_path=None):
 import pcbnew as p
 before=hashlib.sha256(board_path.read_bytes()).hexdigest()
 assert before==expected,'Input SHA256 mismatch'
 b=p.LoadBoard(str(board_path));XY=lambda a:[round(p.ToMM(a.x),6),round(p.ToMM(a.y),6)]
 exemptions,provenance=verified_kelvin_exemptions(p,b,board_path,before,gate_path,writer_path,merged_path)
 exempt_by_uuid={v['uuid']:v for v in exemptions};exempt_overlaps=[]
 V=lambda a:p.VECTOR2I(p.FromMM(a[0]),p.FromMM(a[1]));layers=[p.F_Cu,p.In1_Cu,p.In2_Cu,p.B_Cu]
 switching={'PHASE_U','PHASE_V','PHASE_W','/SW'}
 power=switching|{'VMOT','VMOT_RAW','SPA','SPB','SPC'}
 hse=[];fps={f.GetReference():f for f in b.GetFootprints()}
 for ref in ['Y1','C11','C12','R1']:
  f=fps[ref];f.BuildCourtyardCaches();sh=f.GetCourtyard(p.F_CrtYd)
  assert sh.OutlineCount(),ref+' courtyard missing'
  hse.append((ref+'.courtyard',sh))
 for q in fps['U1'].Pads():
  if q.GetNumber() in ['5','6']:hse.append(('U1.'+q.GetNumber(),q.GetEffectiveShape(p.F_Cu)))
 for z in b.GetTracks():
  if z.GetNetname() in ['/OSC_IN','/OSC_OUT','Net-(U1-PF1)'] and z.IsOnLayer(p.F_Cu) and not isinstance(z,p.PCB_VIA):hse.append((z.GetNetname()+'.'+z.m_Uuid.AsString(),z.GetEffectiveShape(p.F_Cu)))
 enc=p.SHAPE_RECT(V([94,94]),p.FromMM(12),p.FromMM(12));hse_hits=[];enc_hits=[];checked=[]
 def check(record,z):
  checked.append(record);shapes=[(L,z.GetEffectiveShape(L)) for L in layers if z.IsOnLayer(L)]
  ls=[b.GetLayerName(L) for L,sh in shapes if sh.BBox().Intersects(enc.BBox()) and sh.Collide(enc,0)]
  if ls:
   hit=dict(source=record,layers=ls,target='encoder[94,106]^2')
   if record['uuid'] in exempt_by_uuid:
    require(record['kind']!='pad' and record['net'] in ['SPA','SPB','SPC'],'Ineligible native encoder exception')
    exempt_overlaps.append(hit)
   else:enc_hits.append(hit)
  if z.GetNetname() in switching:
   for target,sh in hse:
    ls=[b.GetLayerName(L) for L,s in shapes if s.BBox().Intersects(sh.BBox()) and s.Collide(sh,0)]
    if ls:hse_hits.append(dict(source=record,layers=ls,target=target))
 for f in b.GetFootprints():
  for q in f.Pads():
   if q.GetNetname() in power:check(dict(kind='pad',ref=f.GetReference(),pin=q.GetNumber(),net=q.GetNetname(),at=XY(q.GetPosition()),uuid=q.m_Uuid.AsString()),q)
 for z in b.GetTracks():
  if z.GetNetname() in power:
   via=isinstance(z,p.PCB_VIA);rec=dict(kind='via' if via else 'track',net=z.GetNetname(),uuid=z.m_Uuid.AsString())
   if via:rec.update(at=XY(z.GetPosition()),diameter=p.ToMM(z.GetWidth(p.F_Cu)))
   else:rec.update(start=XY(z.GetStart()),end=XY(z.GetEnd()),width=p.ToMM(z.GetWidth()),layer=b.GetLayerName(z.GetLayer()))
   check(rec,z)
 unsupported=[z.m_Uuid.AsString() for z in b.Zones() if z.GetNetname() in power]
 require(set(exempt_by_uuid)<=set(z['uuid'] for z in checked),'Exempt copper missing from complete power-object inventory')
 after=hashlib.sha256(board_path.read_bytes()).hexdigest()
 return dict(schema='power-pad-route-reservation-v2',board=str(board_path),boardSha256Before=before,boardSha256After=after,sourceUnchanged=before==after,passGeometry=not hse_hits and not enc_hits and not unsupported and before==after,qualified=False,nativeVersion=p.Version(),scope=dict(encoderSquareMM=[[94,94],[106,106]],encoderWatchedNets=sorted(power),hseWatchedNets=sorted(switching),hseCourtyards=4,hseTraces=len(hse)-6,hseClockPads=2,copperLayers=[b.GetLayerName(L) for L in layers],clearanceMM=0,allInheritedPadsIncluded=True,encoderExceptionPolicy='Only explicitly verified 0.2mm outer-layer Kelvin_positive SPA/SPB/SPC tracks and same-branch 0.6/0.3mm F/B through vias; no pad or PHASE/SH exception',excludes=['zones unsupported','other signals/analog functional keepouts','GND plane/Kelvin merge review','noise/current/thermal/manufacturing qualification']),checkedObjects=checked,encoderExemptions=exemptions,encoderExemptOverlaps=exempt_overlaps,exemptionProvenance=provenance,gatePlanSha256=provenance.get('gatePlanSha256'),writerReportSha256=provenance.get('writerReportSha256'),mergedPlanSha256=provenance.get('mergedPlanSha256'),encoderOverlaps=enc_hits,hseOverlaps=hse_hits,unsupportedZones=unsupported,counts=dict(checkedPads=sum(z['kind']=='pad' for z in checked),checkedRoutes=sum(z['kind']!='pad' for z in checked),encoderPadOverlaps=sum(z['source']['kind']=='pad' for z in enc_hits),encoderRouteOverlaps=sum(z['source']['kind']!='pad' for z in enc_hits),encoderExemptObjects=len(exemptions),encoderExemptOverlappingObjects=len(exempt_overlaps),hsePadOverlaps=sum(z['source']['kind']=='pad' for z in hse_hits),hseRouteOverlaps=sum(z['source']['kind']!='pad' for z in hse_hits)))

if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('--board',required=True);a.add_argument('--expected-sha256',required=True);a.add_argument('--report',required=True)
 for name in ['gate-plan','writer-report','merged-plan']:a.add_argument('--'+name)
 args=a.parse_args()
 output=Path(args.report).resolve();assert not output.exists(),'Fresh output required'
 ctypes.windll.kernel32.SetErrorMode(0x8003);timer=threading.Timer(55,lambda:os._exit(124));timer.daemon=True;timer.start()
 try:report=audit(Path(args.board).resolve(),args.expected_sha256.lower(),args.gate_plan,args.writer_report,args.merged_plan)
 finally:timer.cancel()
 output.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8');print(json.dumps({k:v for k,v in report.items() if k not in ['checkedObjects','scope','encoderOverlaps','hseOverlaps','encoderExemptions','encoderExemptOverlaps','exemptionProvenance']},indent=2));raise SystemExit(0 if report['passGeometry'] else 1)
