"""Native in-memory geometry probes; never writes a CAD file."""
import ctypes, importlib.util, json
from pathlib import Path
ctypes.windll.kernel32.SetErrorMode(0x8003)
import pcbnew as p
modulepath=Path('C:/manipulator/hardware/controller/tools/audit_critical_layers.py')
spec=importlib.util.spec_from_file_location('critical',modulepath);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
source=Path('C:/manipulator/hardware/controller/verification/s2/candidate08/stm32G474.kicad_pcb');expected=m.sha256(source)
original_load=p.LoadBoard;b=original_load(str(source));checks=[]
p.LoadBoard=lambda _:b
def result():return m.audit(source,expected)
def verify(name,condition):
 assert condition,name
 checks.append({'name':name,'pass':True})
def track(net,layer,start,end):
 t=p.PCB_TRACK(b);t.SetNetCode(b.FindNet(net).GetNetCode());t.SetLayer(layer);t.SetStart(p.VECTOR2I(p.FromMM(start[0]),p.FromMM(start[1])));t.SetEnd(p.VECTOR2I(p.FromMM(end[0]),p.FromMM(end[1])));t.SetWidth(p.FromMM(.2));b.Add(t);return t
try:
 r=result();verify('Original inherited Q5.3 / C11 and Q6.2 / U1 PF0-PF1 conflicts detected without traces',not r['pass'] and len(r['frontHseTraces'])==0 and r['counts']['courtyardPadOverlaps']==1 and r['counts']['hsePadPadOverlaps']==4 and {v['target'].get('number') for v in r['padOverlaps'] if v['source']['reference']=='Q6'}=={'5','6'})
 for f in b.GetFootprints():
  for pad in f.Pads():
   if pad.GetNetname() in m.WATCHED_NETS:pad.SetNetCode(0)
 verify('No watched copper yields zero-overlap pass',result()['pass'])
 fs={f.GetReference():f for f in b.GetFootprints()};center=fs['Y1'].GetPosition();at=[p.ToMM(center.x),p.ToMM(center.y)]
 far=track('PHASE_U',p.B_Cu,[110,110],[111,110]);verify('Remote phase copper remains clear',result()['pass'])
 crossing=track('PHASE_U',p.B_Cu,[at[0]-.1,at[1]],[at[0]+.1,at[1]])
 r=result();verify('Back phase under front crystal fails',not r['pass'] and any(v['source']['uuid']==crossing.m_Uuid.AsString() and v['target'].get('reference')=='Y1' for v in r['routeOverlaps']))
 b.Remove(crossing)
 via=p.PCB_VIA(b);via.SetNetCode(b.FindNet('PHASE_U').GetNetCode());via.SetPosition(center);via.SetWidth(p.FromMM(.6));via.SetDrill(p.FromMM(.3));via.SetLayerPair(p.F_Cu,p.B_Cu);b.Add(via)
 r=result();vh=[v for v in r['routeOverlaps'] if v['source']['uuid']==via.m_Uuid.AsString() and v['target'].get('reference')=='Y1'];verify('Through via reports one target pair with all three other layers',len(vh)==1 and set(vh[0]['overlapLayers'])=={'B.Cu','In1.Cu','In2.Cu'})
 b.Remove(via)
 pf0=next(pad for pad in fs['U1'].Pads() if pad.GetNumber()=='5');pos=pf0.GetPosition();pt=[p.ToMM(pos.x),p.ToMM(pos.y)]
 padcross=track('PHASE_U',p.B_Cu,[pt[0]-.02,pt[1]],[pt[0]+.02,pt[1]])
 r=result();verify('Front U1 PF0 pad blocks back phase even with no HSE traces',not r['pass'] and not r['frontHseTraces'] and any(v['target']['kind']=='frontHsePad' and v['target']['number']=='5' for v in r['routeOverlaps']))
 b.Remove(padcross)
 hse=track('/OSC_IN',p.F_Cu,[110,105],[111,105]);noise=track('PHASE_W',p.In2_Cu,[110.5,104.5],[110.5,105.5]);r=result()
 verify('Existing front HSE trace crossing fails outside courtyards',not r['pass'] and r['counts']['courtyardRouteOverlaps']==0 and any(v['target']['kind']=='frontHseTrace' for v in r['routeOverlaps']))
 try:m.audit(source,'0'*64)
 except ValueError:checks.append({'name':'Wrong expected SHA rejected','pass':True})
 else:raise AssertionError('Wrong expected SHA accepted')
finally:p.LoadBoard=original_load
verify('All geometry mutations left source bytes unchanged',m.sha256(source)==expected)
output={'scope':'Synthetic native board objects mutated only in memory; no SaveBoard. This is tool regression evidence, not board approval.','qualified':False,'sourceSha256':expected,'scriptSha256':m.sha256(modulepath),'nativeVersion':p.Version(),'checks':checks,'pass':all(v['pass'] for v in checks)}
report=Path('C:/manipulator/_review/s3/rules/critical_layer_selftest_hse_pads.json')
with report.open('x',encoding='utf-8') as stream:json.dump(output,stream,indent=2)
print(json.dumps(output))
