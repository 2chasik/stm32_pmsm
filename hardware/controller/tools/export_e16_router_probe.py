"""Export a complete PCB for a non-adoptable autorouter plumbing probe.

No pad, footprint, net or physical obstacle is removed. Exact net authorization
is applied to DSN classes after export, and returned copper must be audited.
"""
import argparse, ctypes, hashlib, json, os, threading
from pathlib import Path

a=argparse.ArgumentParser(description=__doc__)
a.add_argument('--board',required=True)
a.add_argument('--output',required=True)
args=a.parse_args()
source,out=Path(args.board).resolve(),Path(args.output).resolve()
if out.exists():raise ValueError('New DSN required')
before=hashlib.sha256(source.read_bytes()).hexdigest()
if os.name=='nt':ctypes.windll.kernel32.SetErrorMode(0x8003)
timer=threading.Timer(45,lambda:os._exit(124));timer.daemon=True;timer.start()
import pcbnew as p
manager=p.GetSettingsManager()
pro=source.with_suffix('.kicad_pro')
if not manager.LoadProject(str(pro)):raise RuntimeError('Project load failed')
board=p.LoadBoard(str(source));board.SetProject(manager.GetProject(str(pro)));board.BuildConnectivity()
rows=[]
for _,n in board.GetNetsByNetcode().items():
 if n.GetNetname():
  nc=n.GetNetClassSlow();rows.append({'net':n.GetNetname(),'class':nc.GetName(),'widthMm':p.ToMM(nc.GetTrackWidth()),'clearanceMm':p.ToMM(nc.GetClearance())})
out.parent.mkdir(parents=True,exist_ok=True)
if not p.ExportSpecctraDSN(board,str(out)):raise RuntimeError('DSN export failed')
if hashlib.sha256(source.read_bytes()).hexdigest()!=before:raise RuntimeError('Source changed')
out.with_suffix('.export.json').write_text(json.dumps({'sourceSha256':before,'dsnSha256':hashlib.sha256(out.read_bytes()).hexdigest(),'sourceUnchanged':True,'nativeVersion':p.GetBuildVersion(),'netclasses':rows,'adoptable':False},indent=2),encoding='utf-8')
timer.cancel()
print(json.dumps({'dsn':str(out),'footprints':len(board.GetFootprints()),'nets':len(rows)}))
