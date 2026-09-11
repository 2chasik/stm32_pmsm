"""Read-only native netclass audit against the exact reviewed assignment record."""
import argparse,ctypes,hashlib,json,os,threading
from pathlib import Path
ap=argparse.ArgumentParser(description=__doc__)
for name in ['candidate-dir','assignment-record','output']:ap.add_argument('--'+name,required=True)
a=ap.parse_args();root=Path(a.candidate_dir).resolve();recordfile=Path(a.assignment_record).resolve();out=Path(a.output).resolve()
if out.exists():raise ValueError('Fresh output required')
ctypes.windll.kernel32.SetErrorMode(0x8003)
timer=threading.Timer(50,lambda:os._exit(124));timer.daemon=True;timer.start()
import pcbnew as p
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
pcb=root/'stm32G474.kicad_pcb';pro=root/'stm32G474.kicad_pro';before={f.name:sha(f) for f in [pcb,pro]}
manager=p.GetSettingsManager();loaded=manager.LoadProject(str(pro));board=p.LoadBoard(str(pcb));board.SetProject(manager.GetProject(str(pro)));board.BuildConnectivity();ds=board.GetDesignSettings();ns=ds.m_NetSettings
record=json.loads(recordfile.read_text());expected={v['net']:v['class'] for v in record['assignments']};rows=[];errors=[];probes=[]
for _,net in board.GetNetsByNetcode().items():
 name=net.GetNetname()
 if not name:continue
 nc=net.GetNetClassSlow();direct=ns.GetEffectiveNetClass(name)
 row={'net':name,'effectiveClass':nc.GetName(),'directSettingsClass':direct.GetName(),'widthMM':p.ToMM(nc.GetTrackWidth()),'clearanceMM':p.ToMM(nc.GetClearance()),'viaDiameterMM':p.ToMM(nc.GetViaDiameter()),'viaDrillMM':p.ToMM(nc.GetViaDrill())};rows.append(row)
 if name not in expected or nc.GetName()!=expected[name] or direct.GetName()!=expected[name]:errors.append(row)
 if name in expected:
  wanted=record['classes'][expected[name]]
  for key,rkey in [('track_width','widthMM'),('clearance','clearanceMM'),('via_diameter','viaDiameterMM'),('via_drill','viaDrillMM')]:
   if abs(row[rkey]-wanted[key])>1e-6:errors.append({'net':name,'settingMismatch':rkey})
missing=sorted(set(expected)-{r['net'] for r in rows})
for name in expected:
 for fake in [name+'_unexpected','unexpected_'+name]:
  actual=ns.GetEffectiveNetClass(fake).GetName()
  if actual!='Default':probes.append({'name':fake,'unexpectedClass':actual})
result={'nativeVersion':p.GetBuildVersion(),'projectLoaded':loaded,'inputHashes':before,'assignmentRecord':str(recordfile),'assignmentRecordSha256':sha(recordfile),'tool':str(Path(__file__).resolve()),'toolSha256':sha(Path(__file__)),'sourceUnchanged':all(sha(root/k)==v for k,v in before.items()),'nativeNetCount':len(rows),'expectedNetCount':len(expected),'nativeClassCount':len(set(r['effectiveClass'] for r in rows)),'missingNets':missing,'mismatches':errors,'negativeProbeCount':len(expected)*2,'negativeProbeFailures':probes,'rows':sorted(rows,key=lambda r:r['net']),'qualified':False}
result['pass']=bool(loaded and result['sourceUnchanged'] and len(rows)==110 and len(expected)==110 and result['nativeClassCount']==17 and not(missing or errors or probes));out.parent.mkdir(parents=True,exist_ok=True);out.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({k:v for k,v in result.items() if k!='rows'}));timer.cancel()
raise SystemExit(0 if result['pass'] else 1)
