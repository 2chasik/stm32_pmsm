"""Bounded local E16 gate placement refinement; native DRC is still required."""
import hashlib,json,math,shutil
from pathlib import Path
import pcbnew as p

root=Path(__file__).resolve().parents[1]/'verification/e16_pcb_2026-09-21'
src=root/'placement07/stm32G474.kicad_pcb';out=root/'placement08'
assert not out.exists(), 'New output required'
b=p.LoadBoard(str(src));obs=p.LoadBoard(str(root/'critical06/stm32G474.kicad_pcb'))
fs={f.GetReference():f for f in b.GetFootprints()}
xy=lambda q:[round(p.ToMM(q.GetPosition().x),6),round(p.ToMM(q.GetPosition().y),6)]
def state(f):return xy(f)+[f.GetOrientationDegrees(),b.GetLayerName(f.GetLayer())]
def box(f):
 z=[g.GetBoundingBox() for g in f.GraphicalItems() if g.GetLayer() in [p.F_CrtYd,p.B_CrtYd]]
 return [min(p.ToMM(q.GetX()) for q in z),min(p.ToMM(q.GetY()) for q in z),max(p.ToMM(q.GetRight()) for q in z),max(p.ToMM(q.GetBottom()) for q in z)]
def overlap(a,c,g=.08):return min(a[2],c[2])+g>max(a[0],c[0]) and min(a[3],c[3])+g>max(a[1],c[1])
def move(f,x,y,ang):f.SetOrientationDegrees(ang);f.SetPosition(p.VECTOR2I(p.FromMM(x),p.FromMM(y)))
before={r:state(f) for r,f in fs.items()};holes=[before[r][:2] for r in ['H1','H2','H3','H4']]
ordered=['R201','R202','R203','R204','R205','R206','R207','R208','R209','C3','R14','R7','R9','R501']
for r in ordered:move(fs[r],145,before[r][1],before[r][2])
for ref in ordered:
 f=fs[ref];old=before[ref];gate=ref in ['R'+str(x) for x in range(201,207)]
 if ref in ['R14','R501']:f.Flip(f.GetPosition(),False)
 target=next(q for q in fs['Q'+str(int(ref[1:])-200)].Pads() if q.GetNumber()=='1') if gate else None
 tx,ty=xy(target) if gate else old[:2]
 if ref=='R14':tx,ty=xy(fs['D3'])
 if ref=='R501':tx,ty=xy(fs['J6'])
 others=[(g.GetLayer(),box(g)) for r,g in fs.items() if r!=ref]
 lay=f.GetLayer()
 otherpads=[(q.GetNetCode(),q.GetEffectiveShape(lay)) for r,g in fs.items() if r!=ref for q in g.Pads() if q.IsOnLayer(lay)]
 othertracks=[(t.GetNetCode(),t.GetEffectiveShape(lay)) for t in obs.GetTracks() if t.IsOnLayer(lay)]
 candidates=[]
 for ang in list(dict.fromkeys([old[2],0,90,180,-90])):
  for dx,dy in sorted(((x,y) for x in range(-30,31) for y in range(-30,31)),key=lambda z:z[0]*z[0]+z[1]*z[1]):
   x,y=round(tx+dx*.2,5),round(ty+dy*.2,5);move(f,x,y,ang);a=box(f)
   if a[0]<78 or any((u-100)**2+(v-100)**2>29**2 for u in [a[0],a[2]] for v in [a[1],a[3]]):continue
   if any(max(a[0]-hx,0,hx-a[2])**2+max(a[1]-hy,0,hy-a[3])**2<16 for hx,hy in holes):continue
   if any(layer==f.GetLayer() and overlap(a,c) for layer,c in others):continue
   if f.GetLayer()==p.B_Cu and overlap(a,[100.1,82.4,105.9,88.2],.3):continue
   if gate:
    gp=next(q for q in f.Pads() if q.GetNumber()=='2');gpx,gpy=xy(gp);d=math.hypot(gpx-tx,gpy-ty)
    if d>3.6:continue
   bad=False;lay=f.GetLayer()
   for pad in f.Pads():
    shape=pad.GetEffectiveShape(lay)
    if any(shape.Collide(s,p.FromMM(.2)-2) for net,s in otherpads if net!=pad.GetNetCode()):bad=True;break
    if any(shape.Collide(s,p.FromMM(.2)-2) for net,s in othertracks if net!=pad.GetNetCode()):bad=True;break
   if bad:continue
   if gate:
    gp=next(q for q in f.Pads() if q.GetNumber()=='2');gpx,gpy=xy(gp);d=math.hypot(gpx-tx,gpy-ty)
    if d>3.6:continue
    tr=p.PCB_TRACK(b);tr.SetStart(gp.GetPosition());tr.SetEnd(target.GetPosition());tr.SetWidth(p.FromMM(.3));tr.SetLayer(p.B_Cu);tr.SetNetCode(gp.GetNetCode());shape=tr.GetEffectiveShape(p.B_Cu)
    if any(shape.Collide(s,p.FromMM(.2)-2) for net,s in otherpads if net!=gp.GetNetCode()):continue
    pa=gp.GetEffectiveShape(p.B_Cu);pb=target.GetEffectiveShape(p.B_Cu)
    uncovered=0;steps=math.ceil(d/.02)
    for i in range(steps):
     t=(i+.5)/steps;dot=p.SHAPE_CIRCLE(p.VECTOR2I(p.FromMM(gpx+(tx-gpx)*t),p.FromMM(gpy+(ty-gpy)*t)),1)
     if not pa.Collide(dot,0) and not pb.Collide(dot,0):uncovered+=d/steps
    if uncovered>1.98:continue
    score=d+.03*math.hypot(x-old[0],y-old[1])
   else:score=math.hypot(x-old[0],y-old[1])+.05*(ang!=old[2])
   candidates.append((score,x,y,ang))
   if not gate:break
 if not candidates:raise ValueError('No site for '+ref)
 choice=min(candidates);move(f,*choice[1:]);print(ref,state(f),round(choice[0],3),flush=True)
