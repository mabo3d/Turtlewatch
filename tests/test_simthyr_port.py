import math
import pytest
from turtlewatch.simthyr_port import run, Delay, pt1, INITIAL, GH, TRH, LS, FZ, F4, F3

def test_delay_and_filter():
    d=Delay(3,9)
    assert [d.step(i) for i in range(5)]==[9,9,9,0,1]
    assert pt1(2,.01,4)==pytest.approx(4-2/math.e)

def test_original_initial_units():
    p=run()['points'][0]
    assert p['tsh']==2
    assert p['ft4']==pytest.approx(1.3e4/776.87)
    assert p['ft3']==pytest.approx(3200/650.97)

def test_independent_scalar_reference():
    # Separate direct-index recurrence, using original equations, no port helper functions.
    for scenario,gt in [('standard',3.375e-12),('half_capacity',1.6875e-12)]:
        initial=[2.,4.,7e-5/776.87,8200e-9/650.97,130e-8/650.97]
        histories=[[v] for v in initial]; out=initial.copy()
        rows=run(scenario)['points']
        for i in range(1,865):
            z=out[3]/16001
            sec=GH*TRH/((47e-9+TRH)*(1+LS*z/(1e-10+z))*(1+100*out[1]/(50+out[1])))
            def advance(j,target,rate,n):
                histories[j].append(target+(histories[j][-1]-target)*math.exp(-100*rate))
                out[j]=histories[j][max(0,i-n)]
            advance(0,.4/2.3e-4*sec,2.3e-4,1)
            advance(1,2.6e5/140*sec,140,32)
            advance(2,.1/1.1e-6*gt*out[0]/(2.75+out[0]),1.1e-6,3)
            f4=out[2]/6901
            advance(3,1.3e5/8.3e-4*4.3e-15*f4/(1e-9+f4),8.3e-4,36)
            advance(4,.026/8e-6*2.8e-8*f4/(.5e-6+f4),8e-6,0)
            assert rows[i]['tsh']==pytest.approx(out[0],rel=1e-11)
            assert rows[i]['ft4']==pytest.approx(f4*1e12,rel=1e-11)
            assert rows[i]['ft3']==pytest.approx(out[4]/601*1e12,rel=1e-11)

def test_research_gate():
    from fastapi import FastAPI
    from fastapi.testclient import TestClient
    from turtlewatch.simthyr_port import router
    app=FastAPI();app.include_router(router());c=TestClient(app)
    url='/api/v1/research/simthyr-fixture'
    assert c.post(url,json={'synthetic':False}).status_code==422
    assert c.post(url,json={'synthetic':True,'dose':50}).status_code==422
    r=c.post(url,json={'synthetic':True}).json()
    assert r['clinical_ready'] is False and r['forecast'] is None
