import math
import numpy as np
import pytest
from fastapi.testclient import TestClient
from scipy.integrate import solve_ivp
import sqlite3
from turtlewatch.main import create_app
from turtlewatch.systemic import INITIAL, Request, run, rhs, free_amounts, PARAMETERS, combined_mass_balance


def reference_rhs(t,q):
    # Independently expanded net component equations, not the production flux helper.
    f4=(.000289+.000214*q[0]+.000128*q[0]**2-8.83e-6*q[0]**3)*q[0]
    f3=(.00395+.00185*q[0]+.00061*q[0]**2-.000505*q[0]**3)*q[3]
    cf=.00998996*q[1]/(2.85+q[1]);cs=6.63e-4*q[2]/(95+q[2])+.00074619*q[2]/(.075+q[2])
    g=(1+(2.37/(581*np.exp(-q[8]))-1)/(1+np.exp(10*q[8]-55)))
    src=(1166+581*g*np.sin(np.pi*t/12+3.71))*np.exp(-q[8]);degr=.53+.037/(23+q[6])
    brain=(.118+.59/(1+np.exp(2*q[7]-7)))*q[0]/.29+.118*q[3]/.006-.037*q[7]
    lag=(.0034+2*q[7]**11/(5**11+q[7]**11))*(q[7]-q[8])
    return np.array([.00174155*q[18]+.868*q[1]+.108*q[2]-2087*f4+.88*q[10],
        1503*f4-(.868+.0189)*q[1]-cf,584*f4-.108*q[2]-cs,
        .00033572*q[18]+5.37*q[4]+.0689*q[5]-2170*f3+.88*q[12],
        2043*f3+cf-(5.37+.207)*q[4],127*f3+cs-.0689*q[5],src-degr*q[6],brain,lag,
        -1.3*q[9],1.3*q[9]-.9856*q[10],-1.78*q[11],1.78*q[11]-.9856*q[12],
        .625*(q[6]-q[13]),*(-.625*np.diff(q[13:19]))])


def test_independent_derivative_molar_balance():
    # Check all 19 equations and the balance at several artificial positive states.
    for scale in [.8,1.,1.2]:
        y=np.array(INITIAL+(0.,)*9)*scale;y[9]=.001;y[10]=.002;y[11]=.003;y[12]=.004
        d=rhs(3.,y);q=y[:19]
        f4=(.000289+.000214*q[0]+.000128*q[0]**2-8.83e-6*q[0]**3)*q[0]
        f3=(.00395+.00185*q[0]+.00061*q[0]**2-.000505*q[0]**3)*q[3]
        cf=.00998996*q[1]/(2.85+q[1]);cs=6.63e-4*q[2]/(95+q[2])+.00074619*q[2]/(.075+q[2])
        assert d[:19]==pytest.approx(reference_rhs(3.,q),abs=1e-14)
        assert sum(d[i] for i in [0,1,2,9,10])==pytest.approx(d[19]-d[21]-d[22]-d[24],abs=1e-14)
        assert sum(d[i] for i in [3,4,5,11,12])==pytest.approx(d[20]+d[21]-d[23]-d[25],abs=1e-14)
        assert d[21]==pytest.approx(cf+cs)
        assert free_amounts(y)==pytest.approx((f4,f3))


def test_scalar_flux_path_matches_numpy_scalar_path():
    # The fast path must not alter any of the 28 derivatives or mutate its input.
    # Fixed artificial values only; independent equation and solver tests remain.
    rng=np.random.default_rng(108)
    for _ in range(500):
        y=np.array(INITIAL+(0.,)*9)*rng.uniform(.8,1.2,28)
        y[9:13]=rng.uniform(0.,.01,4)
        factors=rng.uniform(.5,1.,2);hour=rng.uniform(0.,336.)
        before=y.copy()
        fast=rhs(hour,y,factors)
        reference=rhs(hour,tuple(y),factors)
        assert fast.dtype==np.float64 and fast.shape==(28,)
        np.testing.assert_array_equal(fast,reference)
        np.testing.assert_array_equal(y,before)


