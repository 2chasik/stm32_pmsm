"""Independent fail-closed audit of a completed E16 allowlisted routing probe."""
import argparse,collections,hashlib,json,re
from pathlib import Path
ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--evidence',required=True);ap.add_argument('--probe',required=True,choices=['router-probe06-gui'])
a=ap.parse_args();ev=Path(a.evidence);probe=ev/a.probe
seed=probe/'project/stm32G474.kicad_pcb';final=probe/'copper-only/stm32G474.kicad_pcb'
def tokenize(path):return re.findall(r'"(?:\\.|[^"\\])*"|[()]|[^\s()]+',path.read_text(encoding='utf-8'))
def nodes(tokens):
 depth=0;start=None;result=[]
 for i,t in enumerate(tokens):
  if t=='(':
   depth+=1
   if depth==2:start=i
  elif t==')':
   if depth==2:result.append(tuple(tokens[start:i+1]))
   depth-=1
 if depth:raise ValueError('Unbalanced board')
 return result
old=nodes(tokenize(seed));new=nodes(tokenize(final))
noncopper=lambda rows:[x for x in rows if x[1] not in ('segment','via','arc')]
tracks=lambda rows:collections.Counter(x for x in rows if x[1] in ('segment','via','arc'))
record=json.loads((probe/'copper-only-import.json').read_text())
drc=json.loads((ev/'probe06-routed-drc.json').read_text(encoding='utf-8-sig'))
delta=json.loads((ev/'probe06-drc-delta.json').read_text())
clock_and_led=re.compile(r'\[(STATUS_LED|OSC_IN|OSC_OUT|OSC_MCU_OUT)\]')
open_routes=[v for v in drc['unconnected_items'] if clock_and_led.search(' '.join(q['description'] for q in v.get('items',[])))]
checks={'allNonCopperNativeTokensPreserved':noncopper(old)==noncopper(new),
 'allExistingCopperTokensPreserved':not bool(tracks(old)-tracks(new)),
 'addedExactlySixSegments':sum((tracks(new)-tracks(old)).values())==6,
 'footprintsAndPadsPreserved':record['copperOnlyFootprintsPreserved'],
 'protectedTrackGeometryPreserved':record['copperOnlyProtectedTracksPreserved'],
 'nativeDrcAddedZero':delta['noNewViolations'],
 'nativeParityZero':len(drc['schematic_parity'])==0,
 'clockAndLedNoUnconnectedItems':not open_routes,
 'A0LengthAndVias':record['lengthMm']<=40 and record['vias']==0}
report={'checks':checks,'toolIntegrationPassed':all(checks.values()),'pcbPlacementPassed':False,'pcbRoutingPassed':False,
 'sourceSha256':hashlib.sha256(seed.read_bytes()).hexdigest(),'finalSha256':hashlib.sha256(final.read_bytes()).hexdigest(),
 'remainingDrc':len(drc['violations']),'remainingUnconnected':len(drc['unconnected_items']),
 'limitations':['HSE signal branches only; load-cap grounds and reference plane unfinished','P/R gates open; A0 integration test is not adoption of the board or A1-A4 authorization']}
(ev/'route-probe-audit.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
print(json.dumps(report))
if not report['toolIntegrationPassed']:raise SystemExit(1)
