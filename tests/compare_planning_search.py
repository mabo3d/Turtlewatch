"""Manual reproducible synthetic API comparison; not a medical benchmark.
Run from a checked-out revision with PYTHONPATH=. python tests/compare_planning_search.py.
"""
import json,tempfile,time
from pathlib import Path
from fastapi.testclient import TestClient
from turtlewatch.main import create_app
from turtlewatch.main import VERSION
base={'synthetic':True,'target':'175','ingredient_id':'t4','max_parts_per_day':1,'choices':[{'product_id':'henning50','denominator':2}]}
b={'synthetic':True,'events':[{'kind':'biotin','at':'2026-12-14T08:00:00+01:00'}],'monday':'2026-12-14','automatic_day_hours':[[7,8]]*7,'search_mode':'extended','optimizers':[base,base|{'target':'70','ingredient_id':'t3','choices':[{'product_id':'thybon20','denominator':2}]}]}
with tempfile.TemporaryDirectory() as d:
 p=Path(d)/'db';
 with TestClient(create_app(p)) as c:
  r=c.post('/api/v1/health/records',json={'synthetic':True,'label':'TEST-bench'}).json()['id'];s=c.post('/api/v1/health/simulations',json={'synthetic':True,'label':'TEST-bench','baseline_id':r}).json()['id'];
  start=time.perf_counter();a=c.post('/api/v1/planning/simulations/'+s+'/multi-variants',json=b);elapsed=time.perf_counter()-start
  v=a.json(); result={'version':VERSION,'http_status':a.status_code,'seconds':round(elapsed,3)}
  if a.status_code==200: result.update({k:v.get(k) for k in ('combined_candidates','combined_checked','combined_pruned','combined_tail_pruned','pattern_count','clinical_ready')});result['objectives']=[r['objectives'] for r in v['variants']]
  else:result['detail']=v.get('detail')
  print(json.dumps(result,ensure_ascii=False,indent=2))
