"""Incremental E16 placement review: repair connector/courtyard conflicts and HSE.

Only the named parts move. Buck/gate/Kelvin/return acceptance remains open.
"""
import argparse,ctypes,hashlib,json,math,os,shutil
from pathlib import Path
ap=argparse.ArgumentParser(description=__doc__)
ap.add_argument('--source',required=True);ap.add_argument('--output',required=True)
a=ap.parse_args();source=Path(a.source).resolve();out=Path(a.output).resolve()
if out.exists():raise ValueError('Fresh output required')
if os.name=='nt':ctypes.windll.kernel32.SetErrorMode(0x8003)
import pcbnew as p
b=p.LoadBoard(str(source));fps={f.GetReference():f for f in b.GetFootprints()}
if len(b.GetTracks()) or len(b.Zones()):raise ValueError('Use the unrouted placement01 source')
def state(f):return [p.ToMM(f.GetPosition().x),p.ToMM(f.GetPosition().y),f.GetOrientationDegrees(),b.GetLayerName(f.GetLayer())]
before={r:state(f) for r,f in fps.items()}
def move(r,x,y,ang):
 f=fps[r];f.SetOrientationDegrees(ang);f.SetPosition(p.VECTOR2I(p.FromMM(x),p.FromMM(y)))
def box(f):
 bb=[g.GetBoundingBox() for g in f.GraphicalItems() if g.GetLayer() in (p.F_CrtYd,p.B_CrtYd)]
 if not bb:bb=[f.GetBoundingBox(False,False)]
 return [min(p.ToMM(x.GetX()) for x in bb),min(p.ToMM(x.GetY()) for x in bb),max(p.ToMM(x.GetRight()) for x in bb),max(p.ToMM(x.GetBottom()) for x in bb)]
def overlap(a,c,gap=.12):return min(a[2],c[2])+gap>max(a[0],c[0]) and min(a[3],c[3])+gap>max(a[1],c[1])
anchors={'J5':[85.2,109.5,90],'F1':[91.05,109.6,-90],
 'C_BUS5':[101,110.9,0],'C_BUS6':[101.3,122.5,0],
 'R1':[96.6,97.8,90],'C12':[94.9,99.4,-90]}
for r,v in anchors.items():move(r,*v)
targets={'SW2':[109,124]}
# Repack parts touched by anchor moves, maintaining all copper/NPTH obstacles.
repack=set(targets)
for r,f in fps.items():
 if r in anchors or r.startswith('H'):continue
 if any(f.GetLayer()==fps[k].GetLayer() and overlap(box(f),box(fps[k])) for k in anchors):repack.add(r)
through=[]
for r,f in fps.items():
 for q in f.Pads():
  if q.IsOnLayer(p.F_Cu) and q.IsOnLayer(p.B_Cu):
   bb=q.GetBoundingBox();through.append((r,[p.ToMM(bb.GetX()),p.ToMM(bb.GetY()),p.ToMM(bb.GetRight()),p.ToMM(bb.GetBottom())]))
fixed=set(fps)-repack
occupied=[(r,fps[r].GetLayer(),box(fps[r])) for r in fixed]
holes=[before[h][:2] for h in ('H1','H2','H3','H4')]
def allowed(r,z):
 if z[0]<78 or any((x-100)**2+(y-100)**2>29**2 for x in (z[0],z[2]) for y in (z[1],z[3])):return False
 if any(overlap(z,c) and fps[r].GetLayer()==layer for _,layer,c in occupied):return False
 if any(other!=r and overlap(z,c,.25) for other,c in through):return False
 if any(max(z[0]-x,0,x-z[2])**2+max(z[1]-y,0,y-z[3])**2<16 for x,y in holes):return False
 if fps[r].GetLayer()==p.B_Cu and overlap(z,[105.1,86.1,110.9,91.9],.3):return False
 return True
offsets=sorted(((x,y) for x in range(-80,81) for y in range(-80,81)),key=lambda q:q[0]**2+q[1]**2)
decisions=[]
for r in sorted(repack,key=lambda r:(not r.startswith(('U','Q')),r)):
 tx,ty=targets.get(r,before[r][:2]);chosen=None
 shapes=[]
 for ang in dict.fromkeys([before[r][2],0,90,180,-90]):
  move(r,tx,ty,ang);z=box(fps[r]);shapes.append((ang,[z[0]-tx,z[1]-ty,z[2]-tx,z[3]-ty]))
 for dx,dy in offsets:
  x=tx+.25*dx;y=ty+.25*dy
  for ang,z in shapes:
   rect=[x+z[0],y+z[1],x+z[2],y+z[3]]
   if allowed(r,rect):chosen=(x,y,ang,rect);break
  if chosen:break
 if not chosen:raise ValueError('No local site: '+r)
 x,y,ang,z=chosen;move(r,x,y,ang);occupied.append((r,fps[r].GetLayer(),z));decisions.append({'ref':r,'target':[tx,ty],'placed':state(fps[r]),'offsetMm':math.hypot(x-tx,y-ty)})
def pad(ref,pin):return next(q for q in fps[ref].Pads() if q.GetNumber()==pin)
routes={
 'OSC_IN': [[(94.75,94.875),(94.75,96.05),(90.95,96.05),(90.95,98.1)],[(88.7,97.525),(89.5,97.525),(90.075,98.1),(90.95,98.1)]],
 'OSC_MCU_OUT':[[(95.25,94.875),(95.25,95.95),(96.275,96.975),(96.6,96.975)]],
 'OSC_OUT':[[(92.85,98.1),(93.375,98.625),(94.9,98.625),(96.6,98.625)]]}
codes={q.GetNetname():q.GetNetCode() for f in fps.values() for q in f.Pads()}
lengths={}
for net,paths in routes.items():
 lengths[net]=0
 for path in paths:
  for v,w in zip(path,path[1:]):
   t=p.PCB_TRACK(b);t.SetStart(p.VECTOR2I(p.FromMM(v[0]),p.FromMM(v[1])));t.SetEnd(p.VECTOR2I(p.FromMM(w[0]),p.FromMM(w[1])));t.SetWidth(p.FromMM(.2));t.SetLayer(p.F_Cu);t.SetNetCode(codes[net]);t.SetLocked(True);b.Add(t);lengths[net]+=p.ToMM(t.GetLength())
for r in ('H1','H2','H3','H4','U4','J1','J2','J3'):
 if state(fps[r])!=before[r]:raise ValueError('Protected placement moved: '+r)
shutil.copytree(source.parent,out)
title=b.GetTitleBlock();title.SetRevision('E16-PLACEMENT-TRIAL-02');title.SetComment(0,'HSE signal routing trial; buck/gate/Kelvin/return placement not accepted')
output=out/source.name
if not p.SaveBoard(str(output),b):raise RuntimeError('Save failed')
report={'sourceSha256':hashlib.sha256(source.read_bytes()).hexdigest(),'outputSha256':hashlib.sha256(output.read_bytes()).hexdigest(),
 'moved':{r:{'before':before[r],'after':state(f)} for r,f in fps.items() if before[r]!=state(f)},'packing':decisions,
 'clockRouteLengthMm':lengths,'tracks':len(b.GetTracks()),'zones':len(b.Zones()),'placementPassed':False,'routingPassed':False,
 'open':['Buck/charge-pump local budgets not met','HSE GND/return and opposite-side switching review incomplete','Native DRC required']}
(out.parent/(out.name+'-refinement.json')).write_text(json.dumps(report,indent=2),encoding='utf-8')
print(json.dumps({k:v for k,v in report.items() if k not in ('moved','packing')}))
