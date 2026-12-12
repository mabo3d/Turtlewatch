import pytest
from fastapi.testclient import TestClient
from turtlewatch.main import create_app
from turtlewatch.db import connection,migrate

@pytest.fixture
def setup(tmp_path):
    path=tmp_path/'test.sqlite3'
    with TestClient(create_app(path)) as c:
        sid=c.post('/api/v1/health/records',json={'label':'TEST-MED','synthetic':True}).json()['id']
        yield c,sid,path

def base(sid,ns='records'): return f'/api/v1/medications/{ns}/{sid}'
def entry(product='henning50',state='stock_add',units=20): return dict(synthetic=True,product_id=product,state=state,half_units=units,effective_at='2026-01-01T10:00:00Z')
def plan(): return dict(synthetic=True,state='planned',parts=[dict(product_id='henning50',half_units=2),dict(product_id='henning100',half_units=1)],start='2026-01-05',end='2026-01-12',times=['08:00','12:00'],weekdays=[0,2,4],interval_days=2)

def test_catalog(setup):
    c,_,_=setup; rows=c.get('/api/v1/medications/catalog').json(); assert len(rows)==3; assert all(r['split_denominator']==2 and r['source']['clinical_review'] is False for r in rows); assert {r['chemical_form'] for r in rows}=={'Levothyroxin-Natrium','Liothyroninhydrochlorid'}
def test_migration(setup):
    c,sid,path=setup
    with connection(path) as db:
        for table in ['planning_revision','research_run','sim_revision','sim_workspace','knowledge_fact','knowledge_source','knowledge_model_assumption','med_entry','med_plan','product','ingredient']: db.execute('DROP TABLE '+table)
        db.execute('PRAGMA user_version=2')
    migrate(path); migrate(path)
    assert c.get(base(sid)).status_code==200
    assert len(c.get('/api/v1/medications/catalog').json())==3

def test_plan_projection(setup):
    c,sid,_=setup; b=base(sid)
    assert c.post(b+'/entries',json=entry(units=8)).status_code==201
    assert c.post(b+'/plans',json=plan()).status_code==201
    p=c.get(b+'/projection?start=2026-01-05&days=8').json()
    assert p['demand_half_units']=={'henning50':12,'henning100':6}; assert p['first_shortage_date']['henning50']=='2026-01-09'
    assert c.get(b).json()['stock_half_units']=={'henning50':8}

def test_entry_states(setup):
    c,sid,_=setup; b=base(sid)
    for state,units in [('stock_add',20),('planned',2),('prescribed',2),('missed',0),('taken',3),('stock_remove',1)]: assert c.post(b+'/entries',json=entry(state=state,units=units)).status_code==201
    data=c.get(b).json(); assert data['stock_half_units']['henning50']==16; assert len(data['entries'])==6
    assert c.post(b+'/entries',json=entry(state='stock_remove',units=17)).status_code==422

def test_snapshot_isolation(setup):
    c,sid,_=setup; b=base(sid)
    c.post(b+'/entries',json=entry()); c.post(b+'/plans',json=plan())
    sim=c.post('/api/v1/health/simulations',json={'label':'TEST-SIM','synthetic':True,'baseline_id':sid}).json()['id']; s=base(sim,'simulations')
    assert c.get(s).json()['plans'][0]['state']=='simulated'
    assert c.post(s+'/entries',json=entry(state='simulated',units=3)).status_code==201
    assert c.get(s).json()['stock_half_units']['henning50']==17
    assert c.get(b).json()['stock_half_units']['henning50']==20
    assert c.post(s+'/entries',json=entry(state='taken')).status_code==422
    assert c.post(b+'/entries',json=entry(state='simulated')).status_code==422
    assert c.get(base(sim)).status_code==404
    c.post(b+'/entries',json=entry()); assert c.get(s).json()['stock_half_units']['henning50']==17

@pytest.mark.parametrize('change',[{'synthetic':False},{'product_id':'unknown'},{'half_units':1.5},{'half_units':-1},{'effective_at':'2026-01-01T10:00:00'},{'state':'taken','half_units':0}])
def test_invalid_entry(setup,change):
    c,sid,_=setup; assert c.post(base(sid)+'/entries',json=entry()|change).status_code==422

@pytest.mark.parametrize('change',[{'weekdays':[0,0]},{'times':['08:00','08:00']},{'end':'2025-01-01'},{'interval_days':0},{'state':'simulated'},{'parts':[{'product_id':'unknown','half_units':2}]}])
def test_invalid_plan(setup,change):
    c,sid,_=setup; assert c.post(base(sid)+'/plans',json=plan()|change).status_code==422

def test_assets(setup):
    c,_,_=setup; assert 'data-page="medications"' in c.get('/').text; assert c.get('/static/medication.js').status_code==200

def test_plan_revision(setup):
    c,sid,_=setup; b=base(sid); p=c.post(b+'/plans',json=plan()).json(); q=plan()|{'supersedes':p['id'],'parts':[{'product_id':'henning50','half_units':1}]}
    assert c.post(b+'/plans',json=q).status_code==201
    assert c.post(b+'/plans',json=q).status_code==409
    assert sum(x['active'] for x in c.get(b).json()['plans'])==1
    assert c.get(b+'/projection?start=2026-01-05&days=8').json()['demand_half_units']=={'henning50':6}

def test_strict_test_flag(setup):
    c,sid,_=setup
    for flag in [1,'true',False,None]: assert c.post(base(sid)+'/entries',json=entry()|{'synthetic':flag}).status_code==422
