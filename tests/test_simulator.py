import pytest
from fastapi.testclient import TestClient
from turtlewatch.main import create_app
from turtlewatch.db import connection,migrate

@pytest.fixture
def setup(tmp_path):
 p=tmp_path/'test.sqlite3'
 with TestClient(create_app(p)) as c:
  record=c.post('/api/v1/health/records',json={'synthetic':True,'label':'TEST-AP08'}).json()['id']
  event={'synthetic':True,'effective_at':'2026-01-01T10:00:00Z','source':{'kind':'synthetic_manual','reference':'TEST-SOURCE'},'data':{'kind':'lab','analyte':'TEST-TSH','quantity':{'value':'2.5','unit':'mIU/L'}}}
  e=c.post(f'/api/v1/health/records/{record}/events',json=event).json()['id']
  w=c.post('/api/v1/simulator/workspaces',json={'synthetic':True,'label':'TEST-SIM','baseline_id':record}).json()
  yield c,p,record,e,w,event

def url(w):return '/api/v1/simulator/workspaces/'+w['id']
def body(e,rev=0,locked=False,value='3'):
 return {'synthetic':True,'expected_revision':rev,'labs':[{'event_id':e,'value':{'value':value,'unit':'mIU/L'},'locked':locked}]}
def test_original_isolated(setup):
 c,p,r,e,w,event=setup
 assert c.post(url(w)+'/save',json=body(e)).status_code==200
 assert c.get(f'/api/v1/health/records/{r}/events').json()[0]['data']['quantity']['value']=='2.5'
 event['data']['quantity']['value']='7';event['supersedes']=e
 assert c.post(f'/api/v1/health/records/{r}/events',json=event).status_code==201
 assert c.get(url(w)).json()['snapshot']['labs'][0]['payload']['quantity']['value']=='2.5'
def test_revision_restore(setup):
 c,p,r,e,w,event=setup
 assert c.post(url(w)+'/save',json=body(e)).json()['revision']==1
 assert c.post(url(w)+'/save',json=body(e)).status_code==409
 assert c.post(url(w)+'/restore',json={'synthetic':True,'expected_revision':1,'revision':0}).json()['revision']==2
 assert len(c.get(url(w)+'/revisions').json())==3
 assert not c.get(url(w)).json()['current']['payload']['labs']
def test_lock(setup):
 c,p,r,e,w,event=setup
 assert c.post(url(w)+'/save',json=body(e,locked=True)).status_code==200
 assert c.post(url(w)+'/save',json=body(e,1,value='5')).status_code==409
 assert c.post(url(w)+'/save',json=body(e,1)).status_code==200
 assert c.post(url(w)+'/save',json=body(e,2,value='5')).status_code==200
@pytest.mark.parametrize('change',['wrong_id','unit','duplicate','real'])
def test_invalid(setup,change):
 c,p,r,e,w,event=setup;b=body(e)
 if change=='wrong_id': b['labs'][0]['event_id']='invalid'
 if change=='unit': b['labs'][0]['value']['unit']='mg'
 if change=='duplicate': b['labs']*=2
 if change=='real': b['synthetic']=False
 assert c.post(url(w)+'/save',json=b).status_code==422
 assert c.get(url(w)).json()['current']['revision']==0

def test_optimizer(setup):
 c,p,r,e,w,event=setup;b=body(e);b['optimizer']={'synthetic':True,'ingredient_id':'t4','choices':[{'product_id':'henning50','denominator':2}], 'target':'175','period':'week'}
 result=c.post(url(w)+'/save',json=b);assert result.status_code==200,result.text
 assert result.json()['payload']['result']['clinical_ready'] is False
 assert result.json()['payload']['result']['variants'][0]['weekly']=='175'
 assert c.get('/api/v1/medications/records/'+r).json()['entries']==[]
def test_network(setup):
 c,*_=setup;net=c.get('/api/v1/simulator/network').json()
 assert net['forecast'] is None and not net['clinical_ready'] and not net['model_ready']
 assert len(net['edges'])==8
 assert all(not e['evidence']['model_release'] for e in net['edges'])
