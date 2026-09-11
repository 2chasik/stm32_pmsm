"""Read-only saved-copper input connectivity and gate-ground separation audit."""
import os, ctypes, threading, json, hashlib, math, argparse
from pathlib import Path
if os.name == 'nt': ctypes.windll.kernel32.SetErrorMode(0x8003)
timer=threading.Timer(50,lambda:os._exit(124));timer.daemon=True;timer.start()
import pcbnew as p
root=Path(__file__).resolve().parents[3]
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--source',default='hardware/controller/verification/s3/candidate10a/stm32G474.kicad_pcb')
parser.add_argument('--candidate',default='_review/s3/next11_input/native03/stm32G474.kicad_pcb')
parser.add_argument('--input-plan',default='_review/s3/next11_input/input_plan03.json')
parser.add_argument('--gate-plan',default='hardware/controller/verification/s3/implementation/gate_routes10a.json')
parser.add_argument('--drc',default='_review/s3/next11_input/drc03.json')
parser.add_argument('--output',required=True,help='Fresh JSON path; refuses overwriting prior evidence')
args=parser.parse_args()
resolve=lambda s:Path(s) if Path(s).is_absolute() else root/s
src=resolve(args.source);dst=resolve(args.candidate);planpath=resolve(args.input_plan);gatepath=resolve(args.gate_plan);drcpath=resolve(args.drc)
out=resolve(args.output);assert not out.exists(),'Output exists: preserve it and choose a fresh path'
sha=lambda path:hashlib.sha256(path.read_bytes()).hexdigest()
pins={str(f):sha(f) for f in [src,dst,planpath,gatepath,drcpath]}
plan=json.loads(planpath.read_text(encoding='utf-8'));gate=json.loads(gatepath.read_text(encoding='utf-8'))
assert sha(src)==plan['sourceSha256']
baseline=p.LoadBoard(str(src));board=p.LoadBoard(str(dst));layers=[p.F_Cu,p.In1_Cu,p.In2_Cu,p.B_Cu]
xy=lambda v:[round(p.ToMM(v.x),6),round(p.ToMM(v.y),6)]
def padmap(b):return {(f.GetReference(),q.GetNumber()):q for f in b.GetFootprints() for q in f.Pads()}
pm=padmap(board);bm=padmap(baseline)
allpads=[(f.GetReference(),q.GetNumber(),q) for f in board.GetFootprints() for q in f.Pads()]
tracks=[t for t in board.GetTracks() if not isinstance(t,p.PCB_VIA)]
vias=[t for t in board.GetTracks() if isinstance(t,p.PCB_VIA)]
def close(a,b):return len(a)==len(b) and all(abs(x-y)<0.0000011 for x,y in zip(a,b))
def trackmatch(s):return [t for t in tracks if t.GetNetname()==s['net'] and board.GetLayerName(t.GetLayer())==s['layer'] and abs(p.ToMM(t.GetWidth())-s['width'])<0.0000011 and ((close(xy(t.GetStart()),s['start']) and close(xy(t.GetEnd()),s['end'])) or (close(xy(t.GetEnd()),s['start']) and close(xy(t.GetStart()),s['end'])))]
def viamatch(s):return [t for t in vias if t.GetNetname()==s['net'] and close(xy(t.GetPosition()),s['at']) and abs(p.ToMM(t.GetWidth(p.F_Cu))-s['diameter'])<0.0000011 and abs(p.ToMM(t.GetDrillValue())-s['drill'])<0.0000011 and t.IsOnLayer(p.F_Cu) and t.IsOnLayer(p.B_Cu)]
def touch(a,b):return any(a.IsOnLayer(l) and b.IsOnLayer(l) and a.GetEffectiveShape(l).Collide(b.GetEffectiveShape(l),0) for l in layers)
matched={};missing=[]
for kind,fun in [('segments',trackmatch),('vias',viamatch)]:
 for s in plan[kind]:
  m=fun(s)
  if len(m)!=1:missing.append({'name':s['name'],'matches':len(m)})
  else:matched[s['name']]=m[0]
gateMatches={};missingGate=[];coincidentGate=[]
for kind,fun in [('segments',trackmatch),('vias',viamatch)]:
 for s in gate[kind]:
  if s['net']!='GND':continue
  m=fun(s)
  if m:
   gateMatches[s['name']]={'objects':m,'connection':s['connection'],'kind':s.get('kind'),'kelvinIsolation':s.get('kelvinIsolation',False)}
   if len(m)>1:coincidentGate.append({'name':s['name'],'matches':len(m),'actualUuids':[t.m_Uuid.AsString() for t in m]})
  else:missingGate.append({'name':s['name'],'matches':0})
