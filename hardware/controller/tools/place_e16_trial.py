"""Deterministic courtyard packing around reviewed E16 block anchors.

Produces a NEW unrouted placement trial; does not pass electrical/assembly gates.
Original source/project, outline, holes, U4/J1/J2 and pad nets are preserved.
"""
import argparse
import ctypes
import hashlib
import json
import math
import os
from pathlib import Path
import shutil
import threading


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--source', required=True)
    ap.add_argument('--plan', required=True)
    ap.add_argument('--output', required=True)
    a = ap.parse_args()
    source, out = Path(a.source), Path(a.output)
    if out.exists():
        raise ValueError('New output directory required')
    source_sha = hashlib.sha256(source.read_bytes()).hexdigest()
    plan = json.loads(Path(a.plan).read_text(encoding='utf-8'))
    if os.name == 'nt':
        ctypes.windll.kernel32.SetErrorMode(0x8003)
    timer = threading.Timer(60, lambda: os._exit(124))
    timer.daemon = True
    timer.start()
    import pcbnew as p
    b = p.LoadBoard(str(source))
    title = b.GetTitleBlock()
    title.SetRevision(plan.get('revision','E16-PLACEMENT-TRIAL-01'))
    title.SetComment(0,'Engineering placement trial; critical routes and P/R/A/I pending')
    title.SetComment(1,'NOT FOR FABRICATION; no motor permission')
    fps = {f.GetReference(): f for f in b.GetFootprints()}
    def state(f):
        return [round(p.ToMM(f.GetPosition().x),6),round(p.ToMM(f.GetPosition().y),6),f.GetOrientationDegrees(),b.GetLayerName(f.GetLayer())]
    before = {r: state(f) for r,f in fps.items()}
    def move(f,x,y,angle,side):
        if b.GetLayerName(f.GetLayer()) != side:
            f.Flip(f.GetPosition(),False)
        f.SetOrientationDegrees(angle)
        f.SetPosition(p.VECTOR2I(p.FromMM(x),p.FromMM(y)))
    def bounds(f):
        items=[g.GetBoundingBox() for g in f.GraphicalItems() if g.GetLayer() in (p.F_CrtYd,p.B_CrtYd)]
        if not items:
            items=[f.GetBoundingBox(False,False)]
        return [min(p.ToMM(r.GetX()) for r in items),min(p.ToMM(r.GetY()) for r in items),max(p.ToMM(r.GetRight()) for r in items),max(p.ToMM(r.GetBottom()) for r in items)]
    def overlaps(a,c,gap=.12):
        return min(a[2],c[2])+gap>max(a[0],c[0]) and min(a[3],c[3])+gap>max(a[1],c[1])
    def edge_ok(box):
        return box[0]>=78.0 and all((x-100)**2+(y-100)**2<29.0**2 for x in (box[0],box[2]) for y in (box[1],box[3]))
    fixed = set(plan['fixed']) | set(plan['anchors'])
    for r,values in plan['anchors'].items():
        move(fps[r],*values)
    occupied = [(r,b.GetLayerName(fps[r].GetLayer()),bounds(fps[r])) for r in fixed]
    # Other-side PTH copper and exposed driver pad are real physical obstructions.
    holes = [(before[h][0],before[h][1]) for h in ('H1','H2','H3','H4')]
    through_obstacles=[]
    for other in fixed:
        for q in fps[other].Pads():
            if q.IsOnLayer(p.F_Cu) and q.IsOnLayer(p.B_Cu):
                bb=q.GetBoundingBox()
                through_obstacles.append([p.ToMM(bb.GetX()),p.ToMM(bb.GetY()),p.ToMM(bb.GetRight()),p.ToMM(bb.GetBottom())])
    def allowed(r,side,box):
        if not edge_ok(box): return False
        for hx,hy in holes:
            dx=max(box[0]-hx,0,hx-box[2]);dy=max(box[1]-hy,0,hy-box[3])
            if dx*dx+dy*dy < 4.0**2:return False
        for ref,layer,rect in occupied:
            if side==layer and overlaps(box,rect):return False
        ep=plan.get('driverBackKeepout',[105.1,86.1,110.9,91.9])
        if side=='B.Cu' and overlaps(box,ep,.3):return False
        if any(overlaps(box,rbox,.25) for rbox in through_obstacles):return False
        # Power passives cannot invade the encoder projection on either side.
        if r in ('C14','C15','C17','C20','C21','C22','C802','L1','D1','R5','C_IN1','C_IN2') or r.startswith('C_BUS'):
            if overlaps(box,[94,94,106,106],.15):return False
        return True
    pending = set(fps)-fixed
    def area(r):
        z=bounds(fps[r]);return (z[2]-z[0])*(z[3]-z[1])
    # Place ICs and larger support parts first, then small local passives.
    critical = {'D1','C20','C21','C14','C15','C16','C17','C18','C19','R3','R4','R5','Y1','R1','C11','C12','C23','C24','C25','R10','R11','R12','C401','C503','R507'}
    critical.update(plan.get('priority',[]))
    ordered = sorted(pending,key=lambda r:(not r.startswith(('U','Q')),r not in critical,-area(r),r))
    decisions=[]
    search_offsets=sorted(((dx,dy) for dx in range(-40,41) for dy in range(-40,41)),key=lambda v:(v[0]**2+v[1]**2,v))
    for r in ordered:
        f=fps[r]; old=before[r]
        if r in plan['targets']:
            tx,ty,side=plan['targets'][r]
        elif r in plan['newPartOwners']:
            owner=fps[plan['newPartOwners'][r]]
            tx,ty,_,side=state(owner)
        else:
            tx,ty,_,side=old
        if tx>133:raise ValueError('No target assigned for '+r)
        angles=list(dict.fromkeys([old[2],0,90,180,-90]))
        shapes=[]
        sides=[side]
        if r in plan.get('flexibleSide',[]):sides.append('F.Cu' if side=='B.Cu' else 'B.Cu')
        for candidate_side in sides:
            for ang in angles:
                move(f,tx,ty,ang,candidate_side)
                rect=bounds(f); offsets=[rect[0]-tx,rect[1]-ty,rect[2]-tx,rect[3]-ty]
                shapes.append((ang,candidate_side,offsets))
        choice=None
        for dx,dy in search_offsets:
            x=round(tx+dx*.4,4);y=round(ty+dy*.4,4)
            for ang,candidate_side,offsets in shapes:
                bb=[x+offsets[0],y+offsets[1],x+offsets[2],y+offsets[3]]
                if allowed(r,candidate_side,bb):
                    choice=(x,y,ang,candidate_side,bb)
                    break
            if choice:break
        if not choice:
            raise ValueError('No valid courtyard site near target for '+r)
        x,y,ang,side,rect=choice
        move(f,x,y,ang,side)
        occupied.append((r,side,rect))
        decisions.append({'ref':r,'target':[tx,ty,side],'placed':state(f),'displacementFromTargetMm':round(math.hypot(x-tx,y-ty),3)})
    for ref in plan['fixed']:
        if before[ref]!=state(fps[ref]):raise ValueError('Fixed part moved: '+ref)
    # New floorplan changes both sides and electrical block boundaries. Preserve
    # all old copper in sync01, never leave apparently connected stale geometry.
    removed=len(b.GetTracks())
    removed_objects=list(b.GetTracks())
    for t in removed_objects:b.Remove(t)
    if len(b.Zones()):raise ValueError('Expected no zones')
    out.mkdir(parents=True)
    for file in source.parent.iterdir():
        if file.is_dir() and file.name.endswith('.pretty'):shutil.copytree(file,out/file.name)
        elif file.suffix in ('.kicad_sch','.kicad_pro','.kicad_dru','.kicad_sym') or file.name in ('fp-lib-table','sym-lib-table'):
            shutil.copy2(file,out/file.name)
    output=out/source.name
    if not p.SaveBoard(str(output),b):raise RuntimeError('Save failed')
    if hashlib.sha256(source.read_bytes()).hexdigest()!=source_sha:raise RuntimeError('Source changed')
    after={r:state(f) for r,f in fps.items()}
    report={'sourceSha256':source_sha,'outputSha256':hashlib.sha256(output.read_bytes()).hexdigest(),'planSha256':hashlib.sha256(Path(a.plan).read_bytes()).hexdigest(),
            'sourceUnchanged':True,'fixedPreserved':plan['fixed'],'removedCopperCount':removed,'preservedCopperSource':str(source),
            'moved':{r:{'before':before[r],'after':after[r]} for r in fps if before[r]!=after[r]},'packingDecisions':decisions,
            'placementPassed':False,'routingPassed':False,'nativeDrcRequired':True,
            'limitations':['AABB packing is not shape-exact DRC','Fixed anchors also require DRC and hole/encoder review','Pad-to-pad local path budgets not qualified','Body heights and mating assembly remain separate']}
    (out.parent/(out.name+'-placement.json')).write_text(json.dumps(report,indent=2),encoding='utf-8')
    timer.cancel()
    print(json.dumps({'moved':len(report['moved']),'removedCopper':removed,'output':str(output),'largestTargetDisplacements':sorted(decisions,key=lambda x:-x['displacementFromTargetMm'])[:10]}))


if __name__=='__main__':main()
