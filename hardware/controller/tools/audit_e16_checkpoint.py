"""Read-only E16 critical07 checkpoint: preservation, gate stubs and reservations.

This is deliberately not a P/R/A/I acceptance test. Missing power returns,
Kelvin isolation, planes and the remaining signal routes remain open.
"""
import collections,hashlib,json,math
from pathlib import Path
import pcbnew as p

root=Path(__file__).resolve().parents[1]/'verification/e16_pcb_2026-09-21'
out=root/'critical07-audit.json';assert not out.exists()
sha=lambda path:hashlib.sha256(Path(path).read_bytes()).hexdigest()
boardpath=root/'critical07/stm32G474.kicad_pcb';before=sha(boardpath)
b=p.LoadBoard(str(boardpath));base=p.LoadBoard(str(root/'sync01/stm32G474.kicad_pcb'))
fs={f.GetReference():f for f in b.GetFootprints()};bs={f.GetReference():f for f in base.GetFootprints()}
xy=lambda q:[round(p.ToMM(q.GetPosition().x),6),round(p.ToMM(q.GetPosition().y),6)]
pad=lambda ref,pin:next(q for q in fs[ref].Pads() if q.GetNumber()==pin)
vec=lambda a:p.VECTOR2I(p.FromMM(a[0]),p.FromMM(a[1]))
layers=[p.F_Cu,p.In1_Cu,p.In2_Cu,p.B_Cu]
def electrical(f):return (f.GetValue(),f.GetFPIDAsString(),int(f.GetAttributes()),sorted((q.m_Uuid.AsString(),q.GetNumber(),q.GetNetname()) for q in f.Pads()))
def mechanical(f):return (xy(f),f.GetOrientationDegrees(),f.GetLayer(),sorted((q.m_Uuid.AsString(),xy(q),list(q.GetLayerSet().Seq())) for q in f.Pads()))
report={'board':str(boardpath),'sha256':before,'nativeVersion':p.Version(),'accepted':False,'footprints':len(fs),
 'segments':sum(not isinstance(t,p.PCB_VIA) for t in b.GetTracks()),'vias':sum(isinstance(t,p.PCB_VIA) for t in b.GetTracks()),'zones':len(b.Zones()),
 'electricalDifferencesFromSync01':[r for r in fs if r not in bs or electrical(fs[r])!=electrical(bs[r])],
 'fixedMechanicalDifferences':[r for r in ['H1','H2','H3','H4','J1','J2','J3','U4'] if mechanical(fs[r])!=mechanical(bs[r])],
 'gateStubs':[],'driverToGateStraightLineMinimum':[],'encoderPowerIntersections':[],'hseSwitchingIntersections':[]}
plan=json.loads((root/'critical-plan07.json').read_text(encoding='utf-8-sig'))
previous=json.loads((root/'critical-plan06.json').read_text(encoding='utf-8-sig'))
report['previous95SegmentsAnd12ViasKeptInPlan']=plan['segments'][:95]==previous['segments'] and plan['vias'][:12]==previous['vias']
for n,dp in enumerate(['8','10','17','15','18','20'],1):
 gp=pad('Q'+str(n),'1');rp=pad('R'+str(200+n),'2');net=gp.GetNetname();ts=[t for t in b.GetTracks() if t.GetNetname()==net]
 assert len(ts)==1 and not isinstance(ts[0],p.PCB_VIA)
 t=ts[0];start,end=xy(rp),xy(gp);d=math.dist(start,end);steps=math.ceil(d/.005)
 shapes=[q.GetEffectiveShape(p.B_Cu) for q in [rp,gp]];uncovered=0
 for i in range(steps):
  s=(i+.5)/steps;dot=p.SHAPE_CIRCLE(vec([start[k]+s*(end[k]-start[k]) for k in [0,1]]),1)
  if not any(sh.Collide(dot,0) for sh in shapes):uncovered+=d/steps
 report['gateStubs'].append({'resistor':'R'+str(200+n),'fet':'Q'+str(n),'net':net,'centerLengthMm':round(d,6),
  'padEdgeLengthMmSampled':round(uncovered,6),'samplingResolutionMm':.005,'limitMm':2,'withinTarget':uncovered+.01<=2,
  'bothPadsContact':all(t.GetEffectiveShape(p.B_Cu).Collide(sh,0) for sh in shapes)})
 # Conservative lower bound subtracts each endpoint pad's bounding radius.
 dr=pad('U2',dp);rad=lambda q:.5*math.hypot(p.ToMM(q.GetSize().x),p.ToMM(q.GetSize().y))
 lower=max(0,math.dist(xy(dr),xy(gp))-rad(dr)-rad(gp))
 report['driverToGateStraightLineMinimum'].append({'driverPin':dp,'fet':'Q'+str(n),'conservativeLowerBoundMm':round(lower,3),'targetMm':20,'alreadyExceedsTarget':lower>20,'actualRouteNotCompleted':True})