out.mkdir()
for q in src.parent.iterdir():
 if q.is_dir():shutil.copytree(q,out/q.name)
 elif q.suffix!='.kicad_pcb':shutil.copy2(q,out/q.name)
b.GetTitleBlock().SetRevision('E16-POWER-PLACEMENT-08');p.SaveBoard(str(out/src.name),b)
report={'source':str(src),'sourceSha256':hashlib.sha256(src.read_bytes()).hexdigest(),'outputSha256':hashlib.sha256((out/src.name).read_bytes()).hexdigest(),'moves':{r:{'before':before[r],'after':state(f)} for r,f in fs.items() if before[r]!=state(f)},'nativeDrcRequired':True,'accepted':False}
(root/'placement08-changes.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
plan=json.loads((root/'critical-plan06.json').read_text(encoding='utf-8-sig'))
def seg(name,net,w,lay,pts):
 for a,c in zip(pts,pts[1:]):plan['segments'].append(dict(name=name,net=net,width=w,layer=lay,start=a,end=c))
def via(name,net,at):plan['vias'].append(dict(name=name,net=net,at=at,diameter=.6,drill=.3))
seg('B07 output Kelvin feedback sense','BUCK_3V3',.2,'B.Cu',[[98.925,80],[98.925,79.2]])
via('B07 R3 output sense','BUCK_3V3',[98.925,79.2]);via('B07 C22 output sense','BUCK_3V3',[111.7,85.325])
seg('B07 output Kelvin feedback sense','BUCK_3V3',.2,'In2.Cu',[[98.925,79.2],[109.8,79.2],[111.7,81.1],[111.7,85.325]])
seg('B07 C22 sense escape','BUCK_3V3',.2,'F.Cu',[[112.5,86.325],[111.7,85.525],[111.7,85.325]])
for n in range(1,7):
 gp=next(q for q in fs['R'+str(200+n)].Pads() if q.GetNumber()=='2');qg=next(q for q in fs['Q'+str(n)].Pads() if q.GetNumber()=='1')
 seg('B02-B04 R'+str(200+n)+' to Q'+str(n)+' gate',gp.GetNetname(),.3,'B.Cu',[xy(gp),xy(qg)])
(root/'critical-plan07.json').write_text(json.dumps(plan,indent=2),encoding='utf-8')
print(report['outputSha256'])
