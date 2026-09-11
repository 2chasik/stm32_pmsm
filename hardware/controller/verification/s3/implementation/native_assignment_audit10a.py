import ctypes, hashlib, json, os, pathlib, sys, threading
import pcbnew
ctypes.windll.kernel32.SetErrorMode(0x0001 | 0x0002)
timer=threading.Timer(45,lambda:os._exit(124));timer.daemon=True;timer.start()
HERE=pathlib.Path('C:/manipulator/hardware/controller/verification/s3/implementation')
root=pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else HERE/'candidate'
pcb=root/'stm32G474.kicad_pcb'; pro=root/'stm32G474.kicad_pro'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
before={p.name:sha(p) for p in [pcb,pro]}
manager=pcbnew.GetSettingsManager()
loaded=manager.LoadProject(str(pro))
board=pcbnew.LoadBoard(str(pcb))
project=manager.GetProject(str(pro))
board.SetProject(project)
board.BuildConnectivity()
settings=board.GetDesignSettings()
ns=settings.m_NetSettings
record=json.loads((HERE/'applied_rule_record.json').read_text())
expect={a['net']:a['class'] for a in record['assignments']}
rows=[];fail=[]
for code, net in board.GetNetsByNetcode().items():
    name=net.GetNetname()
    if not name:continue
    nc=net.GetNetClassSlow()
    direct=ns.GetEffectiveNetClass(name)
    row={'net':name,'effectiveClass':nc.GetName(),'directSettingsClass':direct.GetName(),
        'widthMM':pcbnew.ToMM(nc.GetTrackWidth()),'clearanceMM':pcbnew.ToMM(nc.GetClearance()),
        'viaDiameterMM':pcbnew.ToMM(nc.GetViaDiameter()),'viaDrillMM':pcbnew.ToMM(nc.GetViaDrill())}
    rows.append(row)
    if name not in expect or nc.GetName()!=expect[name] or direct.GetName()!=expect[name]:fail.append(row)
    if name in expect:
        e=record['classes'][expect[name]]
        for key,rkey in [('track_width','widthMM'),('clearance','clearanceMM'),('via_diameter','viaDiameterMM'),('via_drill','viaDrillMM')]:
            if abs(row[rkey]-e[key])>1e-6:fail.append({'net':name,'settingMismatch':rkey})
missing=sorted(set(expect)-{r['net'] for r in rows})
probes=[]
for name in expect:
    for fake in [name+'_unexpected','unexpected_'+name]:
        actual=ns.GetEffectiveNetClass(fake).GetName()
        if actual!='Default':probes.append({'name':fake,'unexpectedClass':actual})
result={'kicadVersion':pcbnew.GetBuildVersion(),'projectLoaded':loaded,
    'inputHashes':before,'sourceUnchanged':all(sha(root/k)==v for k,v in before.items()),
    'nativeNetCount':len(rows),'expectedNetCount':len(expect),'nativeClassCount':len(set(r['effectiveClass'] for r in rows)),
    'missingNets':missing,'mismatches':fail,'negativeProbeCount':len(expect)*2,'negativeProbeFailures':probes,
    'boardConstraints':{'minClearanceMM':pcbnew.ToMM(settings.m_MinClearance),'minTrackWidthMM':pcbnew.ToMM(settings.m_TrackMinWidth),'minHoleMM':pcbnew.ToMM(settings.m_MinThroughDrill),'holeClearanceMM':pcbnew.ToMM(settings.m_HoleClearance)},
    'rows':sorted(rows,key=lambda r:r['net'])}
result['pass']=loaded and result['sourceUnchanged'] and len(rows)==110 and not(missing or fail or probes)
(HERE/'native_assignment_audit10a.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps({k:v for k,v in result.items() if k!='rows'}))
timer.cancel()
sys.exit(0 if result['pass'] else 1)