enc=p.SHAPE_RECT(vec([94,94]),p.FromMM(12),p.FromMM(12))
power={'VMOT_RAW','VMOT','PHASE_U','PHASE_V','PHASE_W','SPA','SPB','SPC','SW'}
hse=[]
for r in ['Y1','C11','C12','R1']:
 f=fs[r];f.BuildCourtyardCaches();hse.append((r,f.GetCourtyard(p.F_CrtYd)))
for pin in ['5','6']:hse.append(('U1.'+pin,pad('U1',pin).GetEffectiveShape(p.F_Cu)))
objects=[]
for r,f in fs.items():
 for q in f.Pads():
  if q.GetNetname() in power or (q.GetNetname()=='GND' and (r.startswith('C_BUS') or r in ['R207','R208','R209','J5','D_TVS1','C_IN1','C_IN2'])):
   objects.append((q,{'kind':'pad','ref':r,'pin':q.GetNumber(),'net':q.GetNetname(),'at':xy(q)}))
for t in b.GetTracks():
 if t.GetNetname() in power or (t.GetNetname()=='GND' and not isinstance(t,p.PCB_VIA) and t.GetWidth()>=p.FromMM(3)):
  objects.append((t,{'kind':'via' if isinstance(t,p.PCB_VIA) else 'track','net':t.GetNetname(),'uuid':t.m_Uuid.AsString(),'at':xy(t)}))
for obj,record in objects:
 shapes=[(b.GetLayerName(l),obj.GetEffectiveShape(l)) for l in layers if obj.IsOnLayer(l)]
 hits=[l for l,s in shapes if s.Collide(enc,0)]
 if hits:report['encoderPowerIntersections'].append(dict(record,layers=hits))
 if obj.GetNetname() in ['SW','PHASE_U','PHASE_V','PHASE_W']:
  for name,sh in hse:
   hits=[l for l,s in shapes if s.Collide(sh,0)]
   if hits:report['hseSwitchingIntersections'].append(dict(record,target=name,layers=hits))
report['powerObjectsChecked']=len(objects)
source_hashes=json.loads((root/'sync01-sync.json').read_text(encoding='utf-8-sig'))['sourceHashes']
report['protectedSourceFilesChecked']=len(source_hashes)
report['protectedSourceDifferences']=[path for path,h in source_hashes.items() if sha(path)!=h]
drc=json.loads((root/'critical07-drc.json').read_text(encoding='utf-8-sig'))
report['drc']={'violations':len(drc['violations']),'byType':dict(collections.Counter(x['type'] for x in drc['violations'])),
 'unconnected':len(drc['unconnected_items']),'parity':len(drc['schematic_parity'])}
report['sourceUnchanged']=before==sha(boardpath)
report['limits']=['Partial routing, no planes or Kelvin isolation','Not a current/thermal/noise/assembly/manufacturing qualification','Gate stub lengths are sampled native pad-edge estimates','Driver gate length values are lower bounds, not routed lengths','Reservation failures are kept visible for next placement/route correction']
out.write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding='utf-8')
print(json.dumps({k:v for k,v in report.items() if k not in ['gateStubs','limits','encoderPowerIntersections','hseSwitchingIntersections']},ensure_ascii=False))
print('encoderPowerIntersections',len(report['encoderPowerIntersections']),'hseSwitchingIntersections',len(report['hseSwitchingIntersections']))
