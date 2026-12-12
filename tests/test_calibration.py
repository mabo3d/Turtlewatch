import numpy as np
import pytest
from fastapi.testclient import TestClient
from turtlewatch.main import create_app
from turtlewatch.calibration import periodic, trajectory, calibrate
from turtlewatch.systemic import INITIAL, rhs


def test_periodic_independent_solver():
    p=periodic();assert p['converged']
    y=np.array(list(p['states'].values())+[0.]*9)
    z=trajectory(y,(1.,1.),[24.],method='Radau')[-1]
    scale=np.maximum(abs(np.array(INITIAL)),1e-6)
    assert np.max(abs(z[:19]-y[:19])/scale)<1e-7
    assert not p['clinical_ready'] and p['forecast'] is None


def test_scaled_flux_balance():
    y=np.array(INITIAL+(0.,)*9);base=rhs(0,y);z=rhs(0,y,(.8,.7))
    assert z[19]==pytest.approx(.8*base[19]);assert z[20]==pytest.approx(.7*base[20])
    assert sum(z[i] for i in [0,1,2,9,10])==pytest.approx(z[19]-z[21]-z[22]-z[24],abs=1e-14)
    assert sum(z[i] for i in [3,4,5,11,12])==pytest.approx(z[20]+z[21]-z[23]-z[25],abs=1e-14)


def test_physiological_fit():
    r=calibrate();assert r['estimated']==pytest.approx(r['truth'],abs=1e-7)
    assert r['local_rank']==2 and r['condition']<10
    assert max(r['train_hours'])<min(r['holdout_hours'])
    assert r['holdout_max_abs_error']<1e-7
    assert r['uncertainty'] is None and r['forecast'] is None


def test_reject_individual_inputs(tmp_path):
    with TestClient(create_app(tmp_path/'x.db')) as c:
        url='/api/v1/research/physiological-calibration'
        for b in [{'synthetic':False,'task':'periodic'},{'synthetic':True,'task':'calibration','dose':1},{'synthetic':'true','task':'periodic'}]:
            assert c.post(url,json=b).status_code==422
