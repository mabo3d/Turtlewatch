import pytest
from fastapi.testclient import TestClient
from turtlewatch.main import create_app
from turtlewatch.db import connection,migrate

@pytest.fixture
def setup(tmp_path):
    p=tmp_path/'db';
    with TestClient(create_app(p)) as c:
        record=c.post('/api/v1/health/records',json={'synthetic':True,'label':'TEST-base'}).json()['id']
        sid=c.post('/api/v1/health/simulations',json={'synthetic':True,'label':'TEST-plan','baseline_id':record}).json()['id']
        yield c,p,record,sid

def event(kind='medication',at='2026-12-14T08:00:00+01:00',**kw):
    return dict(kind=kind,at=at) | ({'product_id':'henning50','half_units':1} if kind=='medication' else {}) | kw
def body(*events,**kw): return dict(synthetic=True,events=list(events))|kw
def url(sid,action='evaluate'): return f'/api/v1/planning/simulations/{sid}/{action}'
def test_amount_and_coffee(setup):
    c,p,r,s=setup; a=c.post(url(s),json=body(event(),event('coffee','2026-12-14T08:30:00+01:00'),event(product_id='thybon20',at='2026-12-14T09:00:00+01:00'))).json()
    assert a['nominal_totals_ug']=={'t4':'25.0','t3':'10.0'}
    assert a['events'][0]['rounded_equivalent_ug']=='24.5'
    assert 'coffee' in [x['code'] for x in a['conflicts']]; assert not a['clinical_ready']
def test_duplicate(setup):
    c,p,r,s=setup; assert c.post(url(s),json=body(event(),event())).json()['status']=='hard_conflict'
@pytest.mark.parametrize('at',['2026-03-29T02:30:00+01:00','2026-12-14T08:00:00','2026-12-14T08:00:00+02:00'])
def test_invalid_time(setup,at):
    c,p,r,s=setup; assert c.post(url(s),json=body(event(at=at))).status_code==422
def test_dst_fold(setup):
    c,p,r,s=setup; a=c.post(url(s),json=body(event(at='2026-10-25T02:30:00+02:00'),event(at='2026-10-25T02:30:00+01:00'))).json(); assert a['events'][0]['utc']!=a['events'][1]['utc']
def test_scope_and_synthetic(setup):
    c,p,r,s=setup; assert c.post(url(r),json=body(event())).status_code==404; assert c.post(url(s),json=body(event(),synthetic=False)).status_code==422
@pytest.mark.parametrize('extra',[{'half_units':1.5},{'product_id':'invalid'},{'half_units':True},{'unit':'mg'}])
def test_invalid_amount(setup,extra):
    c,p,r,s=setup; assert c.post(url(s),json=body(event(**extra))).status_code==422
def test_revisions(setup):
    c,p,r,s=setup; a=c.post(url(s,'save'),json=body(event())).json(); assert a['revision']==1
    b=body(event(half_units=2),plan_id=a['plan_id'],revision=1); assert c.post(url(s,'save'),json=b).json()['revision']==2; assert c.post(url(s,'save'),json=b).status_code==409
    h=c.get(url(s,'history')).json(); assert len(h)==2 and h[0]['payload']['events'][0]['half_units']==1
    with connection(p) as db: assert db.execute('select count(*) from med_entry').fetchone()[0]==0

def test_migration(setup):
    c,p,r,s=setup
    with connection(p) as db:
        db.execute('DROP TABLE planning_revision');db.execute('PRAGMA user_version=6')
    migrate(p)
    with connection(p) as db:
        assert db.execute('PRAGMA user_version').fetchone()[0]==7
        assert db.execute('select count(*) from health_scope').fetchone()[0]==2

def test_time_search(setup):
    c,p,r,s=setup
    a=c.post(url(s,'time-variants'),json=body(event(locked=False),event('coffee','2026-12-14T08:30:00+01:00'),choices=[{'index':0,'times':['2026-12-14T08:00:00+01:00','2026-12-14T07:00:00+01:00']}])).json()
    assert a['searched']==2 and a['rejected']==1 and len(a['variants'])==1 and not a['clinical_ready']
    assert c.post(url(s,'time-variants'),json=body(event(),choices=[{'index':0,'times':['2026-12-14T07:00:00+01:00']}])).status_code==422

