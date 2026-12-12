import math
import numpy as np
import pytest
from fastapi.testclient import TestClient
from turtlewatch.main import create_app
from turtlewatch.nonlinear import Request,fit,prediction,sensitivity

def data(noise=0):
    return {'synthetic':True,'train':[{'time':i/2,'value':1+3*math.exp(-.4*i/2)+noise*(-1)**i} for i in range(12)],'holdout':[{'time':i/2,'value':1+3*math.exp(-.4*i/2)} for i in range(12,16)]}

def test_exact():
    r=fit(Request(**data()));assert list(r['parameters'].values())==pytest.approx([1,3,.4],abs=1e-8);assert r['holdout_rmse']<1e-8;assert r['forecast'] is None

def test_jacobian_independent():
    p=np.array([1.,3.,.4]);x=np.arange(6.);h=1e-6
    numerical=np.column_stack([(prediction(p+h*e,x)-prediction(p-h*e,x))/(2*h) for e in np.eye(3)])
    assert np.allclose(numerical,sensitivity(p,x),atol=1e-8)

def test_holdout_isolation():
    d=data(.03);r=fit(Request(**d));d['holdout'][0]['value']+=2;s=fit(Request(**d));assert r['parameters']==s['parameters'];assert r['holdout_rmse']!=s['holdout_rmse'];assert r['covariance'] is not None

@pytest.mark.parametrize('case',['real','overlap','constant'])
def test_reject(case):
    d=data()
    if case=='real':d['synthetic']=False
    if case=='overlap':d['holdout'][0]['time']=d['train'][-1]['time']
    if case=='constant':
        for p in d['train']:p['value']=1
    with pytest.raises(ValueError):fit(Request(**d))

def test_api(tmp_path):
    with TestClient(create_app(tmp_path/'a.db')) as c:
        r=c.post('/api/v1/research/nonlinear-benchmark',json=data());assert r.status_code==200;assert not r.json()['clinical_ready'];assert c.get('/api/v1/research/status').json()['forecast'] is None

def test_independent_grid():
    d=data(.03);r=fit(Request(**d));x=np.array([p['time'] for p in d['train']]);y=np.array([p['value'] for p in d['train']]);p=list(r['parameters'].values());sse=np.sum((prediction(p,x)-y)**2)
    # independent variable projection: solve the two linear coefficients at fixed rates
    grid=[]
    for k in np.linspace(.1,1,1001):
        A=np.column_stack((np.ones_like(x),np.exp(-k*x)));ab=np.linalg.lstsq(A,y,rcond=None)[0];grid.append(np.sum((A@ab-y)**2))
    assert sse<=min(grid)+1e-10