crosses=[]
for name,t in matched.items():
 if t.GetNetname()!='GND':continue
 for gn,g in gateMatches.items():
  if any(touch(t,q) for q in g['objects']):crosses.append({'new':name,'existingGate':gn,'connection':g['connection']})
directPads={}
for name,t in matched.items():
 directPads[name]=[r+'.'+pin for r,pin,q in allpads if q.GetNetname()==t.GetNetname() and touch(t,q)]
components={}
for net in ['VMOT_RAW','VMOT','GND']:
 objects=[(r+'.'+pin,q) for r,pin,q in allpads if q.GetNetname()==net]+[(t.m_Uuid.AsString(),t) for t in tracks+vias if t.GetNetname()==net]
 adj=[set() for _ in objects]
 # Exact same-layer copper intersection, including pad-to-pad contact, no net-name shortcut.
 for i,(_,a) in enumerate(objects):
  for j in range(i):
   if touch(a,objects[j][1]):adj[i].add(j);adj[j].add(i)
 comps=[];remaining=set(range(len(objects)))
 while remaining:
  first=next(iter(remaining));seen={first};todo=[first]
  while todo:
   i=todo.pop()
   for j in adj[i]-seen:seen.add(j);todo.append(j)
  remaining-=seen
  comps.append({'pads':sorted(objects[i][0] for i in seen if isinstance(objects[i][1],p.PAD)),'copperObjects':len(seen)})
 components[net]=[c for c in comps if any(n.startswith(('J5.','F1.','D_TVS1.','C_BUS')) for n in c['pads'])]
selected={}
for ref in ['F1','D_TVS1','J5','C_BUS5','C_BUS6']:
 selected[ref]=[{'pad':pin,'net':q.GetNetname(),'at':xy(q.GetPosition()),'beforeAt':xy(bm[(r,pin)].GetPosition()),'layers':[board.GetLayerName(l) for l in layers if q.IsOnLayer(l)]} for (r,pin),q in pm.items() if r==ref]
distance={}
for a,b in [(('J5','2'),('F1','1')),(('F1','2'),('C_BUS5','1')),(('F1','2'),('C_BUS6','1')),(('D_TVS1','1'),('C_BUS6','1')),(('D_TVS1','2'),('C_BUS6','2'))]:
 distance['.'.join(a)+'->'+'.'.join(b)]={which:math.dist(xy(m[a].GetPosition()),xy(m[b].GetPosition())) for which,m in [('before',bm),('after',pm)]}
drc=json.loads(drcpath.read_text(encoding='utf-8'))
report={'source':str(src),'candidate':str(dst),'inputHashes':pins,'auditTool':str(Path(__file__)),'auditToolSha256':sha(Path(__file__)),'nativeVersion':p.GetBuildVersion(),'matchedNewCopper':len(matched),'missingOrAmbiguous':missing,'newGndToExistingGateGndContacts':crosses,'gateGndCopperItemsChecked':len(gateMatches),'missingOrAmbiguousGateGnd':missingGate,'directSameNetPadContacts':directPads,'inputPadPolarityAndPositions':selected,'nativeSameNetCopperComponents':components,'straightPadCenterDistancesMMNotLoopImpedance':distance,'drcCounts':{k:len(drc.get(k,[])) for k in ['violations','unconnected_items','schematic_parity']},'limitations':['Connectivity and pad-center geometry only; no current sharing, impedance, thermal, surge or overall protection qualification.','Bulk/local capacitor grounds outside the J5 GND copper component remain unrouted even though their net names match.','Every native pad instance is retained; copper connectivity does not infer a connection from a shared pad number or net name.','DRC counts are read from the separately pinned report, not rerun or independently bound to a KiCad execution in this helper.'],'filesUnchanged':all(sha(Path(f))==s for f,s in pins.items()),'qualified':False}
report['coincidentExistingGatePlanMatches']=coincidentGate
report['distinctSavedGateGndObjectsChecked']=len({t.m_Uuid.AsString() for g in gateMatches.values() for t in g['objects']})
report['limitations'].append('Existing GND/PGND plans contain coincident copper: all geometry/net/layer/width matches are contact-checked, and multiplicities are recorded; no unique per-branch UUID assignment is claimed.')
report['scopeChecksPass']=not missing and not missingGate and not crosses and report['filesUnchanged']
out.write_text(json.dumps(report,indent=2),encoding='utf-8')
print(json.dumps({k:report[k] for k in ['candidate','matchedNewCopper','missingOrAmbiguous','newGndToExistingGateGndContacts','gateGndCopperItemsChecked','missingOrAmbiguousGateGnd','filesUnchanged','scopeChecksPass','qualified']},indent=2));timer.cancel()
if not report['scopeChecksPass']:raise SystemExit(1)
