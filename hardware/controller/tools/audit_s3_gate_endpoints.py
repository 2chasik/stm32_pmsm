"""Read-only actual PAD/track endpoint and per-branch copper continuity audit.
Run with the KiCad10 Python interpreter. Relative paths resolve from the repository root,
independent of the current working directory. Reads CAD only and refuses existing output.
"""
import ctypes,threading,os,json,hashlib,math,sys,argparse
from pathlib import Path
if os.name=='nt':ctypes.windll.kernel32.SetErrorMode(0x8003)
repoRoot=Path(__file__).resolve().parents[3]
def repoPath(value):
 path=Path(value)
 return path if path.is_absolute() else repoRoot/path
timer=threading.Timer(50,lambda:os._exit(124));timer.daemon=True;timer.start()
import pcbnew as p
parser=argparse.ArgumentParser(description=__doc__)
for name in ['branch-plan','candidate','candidate-sha','routing-plan','writer-report','output']:parser.add_argument('--'+name,required=True)
parser.add_argument('--exclude',default='')
args=parser.parse_args();planPath=repoPath(args.branch_plan);plan=json.loads(planPath.read_text(encoding='utf-8'));finalPath=repoPath(args.candidate);expectedFinal=args.candidate_sha;outputPath=repoPath(args.output)
assert not outputPath.exists(),'Output exists: preserve it and choose a fresh JSON path'
excluded={r['id'] for r in plan['connections'] if r['status']=='deferred_by_final_plan'}|{x for x in args.exclude.split(',') if x}
for r in plan['connections']:
 if r['id'] in excluded:r['status']='deferred_by_final_plan'
basePath=repoPath(plan['source'])
sha=lambda f:hashlib.sha256(Path(f).read_bytes()).hexdigest();assert sha(finalPath)==expectedFinal;assert sha(basePath)==plan['sourceSha256']
base=p.LoadBoard(str(basePath));board=p.LoadBoard(str(finalPath));layers=[p.F_Cu,p.In1_Cu,p.In2_Cu,p.B_Cu];vec=lambda xy:p.VECTOR2I(p.FromMM(xy[0]),p.FromMM(xy[1]));xy=lambda v:[round(p.ToMM(v.x),6),round(p.ToMM(v.y),6)];errors=[]
padmaps=[]
for b in [base,board]:padmaps.append({q.m_Uuid.AsString():(f,q) for f in b.GetFootprints() for q in f.Pads()})
tracks=[t for t in board.GetTracks() if not isinstance(t,p.PCB_VIA)];vias=[t for t in board.GetTracks() if isinstance(t,p.PCB_VIA)]
def close(a,c,tol=1.01e-6):return len(a)==len(c) and all(abs(x-y)<=tol for x,y in zip(a,c))
def trackMatch(s):
 return [t for t in tracks if t.GetNetname()==s['net'] and board.GetLayerName(t.GetLayer())==s['layer'] and abs(p.ToMM(t.GetWidth())-s['width'])<=1.01e-6 and ((close(xy(t.GetStart()),s['start']) and close(xy(t.GetEnd()),s['end'])) or (close(xy(t.GetStart()),s['end']) and close(xy(t.GetEnd()),s['start'])))]