def test_model_coupling(setup):
    c,p,r,s=setup
    a=c.post(url(s,'model-run'),json=body(event(),event(product_id='thybon20',at='2026-12-14T09:00:00+01:00'),confirm_chemical_assumptions=True,duration=24))
    assert a.status_code==201,a.text
    result=a.json()['result']; assert result['forecast'] is None and not result['clinical_ready']
    assert result['diagnostics']['max_balance_error_umol']<1e-8
    assert result['inputs_free_hormone_umol']['t4']==pytest.approx(25/798.85)
    assert result['inputs_free_hormone_umol']['t3']==pytest.approx(10/687.43)
    assert c.post(url(s,'model-run'),json=body(event(),event('coffee','2026-12-14T08:30:00+01:00'),confirm_chemical_assumptions=True)).status_code==422

def test_local_week_totals(setup):
    c,p,r,s=setup
    a=c.post(url(s),json=body(event(at='2026-12-13T23:55:00+01:00'),event(at='2026-12-14T00:05:00+01:00'),event(product_id='thybon20',at='2026-12-14T00:10:00+01:00'))).json()
    assert a['weekly_nominal_ug']=={'2026-12-07':{'t4':'25.0'},'2026-12-14':{'t4':'25.0','t3':'10.0'}}
    assert a['daily_nominal_ug']['2026-12-14']=={'t4':'25.0','t3':'10.0'}

def test_search_keeps_local_day(setup):
    c,p,r,s=setup
    a=c.post(url(s,'time-variants'),json=body(event(locked=False),choices=[{'index':0,'times':['2026-12-15T07:00:00+01:00']}]))
    assert a.status_code==422

def test_zero_target_no_pause_bypass(setup):
    c,p,r,s=setup
    a=c.post(url(s,'amount-variants'),json={'synthetic':True,'ingredient_id':'t4','choices':[{'product_id':'henning50','denominator':2}],'target':'0'})
    assert a.status_code==422

def joint_body(*events):
    return body(*events, monday='2026-12-14', schedules=[[f'2026-12-{14+i}T{h}:00:00+01:00' for i in range(7)] for h in ('07','08')],optimizer={'synthetic':True,'ingredient_id':'t4','choices':[{'product_id':'henning50','denominator':2}],'target':'175','max_parts_per_day':2})

def test_joint_amount_time(setup):
    c,p,r,s=setup
    a=c.post(url(s,'joint-variants'),json=joint_body(event('coffee','2026-12-14T08:30:00+01:00')))
    assert a.status_code==200,a.text
    result=a.json(); assert result['rejected']>0 and result['variants']
    v=result['variants'][0]; assert v['weekly_nominal_ug']['2026-12-14']['t4']=='175.0'
    assert len(v['daily_nominal_ug'])==7 and not v['clinical_ready']
    assert any(e['kind']=='coffee' and e['locked'] for e in v['events'])
    assert all(not e['locked'] for e in v['events'] if e['kind']=='medication')
    assert not any(x['severity'] in ('hard','evidence') for x in v['conflicts'])

def test_joint_no_overwrite_and_empty(setup):
    c,p,r,s=setup
    assert c.post(url(s,'joint-variants'),json=joint_body(event())).status_code==422
    a=c.post(url(s,'joint-variants'),json=joint_body()); assert a.status_code==200,a.text
    b=joint_body(); b['schedules'][0][0]='2026-12-15T07:00:00+01:00'
    assert c.post(url(s,'joint-variants'),json=b).status_code==422

def test_joint_rejects_pauses(setup):
    c,p,r,s=setup
    for update in [{'target':'0'},{'allow_zero_days':True},{'hypothetical':True}]:
        b=joint_body();b['optimizer'].update(update)
        assert c.post(url(s,'joint-variants'),json=b).status_code==422