def test_migration(setup):
 c,p,*_=setup
 with connection(p) as db:
  db.execute('DROP TABLE planning_revision');db.execute('DROP TABLE research_run');db.execute('DROP TABLE sim_revision');db.execute('DROP TABLE sim_workspace');db.execute('PRAGMA user_version=4')
 migrate(p);migrate(p)
 with connection(p) as db:
  assert db.execute('PRAGMA user_version').fetchone()[0]==8
  assert db.execute('SELECT count(*) FROM knowledge_fact').fetchone()[0]==84
  assert not db.execute('PRAGMA foreign_key_check').fetchall()

def test_medication_lock(setup):
 c,p,r,e,w,event=setup;b=body(e);b['medication_locked']=True
 assert c.post(url(w)+'/save',json=b).status_code==200
 b['expected_revision']=1;b['optimizer']={'synthetic':True,'ingredient_id':'t4','choices':[{'product_id':'henning50','denominator':2}], 'target':'175'}
 assert c.post(url(w)+'/save',json=b).status_code==409
 assert c.post(url(w)+'/restore',json={'synthetic':True,'expected_revision':1,'revision':0}).status_code==409

def test_workspace_rejects_sim_baseline(setup):
 c,p,r,e,w,event=setup
 sim=c.post('/api/v1/health/simulations',json={'synthetic':True,'label':'TEST-OLD','baseline_id':r}).json()['id']
 assert c.post('/api/v1/simulator/workspaces',json={'synthetic':True,'label':'TEST-BAD','baseline_id':sim}).status_code==404

def test_assets(setup):
 c,*_=setup
 assert 'id="sim-toggle"' in c.get('/').text
 assert c.get('/static/simulator.js').status_code==200
 assert c.get('/api/v1/status').json()['forecast_ready'] is False

def test_rebased_client_keeps_server_revision_fence_and_immutable_original(setup):
 c,p,r,e,w,event=setup
 # Two independent artificial inputs: the server changes the existing laboratory
 # edit and the rebase client changes another input in the medication group.
 assert c.post(url(w)+'/save',json=body(e,locked=True,value='3.125')).status_code==200
 history=c.get(url(w)+'/revisions').json()
 assert [x['revision'] for x in history]==[1,0]
 assert history[1]['payload']['labs']==[]
 rebased=body(e,rev=1,locked=True,value='3.125')
 rebased['optimizer']={'synthetic':True,'ingredient_id':'t4','choices':[{'product_id':'henning50','denominator':2}], 'target':'175.125','period':'week'}
 bad=body(e,rev=1,locked=False,value='3.126')|{'optimizer':rebased['optimizer']}
 assert c.post(url(w)+'/save',json=bad).status_code==409
 result=c.post(url(w)+'/save',json=rebased)
 assert result.status_code==200,result.text
 assert result.json()['payload']['labs']==rebased['labs']
 assert result.json()['payload']['optimizer']['target']=='175.125'
 assert result.json()['payload']['result']['clinical_ready'] is False
 assert c.post(url(w)+'/save',json=rebased).status_code==409
 assert c.get(url(w)).json()['snapshot']['labs'][0]['payload']['quantity']['value']=='2.5'
 assert c.get(url(w)+'/revisions').json()[1]['payload']==history[0]['payload']

def test_two_clients_same_workspace_conflict(tmp_path):
 p=tmp_path/'two-client.sqlite3'
 with TestClient(create_app(p)) as c1, TestClient(create_app(p)) as c2:
  record=c1.post('/api/v1/health/records',json={'synthetic':True,'label':'TEST-2CLIENT'}).json()['id']
  event={'synthetic':True,'effective_at':'2026-01-01T10:00:00Z','source':{'kind':'synthetic_manual','reference':'TEST-SOURCE'},'data':{'kind':'lab','analyte':'TEST-TSH','quantity':{'value':'2.5','unit':'mIU/L'}}}
  eid=c1.post(f'/api/v1/health/records/{record}/events',json=event).json()['id']
  w=c1.post('/api/v1/simulator/workspaces',json={'synthetic':True,'label':'TEST-SIM-2CLIENT','baseline_id':record}).json()
  draft=body(eid,rev=0,locked=False,value='3.125')
  assert c1.post(url(w)+'/save',json=draft).status_code==200
  assert c2.post(url(w)+'/save',json=draft).status_code==409
