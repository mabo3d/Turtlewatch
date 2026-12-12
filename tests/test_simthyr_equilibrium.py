import math
import pytest
from fastapi.testclient import TestClient
from turtlewatch.main import create_app
from turtlewatch.simthyr_equilibrium import equilibrium,run,Request
from turtlewatch.simthyr_port import GAINS

@pytest.mark.parametrize('capacity',[1.0,.5])
def test_cubic_and_independent_balance(capacity):
    y,d=equilibrium(capacity)
    a,b,c,e=d['coefficients'];t=y[0]
    assert abs(((a*t+b)*t+c)*t+e)<1e-10
    assert d['positive_cubic_root']==pytest.approx(t,rel=1e-10)
    assert abs(d['balance_residual'])<1e-10
    assert y[1]/t==pytest.approx((2.6e5/140)/(.4/2.3e-4))
    assert y[2]==pytest.approx(.1/1.1e-6*3.375e-12*capacity*t/(2.75+t),rel=1e-12,abs=0)

def test_stationarity_90_days():
    rows=run(Request(synthetic=True,days=90))['points'];assert len(rows)==2161
    for p in rows:
        for k in ['tsh','ft4','ft3','local_tsh','central_t3']:assert p[k]==pytest.approx(rows[0][k],rel=1e-10)

def test_capacity_convergence():
    rows=run(Request(synthetic=True,capacity=.5,days=90))['points'];y,_=equilibrium(.5)
    assert rows[-1]['tsh']==pytest.approx(y[0],rel=2e-5)
    assert rows[-1]['ft4']==pytest.approx(y[2]/6901*1e12,rel=2e-5)
    assert rows[-1]['ft3']==pytest.approx(y[4]/601*1e12,rel=2e-5)

def test_circadian():
    rows=run(Request(synthetic=True,circadian=True,days=7))['points']
    assert rows[5]['trh']==pytest.approx(6900*1.6)
    assert rows[17]['trh']==pytest.approx(6900*.4)
    assert rows[5]['trh']==pytest.approx(rows[29]['trh'])
    assert max(p['tsh'] for p in rows)>min(p['tsh'] for p in rows)
    assert all(math.isfinite(p['ft4']) and p['ft4']>0 for p in rows)

def test_persistence_and_gate(tmp_path):
    with TestClient(create_app(tmp_path/'x.db')) as c:
        url='/api/v1/research/simthyr-equilibrium';base={'synthetic':True,'days':1}
        for bad in [{'synthetic':False},{'dose':50},{'capacity':.7},{'workspace_id':'x'}]:assert c.post(url,json=base|bad).status_code==422
        assert c.post(url,json=base|{'workspace_id':'missing','revision':0}).status_code==404
        rid=c.post('/api/v1/health/records',json={'synthetic':True,'label':'TEST-ST'}).json()['id'];w=c.post('/api/v1/simulator/workspaces',json={'synthetic':True,'label':'TEST-ST','baseline_id':rid}).json();sid=w['id']
        b=base|{'workspace_id':sid,'revision':0};r=c.post(url,json=b).json();assert r['forecast'] is None and not r['clinical_ready'];assert len(r['points'])==25
        saved=c.post('/api/v1/research/simthyr-runs',json=b);assert saved.status_code==201
        runid=saved.json()['id'];assert c.get(f'/api/v1/research/simthyr-runs/{sid}/0').json()[0]['id']==runid
        assert c.get('/api/v1/research/learning-runs/'+runid).json()['payload']['result']==r
        assert c.get('/api/v1/simulator/workspaces/'+sid).json()==w
        assert 'st-chart' in c.get('/').text
