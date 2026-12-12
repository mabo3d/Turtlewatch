import math
import pytest
from scipy.integrate import quad
from fastapi.testclient import TestClient
from turtlewatch.main import create_app
from turtlewatch.physiology import run

def test_equilibrium():
    for p in run('equilibrium')['points']:
        assert p['ft4']==pytest.approx(15,abs=1e-9)
        assert p['ft3']==pytest.approx(4,abs=1e-9)

def test_independent_analytic_and_quadrature():
    # Independent solution: analytical T4, convolution integral for T3.
    a=1.1e-6*86400; b=8e-6*86400
    f=lambda t: 7.5+7.5*math.exp(-a*t)
    g=lambda t: (f(t)/(500000+f(t)))/(15/(500000+15))
    for p in run('half_capacity')['points']:
        t=p['day']; expected=4*math.exp(-b*t)+4*b*quad(lambda s:math.exp(-b*(t-s))*g(s),0,t,epsabs=1e-11)[0]
        assert p['ft4']==pytest.approx(f(t),abs=1e-8)
        assert p['ft3']==pytest.approx(expected,abs=1e-8)

def test_api(tmp_path):
    with TestClient(create_app(tmp_path/'test.db')) as c:
        url='/api/v1/research/physiology-fixture'
        r=c.post(url,json={'synthetic':True,'scenario':'half_capacity'})
        assert r.status_code==200 and r.json()['forecast'] is None and not r.json()['clinical_ready']
        assert c.get('/api/v1/research/status').json()['forecast'] is None
        for body in [{'synthetic':False},{'synthetic':True,'scenario':'personal'},{'synthetic':True,'dose':50},{'synthetic':'true'}]:
            assert c.post(url,json=body).status_code==422