def viaMatch(s):return [t for t in vias if t.GetNetname()==s['net'] and close(xy(t.GetPosition()),s['at']) and abs(p.ToMM(t.GetWidth(p.F_Cu))-s['diameter'])<=1.01e-6 and abs(p.ToMM(t.GetDrillValue())-s['drill'])<=1.01e-6 and t.IsOnLayer(p.F_Cu) and t.IsOnLayer(p.B_Cu)]
def contact(a,c):return any(a.IsOnLayer(l) and c.IsOnLayer(l) and a.GetEffectiveShape(l).Collide(c.GetEffectiveShape(l),0) for l in layers)
results=[];actualKelvinVias=[]
for r in plan['connections']:
 item={'id':r['id'],'status':r['status'],'net':r['net'],'endpoints':{}}
 for label in ['from','to']:
  e=r[label];proof=[]
  for name,pm in zip([basePath.name,finalPath.parent.name],padmaps):
   pair=pm.get(e['uuid']);f,q=pair if pair else (None,None);valid=bool(q and f.GetReference()==e['ref'] and q.GetNumber()==e['pin'] and q.GetNetname()==r['net']);touch=bool(valid and any(q.IsOnLayer(l) and q.GetEffectiveShape(l).Collide(vec(e['at']),0) for l in layers));bb=q.GetBoundingBox() if q else None
   proof.append({'board':name,'identityNetMatch':valid,'tapPointInsideNativeCopper':touch,'tapAt':e['at'],'padCenter':xy(q.GetPosition()) if q else None,'padSize':[p.ToMM(q.GetSize().x),p.ToMM(q.GetSize().y)] if q else None,'padAngle':q.GetOrientationDegrees() if q else None,'padBoundingBox':[xy(bb.GetOrigin()),xy(bb.GetEnd())] if bb else None,'padUuid':e['uuid']})
   if not valid or not touch:errors.append(r['id']+':'+label+':'+name+':endpoint')
  item['endpoints'][label]=proof
 if r['status']!='proposed':item['copperConnectionClaimed']=False;item['routeProof']='Intentionally unrouted; endpoint validity is not a connection claim.';results.append(item);continue
 ss=[s for s in plan['segments'] if s['connection']==r['id']];vv=[v for v in plan['vias'] if v['connection']==r['id']];matchS=[trackMatch(s) for s in ss];matchV=[viaMatch(v) for v in vv];allFound=all(matchS) and all(matchV)
 if not allFound:errors.append(r['id']+':missing_saved_copper')
 actual=[x[0] for x in matchS if x]+[x[0] for x in matchV if x];fromPad=padmaps[1][r['from']['uuid']][1];toPad=padmaps[1][r['to']['uuid']][1]
 firstContact=bool(matchS and matchS[0] and contact(matchS[0][0],fromPad));lastContact=bool(matchS and matchS[-1] and contact(matchS[-1][0],toPad))
 expectedEnds=bool(ss and close(ss[0]['start'],r['from']['at']) and close(ss[-1]['end'],r['to']['at']))
 starts={i for i,t in enumerate(actual) if contact(t,fromPad)};ends={i for i,t in enumerate(actual) if contact(t,toPad)};seen=set(starts);pending=list(starts)
 while pending:
  i=pending.pop()
  for j,u in enumerate(actual):
   if j not in seen and contact(actual[i],u):seen.add(j);pending.append(j)
 continuous=bool(seen&ends);allCopperInBranch=len(seen)==len(actual)
 if not(firstContact and lastContact and expectedEnds and continuous and allCopperInBranch):errors.append(r['id']+':not_physically_continuous')
 item.update({'copperConnectionClaimed':True,'expectedSegmentCount':len(ss),'matchedSavedSegments':sum(bool(x) for x in matchS),'expectedViaCount':len(vv),'matchedSavedVias':sum(bool(x) for x in matchV),'firstTrackContactsAssignedFromPadAtZeroClearance':firstContact,'lastTrackContactsAssignedToPadAtZeroClearance':lastContact,'planFirstLastCoordinatesMatchTap':expectedEnds,'nativeCopperPathFromAssignedPadToAssignedPad':continuous,'everyBranchCopperItemConnectedToFromPad':allCopperInBranch,'matchingTracks':[{ 'name':s['name'],'actualUuid':m[0].m_Uuid.AsString() if m else None} for s,m in zip(ss,matchS)],'matchingVias':[{'name':s['name'],'at':s['at'],'requestedUuid':s['uuid'],'actualUuid':m[0].m_Uuid.AsString() if m else None,'kelvinIsolationRequired':s.get('kelvinIsolation',False)} for s,m in zip(vv,matchV)]})
 actualKelvinVias += [v for v in item['matchingVias'] if v['kelvinIsolationRequired']]
 results.append(item)
