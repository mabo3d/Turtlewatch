import math
import pytest
from fastapi.testclient import TestClient
from turtlewatch.main import create_app
from turtlewatch.timeline import Learning,simulate

def base(**kwargs):
 return dict(synthetic=True,duration=24,step=1,half_life=4,effect_tau=3,delay=0,initial=0,pulses=[{'hour':0,'amount':1}])|kwargs

def test_decay():
 p=simulate(Learning(**base()))['points'];assert p[4]['state']==pytest.approx(.5);assert p[8]['state']==pytest.approx(.25)
def test_delay():
 p=simulate(Learning(**base(delay=2.5)))['points'];assert next(x for x in p if x['hour']==2.5)['state']==1;assert p[2]['state']==0
@pytest.mark.parametrize('tau',[3,4/math.log(2),10])
def test_independent_integral(tau):
 p=simulate(Learning(**base(effect_tau=tau)))['points'][-1];n=24000;dt=24/n
 expected=sum(math.exp(-math.log(2)/4*(i+.5)*dt)*math.exp(-(24-(i+.5)*dt)/tau)/tau*dt for i in range(n))
 assert p['response']==pytest.approx(expected,rel=1e-7)
def test_superposition():
 p=simulate(Learning(**base(pulses=[{'hour':0,'amount':2},{'hour':4,'amount':3}])))['points'];assert p[4]['state']==pytest.approx(4);assert p[8]['state']==pytest.approx(2)
def test_grid_invariance():
 a=simulate(Learning(**base(step=1)))['points'][-1];b=simulate(Learning(**base(step=.37)))['points'][-1];assert a['state']==pytest.approx(b['state']);assert a['response']==pytest.approx(b['response'])
@pytest.mark.parametrize('change',[{'synthetic':False},{'step':.00001},{'pulses':[{'hour':25,'amount':1}]},{'half_life':0},{'speed':2}])
def test_invalid(tmp_path,change):
 with TestClient(create_app(tmp_path/'test.db')) as c:assert c.post('/api/v1/timeline/learn',json=base(**change)).status_code==422

def test_api(tmp_path):
 with TestClient(create_app(tmp_path/'test.db')) as c:
  r=c.post('/api/v1/timeline/learn',json=base()).json();assert r['forecast'] is None and not r['clinical_ready'];assert c.get('/static/timeline.js').status_code==200;assert 'id="tl-play"' in c.get('/').text
  record=c.post('/api/v1/health/records',json={'synthetic':True,'label':'TEST-TIME'}).json()['id'];w=c.post('/api/v1/simulator/workspaces',json={'synthetic':True,'label':'TEST-TIME','baseline_id':record}).json()['id'];url=f'/api/v1/simulator/workspaces/{w}'
  body={'synthetic':True,'expected_revision':0,'optimizer':{'synthetic':True,'ingredient_id':'t4','choices':[{'product_id':'henning50','denominator':2}],'target':'175','period':'week'}}
  assert c.post(url+'/save',json=body).status_code==200
  before=c.get(url).json();e=c.get(f'/api/v1/timeline/workspaces/{w}/1/events').json();assert len(e['variants'][0]['events'])==7;assert e['variants'][0]['events'][-1]['hour']==144;assert len(e['evidence_revisions'])==51;assert {(f['id'],f['revision'],f['source_id'],f['source_revision']) for f in e['evidence_revisions']}=={(f['id'],f['revision'],f['source_id'],f['source_revision']) for f in c.get('/api/v1/knowledge/facts?history=true').json()};assert e['forecast'] is None;assert c.get(url).json()==before;assert c.get(f'/api/v1/timeline/workspaces/{w}/0/events').json()['variants']==[]
