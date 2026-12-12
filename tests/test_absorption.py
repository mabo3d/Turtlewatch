import pytest
from scipy.integrate import solve_ivp
from turtlewatch.absorption import impulse,run,Request
from turtlewatch.main import create_app
from fastapi.testclient import TestClient

@pytest.mark.parametrize('drug,d',[('t4',1.3),('t3',1.78)])
def test_independent_ode(drug,d):
    def rhs(t,y):
        p,g,a,e=y
        return [-d*p,d*p-(.88+.1056)*g,.88*g,.1056*g]
    times=[0,.25,1,2,6,24,72]
    sol=solve_ivp(rhs,(0,72),[1,0,0,0],t_eval=times,rtol=1e-11,atol=1e-13)
    for t,y in zip(times,sol.y.T):
        assert impulse(t,drug)==pytest.approx(y,abs=1e-10)
        assert sum(impulse(t,drug))==pytest.approx(1)
    assert impulse(72,drug)[2]==pytest.approx(.88/.9856)

def test_multiple_events():
    r=run(Request(synthetic=True,duration=48.,events=[{'hour':0.,'amount':2.,'ingredient':'t4'},{'hour':1.1,'amount':3.,'ingredient':'t4'},{'hour':2.,'amount':1.,'ingredient':'t3'}]))
    assert any(p['hour']==1.1 for p in r['points'])
    for p in r['points']:
        for drug in ('t4','t3'):
            assert abs(p[drug]['balance_error'])<1e-12
    assert r['points'][-1]['t4']['input']==5
    assert r['points'][-1]['t3']['input']==1

def test_api_and_plan(tmp_path):
    with TestClient(create_app(tmp_path/'x.db')) as c:
        url='/api/v1/research/oral-absorption'; b={'synthetic':True,'duration':24,'events':[]}
        assert c.post(url,json=b).json()['forecast'] is None
        for bad in [{'synthetic':False},{'speed':2},{'duration':0},{'events':[{'hour':25,'amount':1,'ingredient':'t4'}]}]:assert c.post(url,json=b|bad).status_code==422
        rid=c.post('/api/v1/health/records',json={'synthetic':True,'label':'TEST-PK'}).json()['id']
        sid=c.post('/api/v1/simulator/workspaces',json={'synthetic':True,'label':'TEST-PK','baseline_id':rid}).json()['id']
        w='/api/v1/simulator/workspaces/'+sid
        assert c.post(w+'/save',json={'synthetic':True,'expected_revision':0,'optimizer':{'synthetic':True,'ingredient_id':'t4','choices':[{'product_id':'henning50','denominator':2}],'target':'175','period':'week'}}).status_code==200
        before=c.get(w).json();res=c.post(url+'/'+sid+'/1',json={'synthetic':True,'variant':0});assert res.status_code==200,res.text
        assert res.json()['points'][-1]['t4']['input']==175
        assert c.get(w).json()==before
        assert c.post(url+'/'+sid+'/0',json={'synthetic':True,'variant':0}).status_code==422
        assert 'pk-chart' in c.get('/').text
