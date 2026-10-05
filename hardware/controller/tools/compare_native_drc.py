"""Compare native DRC item identities, positions and descriptions, not just counts."""
import argparse,collections,hashlib,json
from pathlib import Path
ap=argparse.ArgumentParser(description=__doc__)
for key in ('before','after','output'):ap.add_argument('--'+key,required=True)
a=ap.parse_args();before=Path(a.before);after=Path(a.after);out=Path(a.output)
if out.exists():raise ValueError('Fresh evidence required')
old=json.loads(before.read_text(encoding='utf-8-sig'));new=json.loads(after.read_text(encoding='utf-8-sig'))
def key(v):
 return json.dumps({'type':v.get('type'),'severity':v.get('severity'),'description':v.get('description'),
  'items':sorted(v.get('items',[]),key=lambda q:(q.get('uuid',''),json.dumps(q.get('pos',{}),sort_keys=True)))},sort_keys=True,ensure_ascii=False)
report={'beforeSha256':hashlib.sha256(before.read_bytes()).hexdigest(),'afterSha256':hashlib.sha256(after.read_bytes()).hexdigest(),'categories':{}}
for category in ('violations','unconnected_items','schematic_parity'):
 x=collections.Counter(map(key,old.get(category,[])));y=collections.Counter(map(key,new.get(category,[])))
 report['categories'][category]={'before':sum(x.values()),'after':sum(y.values()),
  'added':[json.loads(k) for k in (y-x).elements()],'removed':[json.loads(k) for k in (x-y).elements()]}
report['newDrcViolations']=len(report['categories']['violations']['added'])
report['noNewViolations']=report['newDrcViolations']==0
out.write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding='utf-8')
print(json.dumps({k:{'before':v['before'],'after':v['after'],'added':len(v['added']),'removed':len(v['removed'])} for k,v in report['categories'].items()}))