@pytest.mark.parametrize('scenario',['baseline','unit_t4','unit_t3','unit_both'])
def test_two_solvers_and_oral(scenario):
    body=Request(synthetic=True,scenario=scenario,duration=24)
    a=run(body);b=run(body,method='Radau')
    initial=np.array(INITIAL);initial[9]+=1/777 if scenario in ('unit_t4','unit_both') else 0;initial[11]+=1/651 if scenario in ('unit_t3','unit_both') else 0
    ref=solve_ivp(reference_rhs,(0,24),initial,t_eval=[p['hour'] for p in a['points']],method='Radau',rtol=1e-11,atol=1e-13,max_step=.05)
    assert ref.success
    assert len(a['points'])==97
    for p,q in zip(a['points'],ref.y.T):
        assert list(p['states'].values())==pytest.approx(q,rel=1e-7,abs=1e-9)
    for p,q in zip(a['points'],b['points']):
        assert p['hour']==q['hour']
        assert list(p['states'].values())==pytest.approx(list(q['states'].values()),rel=1e-7,abs=1e-9)
        assert list(p['ledger_umol'].values())==pytest.approx(list(q['ledger_umol'].values()),abs=1e-8)
    assert a['diagnostics']['max_balance_error_umol']<1e-10
    assert a['diagnostics']['max_oral_difference_ug']<1e-7
    assert a['diagnostics']['max_combined_active_hormone_mass_error_ug']<1e-7
    assert a['forecast'] is None and not a['clinical_ready']


def test_long_mixed_conservation():
    r=run(Request(synthetic=True,scenario='unit_both',duration=336))
    assert len(r['points'])==1345
    assert r['diagnostics']['max_balance_error_umol']<1e-10
    for p in r['points']:
        assert all(math.isfinite(v) and v>=-1e-10 for v in p['states'].values())
    assert r['diagnostics']['max_combined_active_hormone_mass_error_ug']<1e-7
    end=r['points'][-1]['ledger_umol']
    assert end['absorbed_t4']*777==pytest.approx(.88/.9856,abs=1e-8)
    assert end['absorbed_t3']*651==pytest.approx(.88/.9856,abs=1e-8)


def test_exact_event_boundaries_and_no_double_absorption():
    r=run(Request(synthetic=True,scenario='unit_sequence',duration=24))
    points={p['hour']:p for p in r['points']}
    assert len(points)==99 # two non-grid event times; final event also on grid
    assert points[0]['oral']['t4']['input']==1.
    assert points[1.125]['oral']['t3']['pill']==pytest.approx(1.)
    assert points[6.125]['oral']['t4']['input']==2.
    assert points[6.125]['oral']['t3']['input']==2.
    # The event at the final point is in the pill only, not immediately absorbed.
    assert points[24]['oral']['t3']['input']==3.
    assert points[24]['oral']['t3']['pill']>=1.
    assert points[24]['oral']['t3']['absorbed']<2.
    for point in points.values():
        for drug in ('t4','t3'):
            oral=point['oral'][drug]
            assert oral['pill']+oral['gut']+oral['absorbed']+oral['loss']==pytest.approx(oral['input'],abs=1e-8)
    assert r['diagnostics']['max_balance_error_umol']<1e-10
    assert r['diagnostics']['max_oral_difference_ug']<1e-7
    assert r['diagnostics']['max_combined_active_hormone_mass_error_ug']<1e-7


def test_api_revision_and_immutable_save(tmp_path):
    with TestClient(create_app(tmp_path/'x.db')) as c:
        url='/api/v1/research/systemic-fixture';body={'synthetic':True,'duration':24,'scenario':'unit_both'}
        for bad in [{'synthetic':False},{'dose':1},{'events':[]},{'duration':25},{'speed':2},{'workspace_id':'x'}]:assert c.post(url,json=body|bad).status_code==422
        rid=c.post('/api/v1/health/records',json={'synthetic':True,'label':'TEST-SYS'}).json()['id']
        w=c.post('/api/v1/simulator/workspaces',json={'synthetic':True,'label':'TEST-SYS','baseline_id':rid}).json();sid=w['id']
        body|={'workspace_id':sid,'revision':0}
        r=c.post(url,json=body);assert r.status_code==200,r.text
        saved=c.post('/api/v1/research/systemic-runs',json=body);assert saved.status_code==201,saved.text
        id=saved.json()['id'];assert c.get(f'/api/v1/research/systemic-runs/{sid}/0').json()[0]['id']==id
        saved_result=c.get('/api/v1/research/learning-runs/'+id).json()['payload']['result']
        assert saved_result==r.json()
        assert saved_result['model_configuration']['parameters']['k05']==.207
        assert saved_result['source_blob']=='1b4fc24abd99981af5fb2e636128e055fccc1dea'
        with sqlite3.connect(tmp_path/'x.db') as db:
            with pytest.raises(sqlite3.IntegrityError):db.execute('UPDATE research_run SET model=? WHERE id=?',('tampered',id))
            with pytest.raises(sqlite3.IntegrityError):db.execute('DELETE FROM research_run WHERE id=?',(id,))
        assert c.get('/api/v1/simulator/workspaces/'+sid).json()==w
        assert 'sys-chart' in c.get('/').text
        assert c.post(url,json=body|{'revision':999}).status_code==404
