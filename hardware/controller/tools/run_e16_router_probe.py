"""Bounded, non-adoptable LED-only Freerouting integration probe.

Keeps the full board. Adds one explicit OSC_IN design branch to exercise protected
copper preservation, then allows STATUS_LED alone. No manufacturing/route gate
is passed by this probe: placement, critical routes and return planes are open.
"""
import argparse, ctypes, hashlib, json, os, re, shutil, subprocess, threading, time
from pathlib import Path


def sha(path):return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    for key in ('source','output','java','jar'):ap.add_argument('--'+key,required=True)
    ap.add_argument('--gui',action='store_true',help='2.3.0 applies ignore_net_classes only through GuiManager')
    ap.add_argument('--use-existing-critical',action='store_true',help='Use existing critical copper without adding a probe branch')
    a=ap.parse_args();source=Path(a.source).resolve();out=Path(a.output).resolve()
    if out.exists():raise ValueError('Fresh output directory required')
    before=sha(source)
    if os.name=='nt':ctypes.windll.kernel32.SetErrorMode(0x8003)
    timer=threading.Timer(165,lambda:os._exit(124));timer.daemon=True;timer.start()
    import pcbnew as p
    board=p.LoadBoard(str(source));fps={f.GetReference():f for f in board.GetFootprints()}
    def pad(ref,pin):return next(x for x in fps[ref].Pads() if x.GetNumber()==pin)
    def xy(v):return (v.x,v.y)
    def snapshot(b):
        fp=sorted((f.GetReference(),f.m_Uuid.AsString(),f.GetFPIDAsString(),f.GetValue(),int(f.GetAttributes()),xy(f.GetPosition()),f.GetOrientationDegrees(),int(f.GetLayer()),
                   sorted((q.GetNumber(),q.GetNetname(),xy(q.GetPosition()),xy(q.GetSize()),xy(q.GetDrillSize()),int(q.GetShape()),tuple(q.GetLayerSet().Seq())) for q in f.Pads())) for f in b.GetFootprints())
        tracks=sorted((t.GetNetname(),int(t.GetLayer()),xy(t.GetStart()),xy(t.GetEnd()),t.GetWidth(p.F_Cu) if isinstance(t,p.PCB_VIA) else t.GetWidth(),isinstance(t,p.PCB_VIA)) for t in b.GetTracks())
        drawings=sorted((d.m_Uuid.AsString(),str(d.GetClass()),int(d.GetLayer()),xy(d.GetPosition()),
                         xy(d.GetStart()) if hasattr(d,'GetStart') else (),xy(d.GetEnd()) if hasattr(d,'GetEnd') else (),
                         d.GetText() if hasattr(d,'GetText') else '') for d in b.GetDrawings())
        return {'footprints':fp,'tracks':tracks,'drawings':drawings,'zones':len(b.Zones())}
    # Independently authored clock input branch, through the reserved HSE region.
    if not a.use_existing_critical and (xy(pad('U1','5').GetPosition())!=(94750000,94875000) or xy(pad('Y1','1').GetPosition())!=(90950000,98100000)):
        raise ValueError('Probe route endpoints require the reviewed placement01 positions')
    if pad('U1','5').GetNetname()!='OSC_IN' or pad('Y1','1').GetNetname()!='OSC_IN':raise ValueError('Clock pin contract changed')
    paths=[[(94.75,94.875),(94.75,96),(93.85,96.9),(90.95,96.9),(90.95,98.1)],
           [(88.7,97.525),(89.65,97.525),(90.225,98.1),(90.95,98.1)]]
    if a.use_existing_critical:
        if not len(board.GetTracks()):raise ValueError('No existing protected copper')
        paths=[]
    for path in paths:
        for start,end in zip(path,path[1:]):
            t=p.PCB_TRACK(board);t.SetStart(p.VECTOR2I(p.FromMM(start[0]),p.FromMM(start[1])));t.SetEnd(p.VECTOR2I(p.FromMM(end[0]),p.FromMM(end[1])));t.SetWidth(p.FromMM(.2));t.SetLayer(p.F_Cu);t.SetNetCode(pad('U1','5').GetNetCode());t.SetLocked(True);board.Add(t)
    out.mkdir(parents=True)
    project=out/'project';shutil.copytree(source.parent,project)
    seed=project/source.name
    if not p.SaveBoard(str(seed),board):raise RuntimeError('Seed save failed')
    manager=p.GetSettingsManager();pro=seed.with_suffix('.kicad_pro')
    if not manager.LoadProject(str(pro)):raise RuntimeError('Project load failed')
    board.SetProject(manager.GetProject(str(pro)));board.BuildConnectivity()
    original=snapshot(board)
    dsn=out/'complete.dsn'
    if not p.ExportSpecctraDSN(board,str(dsn)):raise RuntimeError('DSN export failed')
    raw=dsn.read_text(encoding='utf-8')
    match=re.search(r'(\(class LOGIC\s+)(.*?)(\s+\(circuit)',raw,re.S)
    if not match or len(re.findall(r'(?<!\S)STATUS_LED(?!\S)',match.group(2)))!=1:raise ValueError('Expected one STATUS_LED LOGIC assignment')
    body=re.sub(r'(?<!\S)STATUS_LED(?!\S)','',match.group(2))
    routed_dsn=raw[:match.start(2)]+body+raw[match.end(2):]
    marker='  )\n  (wiring'
    if routed_dsn.count(marker)!=1:raise ValueError('Ambiguous network section')
    routed_dsn=routed_dsn.replace(marker,'    (class E16_AUTO_A0 STATUS_LED\n      (circuit (use_layer F.Cu) (use_via "Via[0-3]_600:300_um"))\n      (rule (width 200) (clearance 200))\n    )\n'+marker)
    # Exported existing copper must be immutable to the external router.
    routed_dsn=routed_dsn.replace('(type normal)','(type protect)')
    configured=out/'allowlisted.dsn';configured.write_text(routed_dsn,encoding='utf-8')
    classes=re.findall(r'\(class ([^\s()]+)',routed_dsn)
    ignore=[c for c in classes if c!='E16_AUTO_A0']
    if len(ignore)!=18 or len(re.findall(r'^    \(net ',raw,re.M))!=145 or len(re.findall(r'^    \(net ',routed_dsn,re.M))!=145:raise ValueError('Unexpected class/net coverage')
    ses=out/'result.ses';profile=out/'profile';profile.mkdir()
    command=[str(Path(a.java).resolve()),'-Djava.awt.headless='+str(not a.gui).lower(),'-jar',str(Path(a.jar).resolve()),'-de',str(configured),'-do',str(ses),
             '--router.ignore_net_classes='+','.join(ignore),'-mp','1','-mt','1','-l','en','-da','--gui.enabled='+str(a.gui).lower(),'--gui.exit_when_finished=true','--gui.dialog_confirmation_timeout=1','--api_server.enabled=false',
             '--router.optimizer.enabled=false','--router.fanout.enabled=false','--router.allowed_via_types=false','--router.strict_drc=true',
             '--router.layers.routable=true,false,false,false','--user_data_path='+str(profile)]
    start=time.monotonic();timed_out=False
    try:
        run=subprocess.run(command,capture_output=True,timeout=120,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        code=run.returncode;stdout=run.stdout;stderr=run.stderr
    except subprocess.TimeoutExpired as error:
        timed_out=True;code=None;stdout=error.stdout or b'';stderr=error.stderr or b''
    (out/'router.stdout.log').write_bytes(stdout);(out/'router.stderr.log').write_bytes(stderr)
    report={'kind':'non-adoptable tool integration probe','allowedNets':['STATUS_LED'],'ignoredClasses':ignore,'sourceSha256':before,'seedSha256':sha(seed),
            'completeDsnSha256':sha(dsn),'configuredDsnSha256':sha(configured),'java':a.java,'jarSha256':sha(a.jar),'command':command,
            'actualExitCode':code,'timedOut':timed_out,'seconds':round(time.monotonic()-start,3),'adopted':False,
            'reason':'P/R/plane gates not passed; use only as routing-tool evidence','protectedClockSegments':len(original['tracks']),
            'sourceUnchanged':sha(source)==before,'sesPresent':ses.is_file()}
    if code==0 and not timed_out and ses.is_file():
        # Import into the exact seed, never an original or GUI document.
        if not p.ImportSpecctraSES(board,str(ses)):raise RuntimeError('SES import failed')
        final=snapshot(board)
        old=set(original['tracks']);new=set(final['tracks']);added=new-old;missing=old-new
        report.update(footprintsUnchanged=original['footprints']==final['footprints'],drawingsUnchanged=original['drawings']==final['drawings'],
                      zonesUnchanged=original['zones']==final['zones'],missingProtectedCopper=list(missing),addedCopper=list(added),
                      changedNets=sorted({t[0] for t in added|missing}),sesSha256=sha(ses))
        report['allowlistAndProtectionPass']=not missing and report['footprintsUnchanged'] and report['drawingsUnchanged'] and report['zonesUnchanged'] and all(t[0]=='STATUS_LED' for t in added)
        led=[t for t in board.GetTracks() if t.GetNetname()=='STATUS_LED']
        report['led']={'segments':sum(not isinstance(t,p.PCB_VIA) for t in led),'vias':sum(isinstance(t,p.PCB_VIA) for t in led),
                       'lengthMm':sum(p.ToMM(t.GetLength()) for t in led if not isinstance(t,p.PCB_VIA)),
                       'layers':sorted({board.GetLayerName(t.GetLayer()) for t in led}),
                       'widthsMm':sorted({p.ToMM(t.GetWidth()) for t in led if not isinstance(t,p.PCB_VIA)})}
        result=project/'routed-probe.kicad_pcb'
        if not p.SaveBoard(str(result),board):raise RuntimeError('Result save failed')
        report['outputSha256']=sha(result)
        # Separate basename needs a matching project/schematic for native parity.
        shutil.copy2(result,out/'routed-probe.kicad_pcb')
    (out/'probe.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
    timer.cancel();print(json.dumps({k:v for k,v in report.items() if k not in ('command','addedCopper','ignoredClasses')}))


if __name__=='__main__':main()
