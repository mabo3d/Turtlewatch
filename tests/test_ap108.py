import numpy as np
import pytest
from fastapi.testclient import TestClient
from turtlewatch.main import create_app
from turtlewatch.personalized_reference import run,configuration,rhs,initial_state,RTF_GRID
from turtlewatch.calibration_extended import noisy_fit


def context(c):
    rid=c.post('/api/v1/health/records',json={'synthetic':True,'label':'TEST-AP108'}).json()['id']
    return c.post('/api/v1/simulator/workspaces',json={'synthetic':True,'label':'TEST-AP108','baseline_id':rid}).json()['id']

@pytest.mark.parametrize('case',['male','female'])
def test_reference_and_balance(case):
    p,r,_=configuration(case); y=initial_state(r);d=rhs(3.,y,p,r,.5)
    assert sum(d[i] for i in [0,1,2,9,10])==pytest.approx(d[19]-d[21]-d[22]-d[24],abs=1e-14)
    assert sum(d[i] for i in [3,4,5,11,12])==pytest.approx(d[20]+d[21]-d[23]-d[25],abs=1e-14)
    a=run(case,.5);b=run(case,.5,'Radau')
    assert a['matches_rounding'] and b['matches_rounding']
    assert a['computed_endpoint']==pytest.approx(b['computed_endpoint'],abs=1e-6)
    assert a['max_balance_error_umol']<1e-10
    assert a['forecast'] is None


def test_noisy_and_persistence(tmp_path):
    with TestClient(create_app(tmp_path/'x.db')) as c:
        sid=context(c);body={'synthetic':True,'workspace_id':sid,'revision':0}
        before=c.get('/api/v1/simulator/workspaces/'+sid).json()
        url='/api/v1/research/calibration-runs'
        assert c.post(url,json=body|{'synthetic':False}).status_code==422
        assert c.post(url,json=body|{'revision':999}).status_code==404
        a=c.post(url,json=body);assert a.status_code==201,a.text
        saved=a.json();r=saved['result'];assert r['local_rank']==2 and r['condition']<10
        assert r['uncertainty'] is not None and r['misfit_warning']
        assert r['domain_search']['global_identifiability_proven'] is False
        assert len(r['domain_search']['grid'])==121
        assert r['domain_search']['independent_chi_square']==pytest.approx(r['chi_square'],abs=1e-6)
        assert len(r['starts'])==5 and r['domain_search']['multistart_max_distance']<1e-4
        assert np.all(np.linalg.eigvalsh(r['uncertainty']['covariance'])>0)
        assert r['forecast'] is None and not r['clinical_ready']
        assert c.get(url+'/'+sid+'/0').json()[0]['id']==saved['id']
        assert c.get('/api/v1/research/learning-runs/'+saved['id']).json()['payload']['result']==r
        assert c.get('/api/v1/simulator/workspaces/'+sid).json()==before


def test_reference_persistence(tmp_path):
    with TestClient(create_app(tmp_path/'x.db')) as c:
        sid=context(c);body={'synthetic':True,'case':'female','rtf':.5,'workspace_id':sid,'revision':0};url='/api/v1/research/notebook-reference-runs'
        a=c.post(url,json=body);assert a.status_code==201,a.text
        saved=a.json();assert c.get(url+'/'+sid+'/0').json()[0]['id']==saved['id']
        assert c.get('/api/v1/research/learning-runs/'+saved['id']).json()['payload']['result']==saved['result']
        assert c.post(url,json=body|{'rtf':.123}).status_code==422
        assert c.post(url,json=body|{'weight':80}).status_code==422

@pytest.mark.parametrize('product,drug,target,salt',[('henning50','t4',175,798.85),('henning100','t4',350,798.85),('thybon20','t3',70,687.43)])
def test_chemical_coupling(tmp_path,product,drug,target,salt):
    with TestClient(create_app(tmp_path/'x.db')) as c:
        sid=context(c);w='/api/v1/simulator/workspaces/'+sid
        a=c.post(w+'/save',json={'synthetic':True,'expected_revision':0,'optimizer':{'synthetic':True,'ingredient_id':drug,'choices':[{'product_id':product,'denominator':2}],'target':str(target),'period':'week'}});assert a.status_code==200,a.text
        before=c.get(w).json();base='/api/v1/research/';tail='/'+sid+'/1';body={'synthetic':True,'variant':0}
        audit=c.post(base+'equivalence-audit'+tail,json=body);assert audit.status_code==200,audit.text
        assert audit.json()['molar_weekly_umol']==pytest.approx(target/salt)
        url=base+'equivalence-systemic-runs'+tail
        assert c.post(url,json=body|{'confirm_chemical_assumptions':False}).status_code==422
        a=c.post(url,json=body|{'confirm_chemical_assumptions':True});assert a.status_code==201,a.text
        r=a.json()['result'];assert r['inputs_free_hormone_umol'][drug]==pytest.approx(target/salt)
        assert r['diagnostics']['max_balance_error_umol']<1e-10 and r['forecast'] is None
        assert c.get(url).json()[0]['id']==a.json()['id']
        assert c.get(w).json()==before
        assert c.post(base+'equivalence-audit/'+sid+'/0',json=body).status_code==422

@pytest.mark.parametrize('change',['revision','product','rule_identity'])
def test_legacy_coupling_rejects_changed_inputs(tmp_path,monkeypatch,change):
    from turtlewatch import equivalence, planning
    from turtlewatch.db import connection
    path=tmp_path/'x.db'
    with TestClient(create_app(path)) as c:
        sid=context(c); w='/api/v1/simulator/workspaces/'+sid
        body={'synthetic':True,'expected_revision':0,'optimizer':{'synthetic':True,'ingredient_id':'t4','choices':[{'product_id':'henning50','denominator':2}],'target':'175','period':'week'}}
        assert c.post(w+'/save',json=body).status_code==200
        original=equivalence.run_events
        changed=False
        snapshot=planning.screening_snapshot
        from dataclasses import replace
        def snapshot_changed(*args,**kwargs):
            value=snapshot(*args,**kwargs)
            return replace(value,rule_identity=value.rule_identity+('TEST',)) if changed and change=='rule_identity' else value
        monkeypatch.setattr(planning,'screening_snapshot',snapshot_changed)
        def mutate(*args,**kwargs):
            nonlocal changed
            result=original(*args,**kwargs)
            if change=='revision':
                assert c.post(w+'/save',json=body|{'expected_revision':1}).status_code==200
            elif change=='product':
                with connection(path) as db:
                    db.execute("UPDATE product SET strength=51 WHERE id='henning50'")
            changed=True
            return result
        monkeypatch.setattr(equivalence,'run_events',mutate)
        url=f'/api/v1/research/equivalence-systemic-runs/{sid}/1'
        response=c.post(url,json={'synthetic':True,'variant':0,'confirm_chemical_assumptions':True})
        assert response.status_code==409,response.text
        assert c.get(url).json()==[]
