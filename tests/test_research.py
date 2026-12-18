import pytest
from fastapi.testclient import TestClient
from turtlewatch.main import create_app
from turtlewatch.research import Fit,fit
from turtlewatch.db import connection,migrate

def data():
 return {'synthetic':True,'train':[{'hour':i,'x':i,'y':2*i+1} for i in range(5)],'holdout':[{'hour':i,'x':i,'y':2*i+1} for i in range(5,7)]}

def test_exact():
 r=fit(Fit(**data()));assert r['parameters']=={'intercept':1,'slope':2};assert r['holdout_rmse']==0;assert r['forecast'] is None

def test_independent():
 d=data();d['train'][2]['y']+=1;r=fit(Fit(**d));# independent normal equations for x=0..4, sum y=26, sum xy=72
 assert r['parameters']['slope']==pytest.approx((5*72-10*26)/(5*30-100));assert r['residual_sd']>0;assert r['holdout'][0]['prediction_standard_error']>0

@pytest.mark.parametrize('case',['real','rank','overlap'])
def test_reject(case):
 d=data()
 if case=='real':d['synthetic']=False
 if case=='rank':
  for p in d['train']:p['x']=1
 if case=='overlap':d['holdout'][0]['hour']=4
 with pytest.raises(ValueError):fit(Fit(**d))

def test_persist(tmp_path):
 p=tmp_path/'x.db'
 with TestClient(create_app(p)) as c:
  assert c.get('/api/v1/research/status').json()['forecast'] is None
  body={'synthetic':True,'duration':24,'step':1,'half_life':12,'effect_tau':6,'delay':0,'pulses':[{'hour':0,'amount':1}]}
  rid=c.post('/api/v1/research/learning-runs',json=body).json()['id'];r=c.get('/api/v1/research/learning-runs/'+rid).json();assert r['payload']['result']['forecast'] is None;assert len(r['payload']['evidence_context_not_parameters'])==84;assert {(f['id'],f['revision'],f['source_id'],f['source_revision']) for f in r['payload']['evidence_context_not_parameters']}=={(f['id'],f['revision'],f['source_id'],f['source_revision']) for f in c.get('/api/v1/knowledge/facts?history=true').json()}
 with connection(p) as db:
  with pytest.raises(Exception):db.execute('DELETE FROM research_run')
 with TestClient(create_app(p)) as c:assert c.get('/api/v1/research/learning-runs/'+rid).status_code==200

def test_migration(tmp_path):
 p=tmp_path/'x.db';migrate(p)
 with connection(p) as db:db.execute('DROP TABLE planning_revision');db.execute('DROP TABLE research_run');db.execute('PRAGMA user_version=5');db.execute('UPDATE settings SET language_level=3')
 migrate(p);migrate(p)
 with connection(p) as db:assert db.execute('PRAGMA user_version').fetchone()[0]==8;assert db.execute('SELECT language_level FROM settings').fetchone()[0]==3

def test_context(tmp_path):
 with TestClient(create_app(tmp_path/'x.db')) as c:
  rid=c.post('/api/v1/health/records',json={'synthetic':True,'label':'TEST-RESEARCH'}).json()['id'];sid=c.post('/api/v1/simulator/workspaces',json={'synthetic':True,'label':'TEST-RESEARCH','baseline_id':rid}).json()['id'];r=c.get(f'/api/v1/research/workspaces/{sid}/0/context');assert r.status_code==200;assert r.json()['forecast'] is None
