"""Transfer only allowlisted SES tracks onto the exact seed; retain all CAD metadata.

KiCad SES import also round-trips component coordinates. This probe reports those
changes, then uses the imported copper as data, leaving every seed footprint intact.
This is integration evidence only, not a P/R/A/I acceptance decision.
"""
import argparse, ctypes, hashlib, json, os, shutil
from pathlib import Path

ap=argparse.ArgumentParser(description=__doc__)
ap.add_argument('--probe',required=True)
a=ap.parse_args();root=Path(a.probe).resolve();out=root/'copper-only'
if out.exists():raise ValueError('Fresh output required')
if os.name=='nt':ctypes.windll.kernel32.SetErrorMode(0x8003)
import pcbnew as p
seed=root/'project/stm32G474.kicad_pcb'; routed=root/'project/routed-probe.kicad_pcb'
b=p.LoadBoard(str(seed));r=p.LoadBoard(str(routed))
def pos(v):return [v.x,v.y]
def fp(f):return dict(uuid=f.m_Uuid.AsString(),ref=f.GetReference(),value=f.GetValue(),id=f.GetFPIDAsString(),
                      position=pos(f.GetPosition()),angle=f.GetOrientationDegrees(),layer=f.GetLayer(),attributes=f.GetAttributes(),
                      pads=sorted((q.GetNumber(),q.GetNetname(),pos(q.GetPosition()),pos(q.GetSize()),pos(q.GetDrillSize())) for q in f.Pads()))
def track(t):return [t.GetNetname(),t.GetLayer(),pos(t.GetStart()),pos(t.GetEnd()),t.GetWidth(),t.IsLocked()]
oldfps={f.GetReference():fp(f) for f in b.GetFootprints()};newfps={f.GetReference():fp(f) for f in r.GetFootprints()}
changes={ref:{'before':oldfps[ref],'after':newfps[ref]} for ref in oldfps if oldfps[ref]!=newfps[ref]}
before=[track(t) for t in b.GetTracks()]
if any(t.GetNetname()=='STATUS_LED' for t in b.GetTracks()):raise ValueError('Seed already contains LED routes')
netcodes={q.GetNetname():q.GetNetCode() for f in b.GetFootprints() for q in f.Pads()}
led=[t for t in r.GetTracks() if t.GetNetname()=='STATUS_LED']
if not led:raise ValueError('No LED result')
for t in led:
    if isinstance(t,p.PCB_VIA) or t.GetLayer()!=p.F_Cu or t.GetWidth()!=p.FromMM(.2):raise ValueError('A0 geometry rule failed')
    z=p.PCB_TRACK(b);z.SetStart(t.GetStart());z.SetEnd(t.GetEnd());z.SetWidth(t.GetWidth());z.SetLayer(t.GetLayer());z.SetNetCode(netcodes['STATUS_LED']);b.Add(z)
length=sum(p.ToMM(t.GetLength()) for t in led)
if length>40:raise ValueError('A0 length exceeded')
shutil.copytree(seed.parent,out,ignore=shutil.ignore_patterns('routed-probe.kicad_pcb'))
output=out/seed.name
if not p.SaveBoard(str(output),b):raise RuntimeError('Save failed')
check=p.LoadBoard(str(output))
preserved=oldfps=={f.GetReference():fp(f) for f in check.GetFootprints()}
copperpreserved=sorted(before)==sorted(track(t) for t in check.GetTracks() if t.GetNetname()!='STATUS_LED')
report=dict(rawSesFootprintDeltas=changes,rawSesChangedRefs=sorted(changes),copperOnlyFootprintsPreserved=preserved,
            copperOnlyProtectedTracksPreserved=copperpreserved,addedNet='STATUS_LED',segments=len(led),vias=0,lengthMm=length,
            seedSha256=hashlib.sha256(seed.read_bytes()).hexdigest(),outputSha256=hashlib.sha256(output.read_bytes()).hexdigest(),
            adopted=False,reason='Requires native DRC delta and route connectivity; parent placement/P/R/planes incomplete')
(root/'copper-only-import.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
print(json.dumps({k:v for k,v in report.items() if k!='rawSesFootprintDeltas'}))
if not preserved or not copperpreserved:raise RuntimeError('Protection failed')