finalBinding={}
if True:
 finalPlanPath=repoPath(args.routing_plan);writerPath=repoPath(args.writer_report);fp=json.loads(finalPlanPath.read_text(encoding='utf-8'));wr=json.loads(writerPath.read_text(encoding='utf-8'));memberChecks=[]
 for key,fields in [('segments',['net','layer','width','start','end']),('vias',['net','at','diameter','drill'])]:
  members={s['name']:s for s in fp[key]}
  for s in plan[key]:
   if s['connection'] in excluded:
    ok=s['name'] not in members
   else:ok=s['name'] in members and all(members[s['name']].get(k)==s.get(k) for k in fields)
   memberChecks.append(ok)
   if not ok:errors.append('final_plan_membership:'+s['name'])
 writerVias={x['name']:x for x in wr['kelvinIsolationRequired'] if x['kind']=='via'}
 for v in actualKelvinVias:
  ok=v['name'] in writerVias and v['actualUuid']==writerVias[v['name']]['uuid']
  if not ok:errors.append('writer_actual_via_uuid:'+v['name'])
 # The root's final unrouted source may be serialized into a separately pinned
 # canonical copy. Bind that actual source to the writer/final plan; the branch
 # definition base is independently pinned and its endpoints checked above.
 writerSourcePath=repoPath(wr['source']);writerSourceVerified=sha(writerSourcePath)==wr['sourceSha256']
 hashesMatch=wr['outputSha256']==expectedFinal and wr['planSha256']==sha(finalPlanPath) and writerSourceVerified and fp['sourceSha256']==wr['sourceSha256']
 if not hashesMatch:errors.append('final_writer_plan_source_hash_binding')
 finalBinding={'routingPlan':str(finalPlanPath),'routingPlanSha256':sha(finalPlanPath),'writerReport':str(writerPath),'writerReportSha256':sha(writerPath),'writerSource':str(writerSourcePath),'writerSourceSha256':wr['sourceSha256'],'writerSourceBytesVerified':writerSourceVerified,'branchDefinitionSourceSha256':plan['sourceSha256'],'sourceOutputAndPlanHashesMatch':hashesMatch,'gatePlanMembershipChecks':len(memberChecks),'gatePlanMembershipChecksPassed':sum(memberChecks),'rejectedRoutes':fp['rejectedRoutes']}
if sha(basePath)!=plan['sourceSha256']:errors.append('source_changed_during_audit')
if sha(finalPath)!=expectedFinal:errors.append('candidate_changed_during_audit')
report={'schemaVersion':1,'auditTool':str(Path(__file__).resolve()),'auditToolSha256':sha(Path(__file__)),'qualified':False,'pass':not errors,'source':str(basePath),'sourceSha256':sha(basePath),'candidate':str(finalPath),'candidateSha256':sha(finalPath),'plan':str(planPath),'planSha256':sha(planPath),'finalBinding':finalBinding,'nativeVersion':p.GetBuildVersion(),'explicitlyDeferredByFinalPlan':sorted(excluded),'endpointRequestsChecked':len(results),'nativeTapPointTests':len(results)*2*2,'claimedConnectedBranches':sum(r['copperConnectionClaimed'] for r in results),'provenPhysicallyContinuousBranches':sum(bool(r.get('nativeCopperPathFromAssignedPadToAssignedPad')) for r in results),'intentionallyUnroutedBranches':[r['id'] for r in results if not r['copperConnectionClaimed']],'actualKelvinIsolationVias':actualKelvinVias,'errors':errors,'results':results,'sourceUnchanged':sha(basePath)==plan['sourceSha256'],'candidateUnchanged':sha(finalPath)==expectedFinal,'limitations':['Native shape Collide(point,0) proves the specified tap is on actual copper, and track/pad Collide(0) plus a same-branch copper graph proves the claimed paths exist on the saved candidate.','This proof does not qualify gate-loop inductance, Kelvin coupling/separation from future planes, current capability, thermal performance or fabrication.','The unrouted and deferred requests have valid terminal locations but no connected-route claim.','Via requested UUIDs were not assigned by the writer; this report records actual reloaded board UUIDs.']}
outputPath.write_text(json.dumps(report,indent=2),encoding='utf-8');print(json.dumps({k:v for k,v in report.items() if k not in ['results','limitations']}));timer.cancel()
if errors:sys.exit(1)
