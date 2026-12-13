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
    c,p,r,s=setup; a=c.post(url(s,'save'),json=body(event(locked=False))).json(); assert a['revision']==1
    b=body(event(half_units=2,locked=False),plan_id=a['plan_id'],revision=1); assert c.post(url(s,'save'),json=b).json()['revision']==2; assert c.post(url(s,'save'),json=b).status_code==409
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

def multi_body():
    b=joint_body(); a=b.pop('optimizer'); b['optimizers']=[a,{**a,'ingredient_id':'t3','choices':[{'product_id':'thybon20','denominator':2}],'target':'70'}];return b

def test_multi_and_workspace(setup):
    c,p,r,s=setup; b=multi_body()
    a=c.post(url(s,'multi-variants'),json=b); assert a.status_code==200,a.text
    v=a.json()['variants'][0]; assert v['weekly_nominal_ug']['2026-12-14']=={'t4':'175.0','t3':'70.0'}
    assert len(v['amount_variants'])==2 and not v['clinical_ready']
    w=c.post('/api/v1/simulator/workspaces',json={'synthetic':True,'label':'TEST-work','baseline_id':r}).json(); wid=w['id']; u=f'/api/v1/planning/workspaces/{wid}/save-search'
    payload={'synthetic':True,'expected_revision':0,'scope_id':s,'search':b}
    a=c.post(u,json=payload); assert a.status_code==200,a.text
    assert [x['target'] for x in a.json()['payload']['planning']['search']['optimizers']]==['175','70']
    assert c.post(u,json=payload).status_code==409
    a=c.post(f'/api/v1/simulator/workspaces/{wid}/save',json={'synthetic':True,'expected_revision':1});assert a.status_code==200,a.text
    assert a.json()['payload']['planning']['result']['variants']
    a=c.post(f'/api/v1/planning/workspaces/{wid}/select-variant',json={'synthetic':True,'expected_revision':2,'variant':0});assert a.status_code==200 and a.json()['payload']['planning']['selected']==0
    a=c.post(f'/api/v1/simulator/workspaces/{wid}/restore',json={'synthetic':True,'expected_revision':3,'revision':0});assert a.status_code==200 and 'planning' not in a.json()['payload']

def test_multi_duplicate(setup):
    c,p,r,s=setup;b=multi_body();b['optimizers'][1]=b['optimizers'][0];assert c.post(url(s,'multi-variants'),json=b).status_code==422

def test_workspace_planning_security(setup):
    c,p,r,s=setup; w=c.post('/api/v1/simulator/workspaces',json={'synthetic':True,'label':'TEST-secure','baseline_id':r}).json()['id']
    u=f'/api/v1/planning/workspaces/{w}'; b={'synthetic':True,'expected_revision':0,'scope_id':s,'search':multi_body()}
    other=c.post('/api/v1/health/records',json={'synthetic':True,'label':'TEST-other'}).json()['id']
    other_s=c.post('/api/v1/health/simulations',json={'synthetic':True,'label':'TEST-other-sim','baseline_id':other}).json()['id']
    assert c.post(u+'/save-search',json=b|{'scope_id':other_s}).status_code==422
    assert c.post(u+'/save-search',json=b|{'synthetic':1}).status_code==422
    assert c.post(u+'/save-search',json=b|{'scope_id':r}).status_code==404
    assert c.post(u+'/save-search',json=b).status_code==200
    assert c.post(u+'/select-variant',json={'synthetic':True,'expected_revision':0,'variant':0}).status_code==409
    assert c.post(u+'/select-variant',json={'synthetic':True,'expected_revision':1,'variant':0}).status_code==200
    events=c.get(f'/api/v1/timeline/workspaces/{w}/2/events').json()['planning_selection']
    assert len(events['events'])==14 and events['events'][0]['hour']==0
    assert events['events'][-1]['hour']==144
    assert events['clinical_ready'] is False
    assert c.get(f'/api/v1/timeline/workspaces/{w}/1/events').json()['planning_selection'] is None
    assert c.post(u+'/1/model-run',json={'synthetic':True,'confirm_chemical_assumptions':True}).status_code==422
    assert c.post(u+'/2/model-run',json={'synthetic':True,'confirm_chemical_assumptions':1}).status_code==422
    assert c.post(u+'/2/model-run',json={'synthetic':True,'confirm_chemical_assumptions':False}).status_code==422
    a=c.post(u+'/2/model-run',json={'synthetic':True,'confirm_chemical_assumptions':True,'duration':168}); assert a.status_code==201,a.text
    result=a.json()['result'];assert result['planning_context']['revision']==2 and result['planning_context']['workspace_id']==w
    assert result['inputs_free_hormone_umol']['t4']==pytest.approx(175/798.85)
    assert result['inputs_free_hormone_umol']['t3']==pytest.approx(70/687.43)
    assert result['diagnostics']['max_balance_error_umol']<1e-8
    assert result['forecast'] is None and not result['clinical_ready']
    assert c.post(f'/api/v1/simulator/workspaces/{w}/save',json={'synthetic':True,'expected_revision':2,'medication_locked':True}).status_code==200
    assert c.post(u+'/save-search',json=b|{'expected_revision':3}).status_code==409
    assert c.post(u+'/select-variant',json={'synthetic':True,'expected_revision':3,'variant':0}).status_code==409
    with connection(p) as db:
        assert db.execute('SELECT count(*) FROM med_entry').fetchone()[0]==0
        assert db.execute('SELECT count(*) FROM research_run').fetchone()[0]==1

def test_multi_order_independent(setup):
    c,p,r,s=setup; b=multi_body()
    a=c.post(url(s,'multi-variants'),json=b).json()
    b['optimizers'].reverse()
    assert c.post(url(s,'multi-variants'),json=b).json()==a
    assert a['combined_candidates']>0


def test_auto_hours_and_dst(setup):
    c,p,r,s=setup;b=multi_body();b.pop('schedules');b['automatic_hours']=[7,8]
    a=c.post(url(s,'multi-variants'),json=b);assert a.status_code==200,a.text
    assert a.json()['variants']
    b['monday']='2026-03-23';b['automatic_hours']=[2]
    assert c.post(url(s,'multi-variants'),json=b).status_code==422
    b['monday']='2026-10-19'
    assert c.post(url(s,'multi-variants'),json=b).status_code==422
    b['automatic_hours']=[2,7]
    a=c.post(url(s,'multi-variants'),json=b);assert a.status_code==200,a.text
    assert all(e['at'][11:13]=='07' for e in a.json()['variants'][0]['events'])


def test_changed_optimizer_invalidates_plan(setup):
    c,p,r,s=setup;b=multi_body()
    w=c.post('/api/v1/simulator/workspaces',json={'synthetic':True,'label':'TEST-invalid','baseline_id':r}).json()['id']
    u=f'/api/v1/planning/workspaces/{w}'; v=f'/api/v1/simulator/workspaces/{w}'
    assert c.post(u+'/save-search',json={'synthetic':True,'expected_revision':0,'scope_id':s,'search':b}).status_code==200
    assert c.post(u+'/select-variant',json={'synthetic':True,'expected_revision':1,'variant':0}).status_code==200
    a=c.post(v+'/save',json={'synthetic':True,'expected_revision':2,'optimizer':b['optimizers'][0]});assert a.status_code==200,a.text
    assert 'planning' not in a.json()['payload'] and 'planning_invalidated' in a.json()['payload']
    assert c.post(u+'/3/model-run',json={'synthetic':True,'confirm_chemical_assumptions':True}).status_code==422
    assert c.get(v+'/revisions').json()[1]['payload']['planning']['selected']==0

@pytest.mark.parametrize('pid,code',[('henning50','henning_spacing'),('henning100','henning_spacing'),('thybon20','thybon_spacing')])
def test_product_spacing_boundary(setup,pid,code):
    c,p,r,s=setup
    for at,expected in [('2026-12-14T09:59:00+01:00',True),('2026-12-14T10:00:00+01:00',False)]:
        a=c.post(url(s),json=body(event(product_id=pid),event('calcium',at))).json()
        assert any(x['code']==code for x in a['conflicts'])==expected
        assert any(x['code']=='unresolved_context' for x in a['conflicts'])
        assert not a['clinical_ready']

def test_active_medication_representation(setup):
    c,p,r,s=setup;b=multi_body()
    w=c.post('/api/v1/simulator/workspaces',json={'synthetic':True,'label':'TEST-authority','baseline_id':r}).json()['id']
    u=f'/api/v1/planning/workspaces/{w}'; v=f'/api/v1/simulator/workspaces/{w}'
    a=c.post(v+'/save',json={'synthetic':True,'expected_revision':0,'optimizer':b['optimizers'][0]}).json()
    assert a['payload']['medication_mode']=='optimizer'
    a=c.post(u+'/save-search',json={'synthetic':True,'expected_revision':1,'scope_id':s,'search':b}).json()
    assert a['payload']['medication_mode']=='planning' and a['payload']['optimizer'] is None and a['payload']['result'] is None
    assert c.get(v+'/revisions').json()[1]['payload']['optimizer'] is not None
    assert c.get(f'/api/v1/timeline/workspaces/{w}/2/events').json()['variants']==[]
    a=c.post(v+'/save',json={'synthetic':True,'expected_revision':2}).json()
    assert a['payload']['medication_mode']=='planning'
    assert c.post(v+'/save',json={'synthetic':True,'expected_revision':2}).status_code==409
    a=c.post(v+'/restore',json={'synthetic':True,'expected_revision':3,'revision':1}).json()
    assert a['payload']['medication_mode']=='optimizer' and a['payload']['optimizer'] is not None


def test_selected_planning_absorption_absolute_dst(setup):
    c,p,r,s=setup
    b=multi_body();b.update(monday='2026-03-23',schedules=[],automatic_hours=[8])
    w=c.post('/api/v1/simulator/workspaces',json={'synthetic':True,'label':'TEST-PK-UTC','baseline_id':r}).json()['id']
    u=f'/api/v1/planning/workspaces/{w}'
    a=c.post(u+'/save-search',json={'synthetic':True,'expected_revision':0,'scope_id':s,'search':b});assert a.status_code==200,a.text
    a=c.post(u+'/select-variant',json={'synthetic':True,'expected_revision':1,'variant':0});assert a.status_code==200,a.text
    pk=f'/api/v1/research/oral-absorption/{w}'
    assert c.post(pk+'/1',json={'synthetic':True,'variant':0}).status_code==422
    assert c.post(pk+'/2',json={'synthetic':True,'variant':1}).status_code==422
    a=c.post(pk+'/2',json={'synthetic':True,'variant':0});assert a.status_code==200,a.text
    result=a.json();assert result['context']['start_utc']=='2026-03-23T07:00:00+00:00'
    assert result['assumptions']['events'][-1]['hour']==143
    assert result['points'][-1]['t4']['input']==175 and result['points'][-1]['t3']['input']==70
    assert max(abs(p[k]['balance_error']) for p in result['points'] for k in ('t4','t3'))<1e-10
    assert result['forecast'] is None and not result['clinical_ready']


def test_specific_rule_sources_and_boundaries(setup):
    c,p,r,s=setup
    rules=c.get('/api/v1/knowledge/planning-rules').json()
    assert rules['rule_version']=='AP11-research-6' and len(rules['rules'])==58 and not rules['clinical_ready']
    for pid in ('henning50','henning100','thybon20'):
        for at,expected in [('2026-12-14T11:59:00+01:00',True),('2026-12-14T12:00:00+01:00',False)]:
            a=c.post(url(s),json=body(event(product_id=pid),event('colesevelam',at))).json()
            matches=[x for x in a['conflicts'] if x['code']=='colesevelam_spacing']
            assert bool(matches)==expected and any(x['code']=='unresolved_context' for x in a['conflicts'])
            if expected: assert matches[0]['fact_id']==pid+'-colesevelam' and matches[0]['minimum_minutes']==240 and matches[0]['actual_minutes']==239
    a=c.post(url(s),json=body(event(),event('calcium_carbonate','2026-12-14T11:59:00+01:00'))).json()
    assert any(x['code']=='eta_calcium_spacing' for x in a['conflicts']) and not any(x['code']=='henning_spacing' for x in a['conflicts'])
    a=c.post(url(s),json=body(event(product_id='thybon20'),event('calcium_carbonate','2026-12-14T11:59:00+01:00'))).json()
    assert not any(x['code']=='eta_calcium_spacing' for x in a['conflicts']) and not a['clinical_ready']
    a=c.post(url(s),json=body(event(),event('breakfast','2026-12-14T08:29:00+01:00'))).json()
    assert any(x['code']=='breakfast_spacing' for x in a['conflicts'])
    a=c.post(url(s),json=body(event(product_id='thybon20'),event('breakfast','2026-12-14T08:29:00+01:00'))).json()
    assert not any(x['code']=='breakfast_spacing' for x in a['conflicts']) and any(x['code']=='unresolved_context' for x in a['conflicts'])


def test_conditioned_joint_solver_counts_unknown_and_keeps_context(setup):
    c,p,r,s=setup
    b=joint_body(event('calcium_citrate','2026-12-14T14:00:00+01:00'))
    b['optimizer']['choices'].append({'product_id':'henning100','denominator':2})
    b['optimizer']['target']='350'
    a=c.post(url(s,'joint-variants'),json=b);assert a.status_code==200,a.text
    result=a.json(); assert result['distinct_constraint_matrices']>=1 and result['evaluated_plans']>0
    assert result['variants'][0]['weekly_nominal_ug']['2026-12-14']['t4']=='350.0'
    assert any(e['kind']=='calcium_citrate' for e in result['variants'][0]['events'])
    assert not any(x['severity'] in ('hard','evidence') for x in result['variants'][0]['conflicts'])


def test_persisted_event_lock_requires_separate_unlock_revision(setup):
    c,p,r,s=setup; u=url(s,'save')
    first=c.post(u,json=body(event(),event('meal','2026-12-14T12:00:00+01:00',locked=False))).json()
    def save(events,rev=1,**kw):
        return c.post(u,json=body(*events,plan_id=first['plan_id'],revision=rev,**kw))
    for replacement in [event(half_units=2,locked=False),event(at='2026-12-14T09:00:00+01:00',locked=False)]:
        assert save([replacement]).status_code==409
    assert save([event('meal','2026-12-14T12:00:00+01:00')]).status_code==409
    assert save([event(at='2026-12-14T07:00:00+00:00',locked=False)],timezone='UTC').status_code==409
    assert save([event(at='2026-12-14T08:00:00+01:00',locked=False)]).status_code==201
    assert save([event(half_units=2,locked=False)],rev=2).status_code==201
    history=c.get(url(s,'history')).json();assert len(history)==3 and history[0]['payload']['events'][0]['locked'] is True
    assert history[0]['payload']['events'][0]['half_units']==1


def test_workspace_search_preserves_locked_explicit_events(setup):
    c,p,r,s=setup; w=c.post('/api/v1/simulator/workspaces',json={'synthetic':True,'label':'TEST-event-lock','baseline_id':r}).json()['id']
    u=f'/api/v1/planning/workspaces/{w}/save-search'; b=multi_body(); b['events']=[event('sleep','2026-12-14T23:00:00+01:00')]
    def save(rev,events):
        return c.post(u,json={'synthetic':True,'expected_revision':rev,'scope_id':s,'search':b|{'events':events}})
    assert save(0,b['events']).status_code==200
    assert save(1,[]).status_code==409
    assert save(1,[event('sleep','2026-12-14T22:00:00+01:00',locked=False)]).status_code==409
    assert save(1,[b['events'][0]|{'locked':False}]).status_code==200
    assert save(2,[]).status_code==200
    assert c.get(f'/api/v1/simulator/workspaces/{w}/revisions').json()[-2]['payload']['planning']['search']['events'][0]['locked'] is True


def test_lock_field_rejects_non_boolean(setup):
    c,p,r,s=setup
    assert c.post(url(s),json=body(event(locked='false'))).status_code==422


def test_workspace_locked_events_protect_mode_switch_and_restore(setup):
    c,p,r,s=setup
    w=c.post('/api/v1/simulator/workspaces',json={'synthetic':True,'label':'TEST-mode-lock','baseline_id':r}).json()['id']
    u=f'/api/v1/planning/workspaces/{w}/save-search'; v=f'/api/v1/simulator/workspaces/{w}'
    b=multi_body(); b['events']=[event('sleep','2026-12-14T23:00:00+01:00')]
    def save(rev,search):
        return c.post(u,json={'synthetic':True,'expected_revision':rev,'scope_id':s,'search':search})
    assert save(0,b).status_code==200
    draft={'synthetic':True,'expected_revision':1,'optimizer':b['optimizers'][0]}
    assert c.post(v+'/save',json=draft).status_code==409
    assert c.post(v+'/restore',json={'synthetic':True,'expected_revision':1,'revision':0}).status_code==409
    assert c.get(v).json()['current']['revision']==1
    assert save(1,b|{'events':[b['events'][0]|{'locked':False}]}).status_code==200
    assert c.post(v+'/save',json=draft|{'expected_revision':2}).status_code==200
    assert c.get(v).json()['current']['payload']['medication_mode']=='optimizer'
    assert c.post(v+'/restore',json={'synthetic':True,'expected_revision':3,'revision':1}).status_code==200
    assert c.get(v).json()['current']['payload']['planning']['search']['events'][0]['locked'] is True


def test_workspace_review_is_synthetic_revision_bound(setup):
    c,p,r,s=setup
    w=c.post('/api/v1/simulator/workspaces',json={'synthetic':True,'label':'TEST-review','baseline_id':r}).json()['id']
    u=f'/api/v1/planning/workspaces/{w}'; v=f'/api/v1/simulator/workspaces/{w}'
    b=multi_body()
    req={'synthetic':True,'expected_revision':0,'decision':'simulated_physician_confirmation','source_ref':'TEST-document','documented_on':'2026-12-14','reason':'Künstlicher Testbeleg'}
    assert c.post(u+'/review',json=req).status_code==422
    assert c.post(u+'/save-search',json={'synthetic':True,'expected_revision':0,'scope_id':s,'search':b}).status_code==200
    assert c.post(u+'/select-variant',json={'synthetic':True,'expected_revision':1,'variant':0}).status_code==200
    req['expected_revision']=2
    for bad in [{'synthetic':False},{'synthetic':1},{'decision':'physician_confirmed'},{'source_ref':' '},{'reason':'  '},{'documented_on':'2026-02-30'},{'clinical_ready':True}]:
        assert c.post(u+'/review',json=req|bad).status_code==422
    a=c.post(u+'/review',json=req); assert a.status_code==201,a.text
    result=a.json()['payload']['planning_review']; assert result['subject_revision']==2 and result['variant']==0
    assert result['approval']=='not_evaluable' and not result['clinical_ready'] and not result['physician_verified'] and not result['forecast_ready']
    assert len(result['subject_sha256'])==64
    assert c.post(u+'/review',json=req).status_code==409
    assert c.get(u+'/reviews').json()[0]['revision']==3
    assert c.post(v+'/restore',json={'synthetic':True,'expected_revision':3,'revision':3}).status_code==200
    assert 'planning_review' not in c.get(v).json()['current']['payload']
    assert len(c.get(u+'/reviews').json())==1
    assert c.post(u+'/review',json=req|{'expected_revision':4,'decision':'rejected'}).status_code==201
    assert c.post(u+'/select-variant',json={'synthetic':True,'expected_revision':5,'variant':0}).status_code==200
    assert 'planning_review' not in c.get(v).json()['current']['payload']
    assert [x['decision'] for x in c.get(u+'/reviews').json()]==['rejected','simulated_physician_confirmation']
    assert not c.get('/api/v1/status').json()['clinical_ready']
    with connection(p) as db: assert db.execute('select count(*) from med_entry').fetchone()[0]==0


def test_standalone_review_with_conflicts_and_history(setup):
    c,p,r,s=setup
    original=body(event(locked=True),event('coffee','2026-12-14T08:30:00+01:00'))
    a=c.post(url(s,'save'),json=original).json(); pid=a['plan_id']; u=url(s,f'plans/{pid}')
    req={'synthetic':True,'expected_revision':1,'decision':'simulated_physician_confirmation','source_ref':'TEST-document','documented_on':'2026-12-14','reason':'Künstlicher Testbeleg'}
    assert c.post(u+'/review',json=req).status_code==422
    assert c.get(u+'/reviews').json()==[]
    a=c.post(u+'/review',json=req|{'decision':'rejected'}); assert a.status_code==201,a.text
    result=a.json()['result']['planning_review']; assert result['decision']=='rejected' and result['variant'] is None
    assert result['subject_revision']==1 and result['mathematical_status']=='screened_only'
    assert result['conflicts'] and not result['clinical_ready'] and not result['physician_verified']
    assert c.post(u+'/review',json=req).status_code==409
    assert c.post(url(s,'save'),json=original|{'plan_id':pid,'revision':2,'events':[]}).status_code==422
    assert c.post(url(s,'save'),json=original|{'plan_id':pid,'revision':2,'events':[event(at='2026-12-14T07:00:00+01:00')]}).status_code==409
    saved=c.post(url(s,'save'),json=original|{'plan_id':pid,'revision':2}); assert saved.status_code==201
    assert 'planning_review' not in saved.json()['result']
    assert c.get(u+'/reviews').json()[0]['revision']==2
    other=c.post('/api/v1/health/simulations',json={'synthetic':True,'label':'TEST-other','baseline_id':r}).json()['id']
    assert c.get(url(other,f'plans/{pid}/reviews')).status_code==404
    assert c.post(url(other,f'plans/{pid}/review'),json=req).status_code==404
    with connection(p) as db: assert db.execute('select count(*) from med_entry').fetchone()[0]==0


@pytest.mark.parametrize('events',[
    [event('meal','2026-12-14T08:30:00+01:00')],
    [event(),event()],
    [event(),event('magnesium','2026-12-14T08:30:00+01:00')],
])
def test_fictitious_confirmation_cannot_override_missing_or_unsafe_screening(setup,events):
    c,p,r,s=setup
    result=c.post(url(s,'save'),json=body(*events)); assert result.status_code==201,result.text
    u=url(s,f"plans/{result.json()['plan_id']}/review")
    req={'synthetic':True,'expected_revision':1,'decision':'simulated_physician_confirmation','source_ref':'TEST-document','documented_on':'2026-12-14','reason':'Künstlicher Testbeleg'}
    assert c.post(u,json=req).status_code==422
    assert c.post(u,json=req|{'decision':'not_evaluable'}).status_code==201


def test_review_revision_does_not_change_locked_event_or_medication_status(setup):
    c,p,r,s=setup
    a=c.post(url(s,'save'),json=body(event(locked=True))).json(); pid=a['plan_id']; u=url(s,f'plans/{pid}/review')
    req={'synthetic':True,'expected_revision':1,'decision':'simulated_physician_confirmation','source_ref':'TEST-document','documented_on':'2026-12-14','reason':'Künstlicher Testbeleg'}
    a=c.post(u,json=req); assert a.status_code==201,a.text
    rr=a.json()['result']['planning_review']; assert rr['decision']=='simulated_physician_confirmation' and rr['variant'] is None
    assert rr['approval']=='not_evaluable' and rr['physician_verified'] is False
    rows=c.get(url(s,'history')).json(); assert rows[0]['payload']['events']==rows[1]['payload']['events']
    assert rows[0]['result']['nominal_totals_ug']==rows[1]['result']['nominal_totals_ug']


def test_automatic_day_hours(setup):
    c,p,r,s=setup;b=multi_body();b.pop('schedules');b['automatic_day_hours']=[[7],[8],[7],[8],[7],[8],[9]]
    a=c.post(url(s,'multi-variants'),json=b);assert a.status_code==200,a.text
    assert a.json()['variants']
    for e in a.json()['variants'][0]['events']:
        if e['kind']=='medication':
            from datetime import datetime
            d=datetime.fromisoformat(e['at']);assert d.hour==[7,8,7,8,7,8,9][d.weekday()]
    b['automatic_day_hours']=[[7,8]]*7
    assert c.post(url(s,'multi-variants'),json=b).status_code==422
    b['automatic_day_hours']=[[7]]*6+[[2,8]];b['monday']='2026-03-23'
    a=c.post(url(s,'multi-variants'),json=b);assert a.status_code==200,a.text
    assert a.json()['variants']
    b['automatic_hours']=[7]
    assert c.post(url(s,'multi-variants'),json=b).status_code==422


def test_shared_context_probes_preserve_candidate_ranking(setup):
    c,p,r,s=setup
    b=joint_body()
    b['schedules'][1]=list(b['schedules'][0]);b['schedules'][1][-1]='2026-12-20T08:00:00+01:00'
    result=c.post(url(s,'joint-variants'),json=b)
    assert result.status_code==200,result.text
    result=result.json()
    assert result['distinct_context_probes']==8
    assert result['distinct_constraint_matrices']==1
    assert result['variants'] and not result['clinical_ready']
    single=c.post(url(s,'joint-variants'),json=b|{'schedules':[b['schedules'][0]]}).json()
    assert result['variants'][0]['amount_variant']==single['variants'][0]['amount_variant']


def test_extended_128_patterns_and_safe_pruning(setup):
    c,p,r,s=setup
    b=multi_body(); b.pop('schedules'); b['automatic_day_hours']=[[7,8]]*7
    for o in b['optimizers']: o['max_parts_per_day']=1
    assert c.post(url(s,'multi-variants'),json=b).status_code==422
    b['search_mode']='extended'
    response=c.post(url(s,'multi-variants'),json=b)
    assert response.status_code==200,response.text
    result=response.json()
    assert result['pattern_count']==128 and result['amount_limit']==6
    assert result['combined_candidates']==128**2
    assert result['combined_checked']+result['combined_pruned']==128**2
    assert result['combined_pruned']>0
    assert len(result['variants'])==3 and not result['clinical_ready']
    # Independent combinatorial result: identical weekly time patterns give
    # exactly 7 distinct instants, different patterns give at least 8.
    # One half-tablet per day is forced by the synthetic constraints.
    assert all(v['objectives']=={'unresolved_count':0,'sum_absolute_relative_percent':0.0,'secondary_score':v['objectives']['secondary_score'],'distinct_medication_times':7} for v in result['variants'])
    assert all(not v['clinical_ready'] and not v['forecast_ready'] for v in result['variants'])
    b['automatic_day_hours']=[[7,8,9]]+[[7,8]]*6
    assert c.post(url(s,'multi-variants'),json=b).status_code==422


def test_extended_ranking_matches_exhaustive_candidate_recheck(setup):
    from itertools import product
    from fractions import Fraction
    from turtlewatch.planning import JointSearch,MultiSearch,Plan,Event,joint_variants,evaluate,multi_variants
    c,p,r,s=setup
    b=multi_body(); b['search_mode']='extended'
    b['optimizers'][0]['target']='176'; b['optimizers'][1]['target']='71'
    req=MultiSearch.model_validate(b)
    with connection(p) as db:
        groups=[]
        for o in sorted(req.optimizers,key=lambda o:o.ingredient_id,reverse=True):
            j=JointSearch(synthetic=True,events=req.events,timezone=req.timezone,monday=req.monday,schedules=req.schedules,optimizer=o,search_mode='extended')
            groups.append(joint_variants(db,s,j,all_candidates=True)['variants'])
        expected=[]
        for pair in product(*groups):
            rows=[row for v in pair for row in v['events'] if row['index']>=len(req.events)]
            events=[*req.events,*[Event.model_validate({k:r[k] for k in Event.model_fields}) for r in rows]]
            result=evaluate(db,s,Plan(synthetic=True,timezone=req.timezone,events=events))
            if any(x['severity'] in ('hard','evidence') for x in result['conflicts']): continue
            error=sum(abs(Fraction(v['amount_variant']['deviation']))*100/Fraction(o.target) for v,o in zip(pair,sorted(req.optimizers,key=lambda o:o.ingredient_id,reverse=True)))
            score=sum(v['amount_variant']['secondary_score'] for v in pair)
            key=(sum(x['severity']=='unknown' for x in result['conflicts']),error,score,len({r['utc'] for r in result['events'] if r['kind']=='medication'}))
            expected.append((key,result['events']))
        expected.sort(key=lambda x:x[0])
        actual=multi_variants(db,s,req)
    assert [v['events'] for v in actual['variants']]==[events for _,events in expected[:3]]
    assert [v['objectives']['sum_absolute_relative_percent'] for v in actual['variants']]==[float(key[1]) for key,_ in expected[:3]]
    assert actual['combined_pruned']>0


def test_extended_search_mode_persisted(setup):
    c,p,r,s=setup
    b=multi_body(); b['search_mode']='extended'
    w=c.post('/api/v1/simulator/workspaces',json={'synthetic':True,'label':'TEST-extended','baseline_id':r}).json()['id']
    u=f'/api/v1/planning/workspaces/{w}/save-search'
    a=c.post(u,json={'synthetic':True,'scope_id':s,'expected_revision':0,'search':b})
    assert a.status_code in (200,201),a.text
    saved=c.get(f'/api/v1/simulator/workspaces/{w}').json()['current']['payload']['planning']
    assert saved['search']['search_mode']=='extended' and saved['result']['search_mode']=='extended'


def test_extended_unresolved_large_search(setup):
    """Unknown context used to defeat the zero bound and exhaust 4096 checks."""
    c,p,r,s=setup
    b=multi_body(); b.pop('schedules'); b['automatic_day_hours']=[[7,8]]*7
    b['events']=[event('biotin')]
    for o in b['optimizers']: o['max_parts_per_day']=1
    b['search_mode']='extended'
    response=c.post(url(s,'multi-variants'),json=b)
    assert response.status_code==200,response.text
    result=response.json()
    assert result['combined_candidates']==128**2
    assert result['combined_checked']<100
    assert result['combined_checked']+result['combined_pruned']==128**2
    assert len(result['variants'])==3
    for v in result['variants']:
        assert v['objectives']['unresolved_count']==14
        assert v['objectives']['distinct_medication_times']==7
        assert not v['clinical_ready'] and not v['forecast_ready']
        assert len([c for c in v['conflicts'] if c['code']=='biotin'])==14
    # Stable original pattern ordering even though the search now uses a heap.
    hours=[[e['at'][11:13] for e in v['events'] if e.get('ingredient')=='t4'] for v in result['variants']]
    assert hours==[['07']*7,['07']*6+['08'],['07']*5+['08','07']]


def test_bounded_order_matches_full_sort_and_keeps_all_ties():
    from itertools import product
    from fractions import Fraction
    from turtlewatch.planning import bounded_candidate_order
    import random
    random.seed(17)
    def group(n):
        return [(None,None,Fraction(random.randrange(5),7),random.randrange(5),frozenset(),random.randrange(3),i) for i in range(n)]
    for groups in ([group(9)],[group(9),group(13)],[group(4),[]]):
        actual=list(bounded_candidate_order(groups)); expected=list(product(*groups))
        def prefix(rows): return tuple(sum(r[i] for r in rows) for i in (5,2,3))
        assert list(map(prefix,actual))==sorted(map(prefix,expected))
        assert sorted(tuple(r[6] for r in rows) for rows in actual)==sorted(tuple(r[6] for r in rows) for rows in expected)


def test_extended_tail_pruning_matches_exhaustive_with_unknown_context(setup):
    from itertools import product
    from fractions import Fraction
    from turtlewatch.planning import JointSearch,MultiSearch,Plan,Event,joint_variants,evaluate,multi_variants
    c,p,r,s=setup
    # Existing medication outside target week provides a nonzero baseline;
    # multiple context events exercise additive per-pair findings.
    b=multi_body(); b['search_mode']='extended'
    b['events']=[event(at='2026-12-13T07:00:00+01:00'),event('biotin'),event('lab','2026-12-14T09:00:00+01:00')]
    b['optimizers'][0]['target']='176';b['optimizers'][1]['target']='71'
    req=MultiSearch.model_validate(b)
    with connection(p) as db:
        groups=[]; ordered=sorted(req.optimizers,key=lambda o:o.ingredient_id,reverse=True)
        for o in ordered:
            j=JointSearch(synthetic=True,events=req.events,timezone=req.timezone,monday=req.monday,schedules=req.schedules,optimizer=o,search_mode='extended')
            groups.append(joint_variants(db,s,j,all_candidates=True)['variants'])
        expected=[]
        for pair in product(*groups):
            rows=[row for v in pair for row in v['events'] if row['index']>=len(req.events)]
            events=[*req.events,*[Event.model_validate({k:r[k] for k in Event.model_fields}) for r in rows]]
            result=evaluate(db,s,Plan(synthetic=True,timezone=req.timezone,events=events))
            if any(x['severity'] in ('hard','evidence') for x in result['conflicts']): continue
            error=sum(abs(Fraction(v['amount_variant']['deviation']))*100/Fraction(o.target) for v,o in zip(pair,ordered))
            score=sum(v['amount_variant']['secondary_score'] for v in pair)
            key=(sum(x['severity']=='unknown' for x in result['conflicts']),error,score,len({r['utc'] for r in result['events'] if r['kind']=='medication'}))
            expected.append((key,result['events']))
        expected.sort(key=lambda x:x[0]);actual=multi_variants(db,s,req)
    assert [v['events'] for v in actual['variants']]==[e for _,e in expected[:3]]
    assert all(v['objectives']['unresolved_count']==30 for v in actual['variants'])
    assert actual['combined_tail_pruned']>0
    assert actual['combined_checked']+actual['combined_pruned']==actual['combined_candidates']


def preview_workspace(c,record_id,scope_id,search=None):
    """Real saved synthetic multi-ingredient fixture, not a model substitute."""
    wid=c.post('/api/v1/simulator/workspaces',json={'synthetic':True,'label':'TEST-preview','baseline_id':record_id}).json()['id']
    root=f'/api/v1/planning/workspaces/{wid}'
    saved=c.post(root+'/save-search',json={'synthetic':True,'expected_revision':0,'scope_id':scope_id,'search':search if search is not None else multi_body()})
    assert saved.status_code==200,saved.text
    selected=c.post(root+'/select-variant',json={'synthetic':True,'expected_revision':1,'variant':0})
    assert selected.status_code==200,selected.text
    return wid,root


def test_model_preview_equals_saved_run_without_persistence(setup):
    c,path,record,scope_id=setup;wid,root=preview_workspace(c,record,scope_id)
    workspace=f'/api/v1/simulator/workspaces/{wid}'
    before=c.get(workspace).json();body={'synthetic':True,'confirm_chemical_assumptions':True,'duration':168}
    for suffix,b,status in [('/1/model-preview',body,409),('/2/model-preview',body|{'confirm_chemical_assumptions':False},422),('/2/model-preview',body|{'confirm_chemical_assumptions':1},422),('/2/model-preview',body|{'synthetic':False},422),('/2/model-preview',body|{'duration':24},422)]:
        assert c.post(root+suffix,json=b).status_code==status
    preview=c.post(root+'/2/model-preview',json=body);assert preview.status_code==200,preview.text
    result=preview.json()['result'];assert preview.json()['stored'] is False
    assert 'id' not in preview.json() and result['forecast'] is None and not result['clinical_ready']
    assert result['planning_context']['revision']==2 and result['planning_context']['variant']==0
    assert result['inputs_free_hormone_umol']==pytest.approx({'t4':175/798.85,'t3':70/687.43})
    assert result['diagnostics']['max_balance_error_umol']<1e-8
    assert c.get(workspace).json()==before
    with connection(path) as db:
        assert db.execute('SELECT count(*) FROM research_run').fetchone()[0]==0
        assert db.execute('SELECT count(*) FROM med_entry').fetchone()[0]==0
    persisted=c.post(root+'/2/model-run',json=body);assert persisted.status_code==201,persisted.text
    assert persisted.json()['result']==result
    with connection(path) as db:assert db.execute('SELECT count(*) FROM research_run').fetchone()[0]==1


def test_model_preview_blocks_unknown_context(setup):
    c,path,record,scope_id=setup;search=multi_body();search['events']=[event('biotin')]
    wid,root=preview_workspace(c,record,scope_id,search)
    r=c.post(root+'/2/model-preview',json={'synthetic':True,'confirm_chemical_assumptions':True,'duration':168})
    assert r.status_code==422 and 'keine Modellkopplung' in r.text
    with connection(path) as db:assert db.execute('SELECT count(*) FROM research_run').fetchone()[0]==0


def test_model_preview_rejects_revision_changed_during_calculation(setup,monkeypatch):
    c,path,record,scope_id=setup;wid,root=preview_workspace(c,record,scope_id)
    from turtlewatch import planning,simulator
    original=planning.model_run
    def concurrent_model(*args,**kwargs):
        result=original(*args,**kwargs)
        with connection(path) as other:
            other.execute('BEGIN IMMEDIATE')
            prev=simulator.revision(other,wid)
            simulator.insert(other,wid,prev['revision']+1,prev['payload'])
        return result
    monkeypatch.setattr(planning,'model_run',concurrent_model)
    r=c.post(root+'/2/model-preview',json={'synthetic':True,'confirm_chemical_assumptions':True,'duration':168})
    assert r.status_code==409 and 'während Berechnung' in r.text
    with connection(path) as db:assert db.execute('SELECT count(*) FROM research_run').fetchone()[0]==0


@pytest.mark.parametrize('pid',['henning50','henning100','thybon20'])
@pytest.mark.parametrize('kind,limit,code',[('colestyramine',240,'ion_exchanger_spacing'),('colestipol',240,'ion_exchanger_spacing'),('sevelamer',240,'ion_exchanger_spacing'),('calcium_polystyrene_sulfonate',240,'ion_exchanger_spacing'),('sodium_polystyrene_sulfonate',240,'ion_exchanger_spacing'),('sucralfate',120,'sucralfate_spacing')])
def test_dev21_new_spacing_rules(setup,pid,kind,limit,code):
    from datetime import datetime,timedelta
    c,p,r,s=setup
    start=datetime.fromisoformat('2026-12-14T08:00:00+01:00')
    for minutes in (-1,0,limit-1,limit,limit+61):
        at=(start+timedelta(minutes=minutes)).isoformat()
        result=c.post(url(s),json=body(event(product_id=pid),event(kind,at)))
        assert result.status_code==200,result.text
        a=result.json(); matches=[x for x in a['conflicts'] if x['code']==code]
        assert bool(matches)==(0<=minutes<limit)
        assert not a['clinical_ready'] and not a['forecast_ready']
        residual=[x for x in a['conflicts'] if x['code']=='unresolved_context']
        assert len(residual)==1 and residual[0]['source_revision']==2
        assert residual[0]['interaction_type']=='pharmacokinetic' and 'minimum_minutes' not in residual[0]
        if matches:
            x=matches[0]; assert x['severity']=='evidence' and x['minimum_minutes']==limit and x['actual_minutes']==minutes
            assert x['source_revision']==2 and x['document_version']=='2026-09' and x['interaction_type']=='pharmacokinetic'
            assert x['fact_id']==pid+('-sucralfate' if kind=='sucralfate' else '-ion-exchanger')


@pytest.mark.parametrize('pid',['henning50','henning100','thybon20'])
def test_dev21_ppi_no_invented_spacing(setup,pid):
    c,p,r,s=setup
    for at in ('2026-12-13T04:00:00+01:00','2026-12-14T08:00:00+01:00','2026-12-16T20:00:00+01:00'):
        a=c.post(url(s),json=body(event(product_id=pid),event('ppi',at))).json()
        matches=[x for x in a['conflicts'] if x['severity']=='unknown']
        assert len(matches)==1 and matches[0]['code']=='unresolved_context'
        x=matches[0];assert 'minimum_minutes' not in x and not a['clinical_ready']
        if pid!='thybon20':
            assert x['fact_id']==pid+'-ppi' and x['source_revision']==2 and x['interaction_type']=='pharmacokinetic'
        else: assert 'fact_id' not in x
        assert c.post(url(s,'model-run'),json=body(event(product_id=pid),event('ppi',at),confirm_chemical_assumptions=True)).status_code==422


def test_dev21_spacing_crosses_dst_and_midnight(setup):
    c,p,r,s=setup
    a=c.post(url(s),json=body(event(at='2026-03-29T01:00:00+01:00'),event('sevelamer','2026-03-29T05:00:00+02:00'))).json()
    assert next(x for x in a['conflicts'] if x['code']=='ion_exchanger_spacing')['actual_minutes']==180
    a=c.post(url(s),json=body(event(at='2026-12-13T23:00:00+01:00'),event('colestyramine','2026-12-14T03:00:00+01:00'))).json()
    assert not any(x['code']=='ion_exchanger_spacing' for x in a['conflicts'])
    assert any(x['code']=='unresolved_context' for x in a['conflicts'])


def test_dev21_joint_optimizer_and_model_gate(setup):
    c,p,r,s=setup
    b=joint_body(event('sevelamer','2026-12-14T11:00:00+01:00'))
    a=c.post(url(s,'joint-variants'),json=b);assert a.status_code==200,a.text
    result=a.json(); assert result['rejected']>0 and result['variants']
    for v in result['variants']:
        assert not any(x['severity']=='evidence' for x in v['conflicts'])
        assert any(x['code']=='unresolved_context' for x in v['conflicts']) and not v['clinical_ready']
        assert next(e for e in v['events'] if e['kind']=='medication')['at']=='2026-12-14T07:00:00+01:00'
    a=c.post(url(s,'model-run'),json=body(event(),event('sevelamer','2026-12-14T13:00:00+01:00'),confirm_chemical_assumptions=True))
    assert a.status_code==422


def test_dev21_ppi_solver_pruning_matches_exhaustive(setup):
    from itertools import product
    from fractions import Fraction
    from turtlewatch.planning import JointSearch,MultiSearch,Plan,Event,joint_variants,evaluate,multi_variants
    c,p,r,s=setup
    b=multi_body();b['search_mode']='extended';b['events']=[event('ppi','2026-12-14T12:00:00+01:00')]
    req=MultiSearch.model_validate(b)
    with connection(p) as db:
        ordered=sorted(req.optimizers,key=lambda o:o.ingredient_id,reverse=True)
        groups=[joint_variants(db,s,JointSearch(synthetic=True,events=req.events,timezone=req.timezone,monday=req.monday,schedules=req.schedules,optimizer=o,search_mode='extended'),all_candidates=True)['variants'] for o in ordered]
        expected=[]
        for pair in product(*groups):
            rows=[row for v in pair for row in v['events'] if row['index']>=len(req.events)]
            ev=[*req.events,*[Event.model_validate({k:r[k] for k in Event.model_fields}) for r in rows]]
            checked=evaluate(db,s,Plan(synthetic=True,timezone=req.timezone,events=ev))
            if any(x['severity'] in ('hard','evidence') for x in checked['conflicts']): continue
            score=(sum(x['severity']=='unknown' for x in checked['conflicts']),sum(abs(Fraction(v['amount_variant']['deviation']))*100/Fraction(o.target) for v,o in zip(pair,ordered)),sum(v['amount_variant']['secondary_score'] for v in pair),len({r['utc'] for r in checked['events'] if r['kind']=='medication'}))
            expected.append((score,checked['events']))
        expected.sort(key=lambda x:x[0]);actual=multi_variants(db,s,req)
    assert [v['events'] for v in actual['variants']]==[e for _,e in expected[:3]]
    assert actual['variants'] and all(v['objectives']['unresolved_count']==14 for v in actual['variants'])
    assert actual['combined_checked']+actual['combined_pruned']==actual['combined_candidates']


@pytest.mark.parametrize('pid',['henning50','henning100','thybon20'])
@pytest.mark.parametrize('kind,code,typ,suffix',[('biotin','biotin','lab_analytical','biotin'),('coumarin_anticoagulant','unresolved_context','pharmacodynamic','coumarin')])
def test_dev21_qualitative_types_and_no_automatic_clearance(setup,pid,kind,code,typ,suffix):
    c,p,r,s=setup
    for at in ('2026-12-13T04:00:00+01:00','2026-12-14T08:00:00+01:00','2026-12-16T20:00:00+01:00'):
        a=c.post(url(s),json=body(event(product_id=pid),event(kind,at)))
        assert a.status_code==200,a.text
        result=a.json(); findings=[x for x in result['conflicts'] if x['severity']=='unknown']
        assert len(findings)==1
        x=findings[0];assert x['code']==code and x['interaction_type']==typ and x['fact_id']==pid+'-'+suffix and x['source_revision']==2
        assert 'minimum_minutes' not in x and not result['clinical_ready'] and not result['forecast_ready']
    assert c.post(url(s,'model-run'),json=body(event(product_id=pid),event(kind),confirm_chemical_assumptions=True)).status_code==422

@pytest.mark.parametrize('pid',['henning50','henning100','thybon20'])
@pytest.mark.parametrize('kind',['sertraline','chloroquine_proguanil','rifampicin','carbamazepine','phenytoin','barbiturates','st_johns_wort'])
def test_dev22_context_rules_are_qualitative(setup,pid,kind):
    c,p,r,s=setup
    result=c.post(url(s),json=body(event(product_id=pid),event(kind,'2026-12-16T08:00:00+01:00')))
    assert result.status_code==200,result.text
    findings=result.json()['conflicts']
    matches=[f for f in findings if f.get('fact_id','').startswith(pid+'-')]
    assert len(matches)==1 and matches[0]['severity']=='unknown'
    assert matches[0]['source_revision']==3 and matches[0]['interaction_type']=='clinical_effect' and 'minimum_minutes' not in matches[0]
    assert not result.json()['clinical_ready']


def test_dev22_review_retains_saved_and_current_findings(setup):
    from unittest.mock import patch
    from turtlewatch.knowledge import RULE_IDS_V4
    c,p,r,s=setup
    with patch('turtlewatch.knowledge.RULE_IDS',RULE_IDS_V4),patch('turtlewatch.planning.RULE_VERSION','AP11-research-4'):
        saved=c.post(url(s,'save'),json=body(event(),event('sertraline','2026-12-16T08:00:00+01:00'))).json()
    u=url(s,f"plans/{saved['plan_id']}/review")
    request=dict(synthetic=True,expected_revision=1,decision='not_evaluable',source_ref='TEST-review',documented_on='2026-12-14',reason='TEST')
    response=c.post(u,json=request); assert response.status_code==201,response.text
    review=response.json()['result']['planning_review']; comparison=review['screening_comparison']
    assert comparison['saved_rule_version']=='AP11-research-4' and comparison['current_rule_version']=='AP11-research-6'
    assert comparison['saved_conflicts']==saved['result']['conflicts']
    assert comparison['saved_events']==saved['result']['events']
    assert len(comparison['current_events'])==2
    assert all(any(e['index']==i for e in comparison['current_events']) for f in review['conflicts'] for i in f['events'])
    assert comparison['current_counts']['unknown']==1 and not comparison['nominal_totals_changed']
    assert any(f.get('fact_id')=='henning50-reduced-effect' for f in review['conflicts'])
    assert not review['physician_verified'] and not review['clinical_ready']

def test_dev22_solver_context_rank_matches_exhaustive(setup):
    from itertools import product
    from fractions import Fraction
    from turtlewatch.planning import JointSearch,MultiSearch,Plan,Event,joint_variants,evaluate,multi_variants
    c,p,r,s=setup
    b=multi_body();b['search_mode']='extended';b['events']=[event('sertraline','2026-12-14T12:00:00+01:00'),event('rifampicin','2026-12-14T13:00:00+01:00')]
    req=MultiSearch.model_validate(b)
    with connection(p) as db:
        ordered=sorted(req.optimizers,key=lambda o:o.ingredient_id,reverse=True)
        groups=[joint_variants(db,s,JointSearch(synthetic=True,events=req.events,timezone=req.timezone,monday=req.monday,schedules=req.schedules,optimizer=o,search_mode='extended'),all_candidates=True)['variants'] for o in ordered]
        expected=[]
        for pair in product(*groups):
            rows=[row for v in pair for row in v['events'] if row['index']>=len(req.events)]
            ev=[*req.events,*[Event.model_validate({k:r[k] for k in Event.model_fields}) for r in rows]]
            checked=evaluate(db,s,Plan(synthetic=True,timezone=req.timezone,events=ev))
            if any(x['severity'] in ('hard','evidence') for x in checked['conflicts']): continue
            score=(sum(x['severity']=='unknown' for x in checked['conflicts']),sum(abs(Fraction(v['amount_variant']['deviation']))*100/Fraction(o.target) for v,o in zip(pair,ordered)),sum(v['amount_variant']['secondary_score'] for v in pair),len({r['utc'] for r in checked['events'] if r['kind']=='medication'}))
            expected.append((score,checked['events']))
        expected.sort(key=lambda x:x[0]);actual=multi_variants(db,s,req)
    assert [v['events'] for v in actual['variants']]==[e for _,e in expected[:3]]
    assert actual['variants'] and all(v['objectives']['unresolved_count']==28 for v in actual['variants'])
    assert actual['combined_checked']+actual['combined_pruned']==actual['combined_candidates']

@pytest.mark.parametrize('events,allowed', [([event()],True),([event('meal','2026-12-14T08:30:00+01:00')],False),([event(),event('coffee','2026-12-14T08:30:00+01:00')],False),([event(),event('sertraline','2026-12-16T08:00:00+01:00')],False)])
def test_dev23_review_preview_standalone(setup,events,allowed):
    c,p,r,s=setup
    saved=c.post(url(s,'save'),json=body(*events)).json();u=url(s,f"plans/{saved['plan_id']}")
    req=dict(synthetic=True,expected_revision=1)
    before=c.get(url(s,'history')).json()
    response=c.post(u+'/review-preview',json=req);assert response.status_code==200,response.text
    result=response.json();assert result['simulated_confirmation_allowed'] is allowed
    assert result['stored'] is False and result['clinical_ready'] is False and result['forecast_ready'] is False and result['physician_verified'] is False
    assert bool(result['blockers']) is not allowed
    assert c.get(url(s,'history')).json()==before and c.get(u+'/reviews').json()==[]
    assert c.post(u+'/review-preview',json=req|{'expected_revision':0}).status_code==409
    assert c.post(u+'/review-preview',json=req|{'synthetic':False}).status_code==422
    review=c.post(u+'/review',json=req|dict(decision='simulated_physician_confirmation',source_ref='TEST-preflight',documented_on='2026-12-14',reason='TEST'))
    assert review.status_code==(201 if allowed else 422),review.text


def test_dev23_review_preview_workspace(setup):
    c,p,r,s=setup;wid,root=preview_workspace(c,r,s)
    req=dict(synthetic=True,expected_revision=2)
    before=c.get(f'/api/v1/simulator/workspaces/{wid}').json()
    response=c.post(root+'/review-preview',json=req);assert response.status_code==200,response.text
    result=response.json();assert result['variant']==0 and result['subject_revision']==2 and result['stored'] is False
    assert not result['clinical_ready'] and not result['physician_verified']
    assert c.get(f'/api/v1/simulator/workspaces/{wid}').json()==before
    assert c.get(root+'/reviews').json()==[]
    assert c.post(root+'/review-preview',json=req|{'expected_revision':1}).status_code==409


def test_dev23_review_preview_never_authorizes_later_write(setup):
    from unittest.mock import patch
    from turtlewatch.planning import evaluate
    c,p,r,s=setup
    saved=c.post(url(s,'save'),json=body(event())).json()
    u=url(s,f"plans/{saved['plan_id']}")
    req=dict(synthetic=True,expected_revision=1)
    preview=c.post(u+'/review-preview',json=req).json()
    assert preview['simulated_confirmation_allowed'] is True
    def changed(*args,**kwargs):
        # Inject a synthetic changed screening result, not a medical rule.
        result=evaluate(*args,**kwargs)
        result['rule_version']='TEST-new-catalogue'
        result['conflicts'].append(dict(code='TEST-new-finding',severity='unknown',events=[0],message='TEST',source=None))
        return result
    with patch('turtlewatch.planning.evaluate',side_effect=changed):
        current=c.post(u+'/review-preview',json=req).json()
        assert current['simulated_confirmation_allowed'] is False
        assert any(b['stage']=='current' and b['finding']['code']=='TEST-new-finding' for b in current['blockers'])
        denied=c.post(u+'/review',json=req|dict(decision='simulated_physician_confirmation',source_ref='TEST-preflight',documented_on='2026-12-14',reason='TEST'))
        assert denied.status_code==422
    assert c.get(u+'/reviews').json()==[]

def test_event_identity_roundtrip_and_duplicate_rejection(setup):
    c,p,r,s=setup
    a=event(event_id='test-event-1')
    result=c.post(url(s),json=body(a)); assert result.status_code==200
    assert result.json()['events'][0]['event_id']=='test-event-1'
    assert c.post(url(s),json=body(a,event('coffee',event_id='test-event-1'))).status_code==422
    assert c.post(url(s),json=body(event(event_id='bad id'))).status_code==422

def test_locked_event_identity_cannot_be_substituted(setup):
    c,p,r,s=setup
    a=event(event_id='test-event-1',locked=True)
    saved=c.post(url(s,'save'),json=body(a)).json()
    def update(e,rev=1): return c.post(url(s,'save'),json=body(e,plan_id=saved['plan_id'],revision=rev))
    assert update(a|{'event_id':'other'}).status_code==409
    assert update(a|{'event_id':None}).status_code==409
    assert update(a|{'locked':False}).status_code==201
    assert update(a|{'locked':False,'half_units':2},2).status_code==201

def test_workspace_event_ids_survive_search_selection_and_locked_revisions(setup):
    c,p,r,s=setup
    w=c.post('/api/v1/simulator/workspaces',json={'synthetic':True,'label':'TEST-event-id','baseline_id':r}).json()['id']
    u=f'/api/v1/planning/workspaces/{w}/save-search'; b=multi_body()
    e=event('sleep','2026-12-14T23:00:00+01:00',event_id='sleep-1')
    def save(rev,events):
        return c.post(u,json={'synthetic':True,'expected_revision':rev,'scope_id':s,'search':b|{'events':events}})
    a=save(0,[e]); assert a.status_code==200,a.text
    plan=a.json()['payload']['planning']; assert plan['search']['events'][0]['event_id']=='sleep-1'
    assert plan['result']['variants']
    for variant in plan['result']['variants']:
        assert [x['event_id'] for x in variant['events'] if x['index']==0]==['sleep-1']
        assert all(x['event_id'] is None for x in variant['events'] if x['index']>0)
    assert save(1,[e,e]).status_code==422
    assert save(1,[e|{'event_id':'other'}]).status_code==409
    assert save(1,[e|{'locked':False}]).status_code==200
    assert save(2,[e|{'locked':False,'at':'2026-12-14T22:00:00+01:00'}]).status_code==200
    hist=c.get(f'/api/v1/simulator/workspaces/{w}/revisions').json()
    assert next(row for row in hist if row['revision']==1)['payload']['planning']['search']['events'][0]['at']==e['at']


def test_legacy_selected_variant_without_event_ids_remains_readable(setup):
    from turtlewatch.simulator import revision,insert
    c,p,r,s=setup; w,root=preview_workspace(c,r,s)
    with connection(p) as db:
        before=revision(db,w,2)['payload']
        # Append an artificial old-format payload: do not modify any existing row.
        def legacy(x):
            if isinstance(x,dict):return {k:legacy(v) for k,v in x.items() if k!='event_id'}
            if isinstance(x,list):return [legacy(v) for v in x]
            return x
        db.execute('BEGIN IMMEDIATE'); insert(db,w,3,legacy(before))
    stored=c.get(f'/api/v1/simulator/workspaces/{w}').json()['current']
    assert 'event_id' not in stored['payload']['planning']['result']['variants'][0]['events'][0]
    absorption=c.post(f'/api/v1/research/oral-absorption/{w}/3',json={'synthetic':True,'variant':0})
    assert absorption.status_code==200,absorption.text
    assert absorption.json()['forecast'] is None and not absorption.json()['clinical_ready']
    review=c.post(root+'/review-preview',json={'synthetic':True,'expected_revision':3})
    assert review.status_code==200,review.text
    assert review.json()['stored'] is False and review.json()['physician_verified'] is False
    assert c.get(f'/api/v1/simulator/workspaces/{w}').json()['current']==stored

# AP-11 integration closure: use the same catalogue and inventory through the
# complete candidate search, and recheck saved inputs before model coupling.
def set_stock(c,sid,pid,units,state='stock_add'):
    response=c.post(f'/api/v1/medications/simulations/{sid}/entries',json={
        'synthetic':True,'product_id':pid,'state':state,'half_units':units,
        'effective_at':'2026-12-13T10:00:00+01:00'})
    assert response.status_code==201,response.text


def test_dev33_amount_only_uses_scope_inventory(setup):
    c,path,record,sid=setup
    req={'synthetic':True,'ingredient_id':'t4','target':'175','enforce_stock':True,
         'max_parts_per_day':1,'choices':[{'product_id':'henning50','denominator':2,'whole_stock':1000}]}
    response=c.post(url(sid,'amount-variants'),json=req)
    assert response.status_code==200,response.text
    assert response.json()['status']=='infeasible' and not response.json()['variants']
    set_stock(c,sid,'henning50',7)
    req['choices'][0]['whole_stock']=0
    response=c.post(url(sid,'amount-variants'),json=req)
    assert response.status_code==200,response.text
    assert response.json()['variants'][0]['weekly']=='175'
    assert not response.json()['clinical_ready']


def test_dev33_enforced_inventory_is_per_ingredient_and_rechecked(setup):
    c,path,record,sid=setup
    set_stock(c,sid,'henning50',7)
    search=multi_body()
    search['optimizers'][0]['enforce_stock']=True
    search['optimizers'][0]['max_parts_per_day']=1
    search['optimizers'][1]['max_parts_per_day']=1
    result=c.post(url(sid,'multi-variants'),json=search)
    assert result.status_code==200,result.text
    candidate=result.json()['variants'][0]
    assert candidate['consumption_half_units']=={'henning50':7,'thybon20':7}
    deficits=[f for f in candidate['conflicts'] if f['code']=='stock']
    assert len(deficits)==1 and deficits[0]['product_id']=='thybon20'
    strict=search|{'optimizers':[search['optimizers'][0],search['optimizers'][1]|{'enforce_stock':True}]}
    assert c.post(url(sid,'multi-variants'),json=strict).json()['variants']==[]
    w=c.post('/api/v1/simulator/workspaces',json={'synthetic':True,'label':'TEST-stock-recheck','baseline_id':record}).json()['id']
    root=f'/api/v1/planning/workspaces/{w}'
    request={'synthetic':True,'expected_revision':0,'scope_id':sid,'search':search}
    response=c.post(root+'/save-search',json=request)
    assert response.status_code==200,response.text
    selection={'synthetic':True,'expected_revision':1,'variant':0}
    set_stock(c,sid,'henning50',1,'stock_remove')
    assert c.post(root+'/select-variant',json=selection).status_code==409
    set_stock(c,sid,'henning50',1)
    response=c.post(root+'/select-variant',json=selection)
    assert response.status_code==200,response.text
    set_stock(c,sid,'henning50',1,'stock_remove')
    preview=c.post(root+'/review-preview',json={'synthetic':True,'expected_revision':2}).json()
    assert not preview['simulated_confirmation_allowed']
    assert any(b['stage']=='current' and b['finding']['product_id']=='henning50' for b in preview['blockers'])
    assert c.post(root+'/2/model-preview',json={'synthetic':True,'confirm_chemical_assumptions':True}).status_code==422
    assert c.post(root+'/2/model-run',json={'synthetic':True,'confirm_chemical_assumptions':True}).status_code==422
    assert c.post(f'/api/v1/research/oral-absorption/{w}/2',json={'synthetic':True,'variant':0}).status_code==422
    with connection(path) as db:
        assert db.execute('SELECT count(*) FROM research_run').fetchone()[0]==0


@pytest.mark.parametrize('product,kind,suffix,typ',[
    ('henning50','antidiabetic','antidiabetic','pharmacodynamic'),
    ('henning100','amiodarone','iodine-thyroid','clinical_effect'),
    ('thybon20','iodinated_contrast','iodine-thyroid','clinical_effect'),
    ('henning50','tyrosine_kinase_inhibitor','kinase-inhibitors','clinical_effect'),
    ('thybon20','salicylate','dose-dependent','clinical_effect'),
    ('henning100','estrogen_therapy','estrogen','clinical_effect'),
    ('thybon20','lopinavir_ritonavir','protease-inhibitors','clinical_effect'),
    ('thybon20','soy','soy','pharmacokinetic'),
    ('henning50','propylthiouracil','conversion-inhibitors','pharmacokinetic'),
    ('henning100','glucocorticoid','conversion-inhibitors','pharmacokinetic'),
    ('henning50','semaglutide','semaglutide','clinical_effect'),
    ('henning100','orlistat','orlistat','clinical_effect'),
])
def test_dev33_fulltext_qualitative_rules(setup,product,kind,suffix,typ):
    c,path,record,sid=setup
    for at in ('2026-12-12T08:00:00+01:00','2026-12-14T08:00:00+01:00','2026-12-17T08:00:00+01:00'):
        response=c.post(url(sid),json=body(event(product_id=product),event(kind,at)))
        assert response.status_code==200,response.text
        result=response.json()
        matches=[f for f in result['conflicts'] if f['severity']=='unknown']
        assert len(matches)==1 and matches[0]['fact_id']==product+'-'+suffix
        finding=matches[0]
        assert finding['interaction_type']==typ and finding['source_revision']==4
        assert finding['document_version']==('April 2025' if product=='thybon20' else 'Februar 2025')
        assert 'minimum_minutes' not in finding and not result['clinical_ready'] and not result['forecast_ready']
    assert c.post(url(sid,'model-run'),json=body(event(product_id=product),event(kind),confirm_chemical_assumptions=True)).status_code==422


def test_dev33_unknown_without_specific_evidence_stays_unknown(setup):
    c,path,record,sid=setup
    for kind in ('semaglutide','beta_blocker','other'):
        response=c.post(url(sid),json=body(event(product_id='thybon20'),event(kind,'2026-12-10T08:00:00+01:00')))
        assert response.status_code==200,response.text
        matches=[x for x in response.json()['conflicts'] if x['severity']=='unknown']
        assert len(matches)==1 and 'fact_id' not in matches[0] and 'minimum_minutes' not in matches[0]


def test_dev33_uses_single_rule_inventory_snapshot(setup,monkeypatch):
    from turtlewatch import planning
    c,path,record,sid=setup
    counts={'rules':0,'stock':0}
    rules=planning.screening_rules; stock=planning.balances
    def counted_rules(db):
        counts['rules']+=1
        return rules(db)
    def counted_stock(db,scope_id):
        counts['stock']+=1
        return stock(db,scope_id)
    monkeypatch.setattr(planning,'screening_rules',counted_rules)
    monkeypatch.setattr(planning,'balances',counted_stock)
    search=multi_body();search['events']=[event('amiodarone')]
    result=c.post(url(sid,'multi-variants'),json=search)
    assert result.status_code==200,result.text
    assert counts=={'rules':1,'stock':1}
    variants=result.json()['variants']
    assert variants and all(v['objectives']['unresolved_count']==14 for v in variants)
    assert all(v['rule_version']=='AP11-research-6' for v in variants)


def test_dev33_stale_catalogue_requires_research_before_selection(setup):
    from unittest.mock import patch
    from turtlewatch.knowledge import RULE_IDS_V5
    c,path,record,sid=setup
    w=c.post('/api/v1/simulator/workspaces',json={'synthetic':True,'label':'TEST-rule-recheck','baseline_id':record}).json()['id']
    root=f'/api/v1/planning/workspaces/{w}'
    with patch('turtlewatch.knowledge.RULE_IDS',RULE_IDS_V5),patch('turtlewatch.planning.RULE_VERSION','AP11-research-5'):
        result=c.post(root+'/save-search',json={'synthetic':True,'expected_revision':0,'scope_id':sid,'search':multi_body()})
        assert result.status_code==200,result.text
    before=c.get(f'/api/v1/simulator/workspaces/{w}').json()
    assert c.post(root+'/select-variant',json={'synthetic':True,'expected_revision':1,'variant':0}).status_code==409
    assert c.get(f'/api/v1/simulator/workspaces/{w}').json()==before


def test_dev33_saved_finding_cannot_disappear_in_model_gate(setup,monkeypatch):
    from turtlewatch import planning
    c,path,record,sid=setup
    original=planning.evaluate
    def historical(*args,**kwargs):
        result=original(*args,**kwargs)
        if any(e['kind']=='medication' for e in result['events']):
            result['conflicts'].append({'code':'TEST-historical','events':[0],'severity':'unknown','source':None,'message':'TEST'})
        return result
    # Artificial historical evidence only. Never change the actual rule catalogue.
    with monkeypatch.context() as m:
        m.setattr(planning,'evaluate',historical)
        w,root=preview_workspace(c,record,sid)
    req={'synthetic':True,'confirm_chemical_assumptions':True,'duration':168}
    assert c.post(root+'/2/model-preview',json=req).status_code==422
    assert c.post(root+'/2/model-run',json=req).status_code==422
    assert c.post(f'/api/v1/research/oral-absorption/{w}/2',json={'synthetic':True,'variant':0}).status_code==422
    review=c.post(root+'/review-preview',json={'synthetic':True,'expected_revision':2}).json()
    assert any(b['stage']=='saved' and b['finding']['code']=='TEST-historical' for b in review['blockers'])
    with connection(path) as db:
        assert db.execute('SELECT count(*) FROM research_run').fetchone()[0]==0


def test_dev33_redistribution_with_equal_total_blocks_models(setup,monkeypatch):
    from turtlewatch import planning
    c,path,record,sid=setup
    w,root=preview_workspace(c,record,sid)
    original=planning.evaluate
    def changed(*args,**kwargs):
        result=original(*args,**kwargs)
        rows=[e for e in result['events'] if e.get('ingredient')=='t4']
        rows[0]['nominal_ug']='20.0'; rows[1]['nominal_ug']='30.0'
        return result
    monkeypatch.setattr(planning,'evaluate',changed)
    review=c.post(root+'/review-preview',json={'synthetic':True,'expected_revision':2}).json()
    assert {'code':'nominal_events_changed','stage':'comparison'} in review['blockers']
    assert not review['simulated_confirmation_allowed']
    req={'synthetic':True,'confirm_chemical_assumptions':True,'duration':168}
    assert c.post(root+'/2/model-preview',json=req).status_code==422
    assert c.post(f'/api/v1/research/oral-absorption/{w}/2',json={'synthetic':True,'variant':0}).status_code==422

# AP11 final integration: model calculations must not use a mixture of
# pre- and post-calculation data. Changes below are artificial concurrent
# transactions, never patient data or changes to the medical rules themselves.
@pytest.mark.parametrize('operation',['preview','persisted','absorption'])
def test_model_postflight_rejects_concurrent_binding_stock_change(setup,monkeypatch,operation):
    from turtlewatch import planning, absorption
    from turtlewatch.health import now
    from uuid import uuid4
    c,path,record,sid=setup
    search=multi_body()
    search['optimizers'][0]['enforce_stock']=True
    search['optimizers'][0]['max_parts_per_day']=1
    set_stock(c,sid,'henning50',7)
    wid,root=preview_workspace(c,record,sid,search)
    before=c.get(f'/api/v1/simulator/workspaces/{wid}').json()
    # Run the genuine integration, then simulate a stock transaction before
    # the result can be returned or saved.
    module,name=(absorption,'run') if operation=='absorption' else (planning,'model_run')
    original=getattr(module,name)
    def concurrent(*args,**kwargs):
        result=original(*args,**kwargs)
        with connection(path) as other:
            other.execute('BEGIN IMMEDIATE')
            other.execute('INSERT INTO med_entry VALUES (?,?,?,?,?,?,?)',
                          (str(uuid4()),sid,'henning50','stock_remove',1,now(),now()))
        return result
    monkeypatch.setattr(module,name,concurrent)
    if operation=='absorption':
        response=c.post(f'/api/v1/research/oral-absorption/{wid}/2',json={'synthetic':True,'variant':0})
    else:
        endpoint='model-preview' if operation=='preview' else 'model-run'
        response=c.post(root+'/2/'+endpoint,json={'synthetic':True,'confirm_chemical_assumptions':True})
    assert response.status_code==409,response.text
    assert 'während Berechnung' in response.text
    assert c.get(f'/api/v1/simulator/workspaces/{wid}').json()==before
    with connection(path) as db:
        assert db.execute('SELECT count(*) FROM research_run').fetchone()[0]==0


@pytest.mark.parametrize('operation',['persisted','absorption'])
def test_current_model_cannot_silently_become_historical(setup,monkeypatch,operation):
    from turtlewatch import planning,absorption,simulator
    c,path,record,sid=setup
    wid,root=preview_workspace(c,record,sid)
    module,name=(absorption,'run') if operation=='absorption' else (planning,'model_run')
    original=getattr(module,name)
    def concurrent(*args,**kwargs):
        result=original(*args,**kwargs)
        with connection(path) as other:
            other.execute('BEGIN IMMEDIATE')
            prev=simulator.revision(other,wid)
            simulator.insert(other,wid,prev['revision']+1,prev['payload'])
        return result
    monkeypatch.setattr(module,name,concurrent)
    if operation=='absorption':
        response=c.post(f'/api/v1/research/oral-absorption/{wid}/2',json={'synthetic':True,'variant':0})
    else:
        response=c.post(root+'/2/model-run',json={'synthetic':True,'confirm_chemical_assumptions':True})
    assert response.status_code==409,response.text
    assert 'während Berechnung' in response.text
    with connection(path) as db:
        assert db.execute('SELECT count(*) FROM research_run').fetchone()[0]==0


def test_explicit_historical_research_run_still_supported(setup):
    c,path,record,sid=setup
    wid,root=preview_workspace(c,record,sid)
    workspace=f'/api/v1/simulator/workspaces/{wid}'
    changed=c.post(workspace+'/save',json={'synthetic':True,'expected_revision':2})
    assert changed.status_code==200,changed.text
    before=c.get(workspace).json()
    req={'synthetic':True,'confirm_chemical_assumptions':True}
    assert c.post(root+'/2/model-preview',json=req).status_code==409
    response=c.post(root+'/2/model-run',json=req)
    assert response.status_code==201,response.text
    assert response.json()['result']['planning_context']['revision']==2
    absorption=c.post(f'/api/v1/research/oral-absorption/{wid}/2',json={'synthetic':True,'variant':0})
    assert absorption.status_code==200,absorption.text
    assert absorption.json()['context']['revision']==2
    assert c.get(workspace).json()==before


def test_model_rechecks_exact_rule_identities_even_without_conflicts(setup,monkeypatch):
    from turtlewatch import planning,knowledge
    c,path,record,sid=setup
    original=planning.model_run
    def concurrent(*args,**kwargs):
        result=original(*args,**kwargs)
        # Artificial active catalogue change with unchanged display version.
        # Existing immutable source/fact records remain untouched.
        monkeypatch.setattr(knowledge,'RULE_IDS',knowledge.RULE_IDS_V5)
        return result
    monkeypatch.setattr(planning,'model_run',concurrent)
    response=c.post(url(sid,'model-run'),json=body(event(),confirm_chemical_assumptions=True,duration=24))
    assert response.status_code==409,response.text
    with connection(path) as db:
        assert db.execute('SELECT count(*) FROM research_run').fetchone()[0]==0

# One recurring schedule implementation for medication inventory and the
# explicit synthetic plan. No writes or automatic therapeutic changes.
def registry_plan(**updates):
    return {'synthetic':True,'state':'simulated','parts':[{'product_id':'henning50','half_units':1}],
            'start':'2026-12-14','end':'2026-12-20','times':['08:00'],
            'weekdays':list(range(7)),'interval_days':1}|updates


def project_registry(c,sid,**updates):
    return c.post(url(sid,'project-medication-plans'),json={'synthetic':True,'start':'2026-12-14','days':7,'timezone':'Europe/Berlin'}|updates)


def test_registry_projection_recurrence_source_and_read_only(setup):
    c,path,record,sid=setup
    original=registry_plan(state='planned',parts=[{'product_id':'henning50','half_units':1},{'product_id':'thybon20','half_units':2}],
                           start='2026-12-08',end='2026-12-16',weekdays=[0,2,4],times=['08:00','12:00'],interval_days=2)
    source=c.post(f'/api/v1/medications/records/{record}/plans',json=original)
    assert source.status_code==201,source.text
    sim=c.post('/api/v1/health/simulations',json={'synthetic':True,'label':'TEST-projection','baseline_id':record}).json()['id']
    registry=f'/api/v1/medications/simulations/{sim}'
    before=c.get(registry).json();base_before=c.get(f'/api/v1/medications/records/{record}').json()
    r=project_registry(c,sim);assert r.status_code==200,r.text
    p=r.json();assert not p['stored'] and not p['clinical_ready'] and not p['forecast_ready']
    # From Tue 8 Dec, Mon 14 and Wed 16 are offsets 6/8; Fri 18
    # is after the phase. Two times and two products on each day.
    assert len(p['events'])==8 and all(e['locked'] for e in p['events'])
    assert {e['at'] for e in p['events']}=={f'2026-12-{day}T{h}:00:00+01:00' for day in (14,16) for h in ('08','12')}
    assert len({e['event_id'] for e in p['events']})==8
    assert {o['snapshot_plan_id'] for o in p['origins']}=={source.json()['id']}
    assert {o['source_plan_id'] for o in p['origins']}=={before['plans'][0]['id']}
    assert p['screening']['consumption_half_units']=={'henning50':4,'thybon20':8}
    demand=c.get(registry+'/projection?start=2026-12-14&days=7').json()['demand_half_units']
    assert demand==p['screening']['consumption_half_units']
    assert project_registry(c,sim).json()==p
    assert c.get(registry).json()==before
    assert c.get(f'/api/v1/medications/records/{record}').json()==base_before
    assert c.get(url(sim,'history')).json()==[]


def test_registry_projection_only_active_source_revisions(setup):
    c,path,record,sid=setup
    registry=f'/api/v1/medications/simulations/{sid}/plans'
    old=c.post(registry,json=registry_plan()).json()
    first=project_registry(c,sid).json()
    new=c.post(registry,json=registry_plan(supersedes=old['id'],times=['09:00'],parts=[{'product_id':'henning100','half_units':1}]))
    assert new.status_code==201,new.text
    second=project_registry(c,sid).json()
    assert len(first['events'])==len(second['events'])==7
    assert {e['product_id'] for e in second['events']}=={'henning100'}
    assert {o['source_plan_id'] for o in second['origins']}=={new.json()['id']}
    assert not ({e['event_id'] for e in first['events']}&{e['event_id'] for e in second['events']})
    assert c.get(url(sid,'history')).json()==[]


@pytest.mark.parametrize('day',['2026-03-29','2026-10-25'])
def test_registry_projection_refuses_ambiguous_or_missing_dst_time(setup,day):
    c,path,record,sid=setup
    r=c.post(f'/api/v1/medications/simulations/{sid}/plans',json=registry_plan(start=day,end=day,times=['02:30']))
    assert r.status_code==201,r.text
    result=project_registry(c,sid,start=day,days=1)
    assert result.status_code==422 and 'ausdrücklich festlegen' in result.text
    assert c.get(url(sid,'history')).json()==[]


def test_registry_projection_crosses_dst_with_real_offsets(setup):
    c,path,record,sid=setup
    assert c.post(f'/api/v1/medications/simulations/{sid}/plans',json=registry_plan(start='2026-03-28',end='2026-03-30')).status_code==201
    p=project_registry(c,sid,start='2026-03-28',days=3).json()
    assert [e['at'] for e in p['events']]==['2026-03-28T08:00:00+01:00','2026-03-29T08:00:00+02:00','2026-03-30T08:00:00+02:00']
    assert p['screening']['events'][1]['utc']=='2026-03-29T06:00:00+00:00'


def test_registry_projection_empty_invalid_scope_and_limit(setup):
    c,path,record,sid=setup
    p=project_registry(c,sid).json();assert p['events']==[] and p['screening'] is None
    assert project_registry(c,record).status_code==404
    for bad in ({'synthetic':False},{'days':0},{'days':29},{'timezone':'unknown'},{'start':'9999-12-31','days':7}):
        assert project_registry(c,sid,**bad).status_code==422
    r=c.post(f'/api/v1/medications/simulations/{sid}/plans',json=registry_plan(end='2027-01-10',times=[f'{h:02d}:00' for h in range(12)]))
    assert r.status_code==201,r.text
    assert project_registry(c,sid,days=28).status_code==422


def test_registry_projection_integrates_optimizer_and_saved_model(setup):
    c,path,record,sid=setup
    assert c.post(f'/api/v1/medications/simulations/{sid}/plans',json=registry_plan()).status_code==201
    imported=project_registry(c,sid).json()['events']
    search=multi_body();search['events']=imported
    # The existing T4 events cannot be silently doubled by the optimizer.
    assert c.post(url(sid,'multi-variants'),json=search).status_code==422
    search['optimizers']=[search['optimizers'][1]]
    wid,root=preview_workspace(c,record,sid,search)
    saved=c.get(f'/api/v1/simulator/workspaces/{wid}').json()['current']['payload']['planning']
    assert saved['search']['events']==imported
    variant=saved['result']['variants'][saved['selected']]
    assert {e['event_id'] for e in variant['events'] if e['ingredient']=='t4'}=={e['event_id'] for e in imported}
    assert all(e['locked'] for e in variant['events'] if e['ingredient']=='t4')
    assert variant['nominal_totals_ug']=={'t4':'175.0','t3':'70.0'}
    result=c.post(root+'/2/model-preview',json={'synthetic':True,'confirm_chemical_assumptions':True})
    assert result.status_code==200,result.text
    assert result.json()['result']['inputs_free_hormone_umol']==pytest.approx({'t4':175/798.85,'t3':70/687.43})
    assert not result.json()['result']['clinical_ready']
    with connection(path) as db:
        assert db.execute('SELECT count(*) FROM research_run').fetchone()[0]==0

@pytest.mark.parametrize('context_count,expect_variant', [(193,True),(194,False)])
def test_joint_event_limit_rejects_candidate_not_search(setup,context_count,expect_variant):
    from datetime import datetime,timedelta
    c,p,r,s=setup
    # Distinct synthetic sleep markers do not add drug interaction rules.
    start=datetime.fromisoformat('2026-12-14T00:00:00+01:00')
    events=[event('sleep',(start+timedelta(minutes=i)).isoformat()) for i in range(context_count)]
    b=joint_body(*events)
    b['schedules']=b['schedules'][:1]
    b['optimizer'].update(target='525',max_parts_per_day=2,choices=[{'product_id':'henning50','denominator':2},{'product_id':'henning100','denominator':2}])
    result=c.post(url(s,'joint-variants'),json=b)
    assert result.status_code==200,result.text
    result=result.json()
    assert result['event_budget']==200-context_count
    assert result['event_limit_rejected']==0
    assert bool(result['variants']) is expect_variant
    assert result['clinical_ready'] is False
    assert all(len(v['events'])<=200 for v in result['variants'])
    if expect_variant:
        assert len(result['variants'][0]['events'])==200
        assert result['variants'][0]['weekly_nominal_ug']['2026-12-14']['t4']=='525.0'
    else:
        assert result['status']=='no_candidate'


def test_multi_reserves_other_group_event_budget(setup):
    from datetime import datetime,timedelta
    c,p,r,s=setup
    start=datetime.fromisoformat('2026-12-14T00:00:00+01:00')
    b=multi_body()
    b['events']=[event('sleep',(start+timedelta(minutes=i)).isoformat()) for i in range(186)]
    b['schedules']=b['schedules'][:1]
    b['optimizers'][0].update(target='525',max_parts_per_day=2,choices=[{'product_id':'henning50','denominator':2},{'product_id':'henning100','denominator':2}])
    response=c.post(url(s,'multi-variants'),json=b)
    assert response.status_code==200,response.text
    result=response.json()
    assert result['variants'] and not result['clinical_ready']
    assert all(len(v['events'])==200 for v in result['variants'])
    assert result['variants'][0]['weekly_nominal_ug']['2026-12-14']=={'t4':'525.0','t3':'70.0'}


def test_general_candidate_order_against_cartesian_reference():
    from itertools import product
    from fractions import Fraction
    from random import Random
    from turtlewatch.planning import bounded_candidate_order
    rng=Random(368)
    def group(n):
        return [(None,None,Fraction(rng.randrange(5),7),rng.randrange(5),frozenset(),rng.randrange(3),i) for i in range(n)]
    def prefix(rows):
        return tuple(sum(r[i] for r in rows) for i in (5,2,3))
    for sizes in ((3,4,5),(2,3,2,4),(1,)*8,(2,)*8,(2,0,3)):
        groups=[group(n) for n in sizes]
        expected=list(product(*groups)); actual=list(bounded_candidate_order(groups))
        assert list(map(prefix,actual))==sorted(map(prefix,expected))
        assert sorted(tuple(r[6] for r in rows) for rows in actual)==sorted(tuple(r[6] for r in rows) for rows in expected)


def three_group_test_request(path):
    # Deliberately fictitious catalogue entry, confined to a temporary DB.
    # Not seeded by the application, not a medical product or recommendation.
    import json
    with connection(path) as db:
        db.execute('INSERT INTO ingredient VALUES (?,?,?)',('test-third','TEST third','TEST only'))
        db.execute('INSERT INTO product VALUES (?,?,?,?,?,?,?)',('test-third-10','test-third','TEST tablet',10,'µg',1,json.dumps({'status':'test_only'})))
    b=multi_body()
    b['optimizers'].append({'synthetic':True,'ingredient_id':'test-third','choices':[{'product_id':'test-third-10','denominator':1}],'target':'70','max_parts_per_day':1})
    return b


def test_general_multi_search_synthetic_third_group_and_editor_guard(setup):
    c,p,r,s=setup
    b=three_group_test_request(p)
    a=c.post(url(s,'multi-variants'),json=b)
    assert a.status_code==200,a.text
    result=a.json(); assert result['variants'] and not result['clinical_ready']
    for variant in result['variants']:
        assert len(variant['amount_variants'])==3
        assert variant['weekly_nominal_ug']['2026-12-14']['test-third']=='70.0'
        assert sum(x['code']=='unverified_product' for x in variant['conflicts'])==7
        assert not variant['clinical_ready']
    b['optimizers'].reverse()
    assert c.post(url(s,'multi-variants'),json=b).json()==result
    w=c.post('/api/v1/simulator/workspaces',json={'synthetic':True,'label':'TEST-general','baseline_id':r}).json()['id']
    a=c.post(f'/api/v1/planning/workspaces/{w}/save-search',json={'synthetic':True,'expected_revision':0,'scope_id':s,'search':b})
    assert a.status_code==422,a.text
    a=c.post(url(s,'model-run'),json=body(event(product_id='test-third-10',half_units=2),confirm_chemical_assumptions=True))
    assert a.status_code==422,a.text
    with connection(p) as db:
        assert db.execute('SELECT count(*) FROM research_run').fetchone()[0]==0
        assert db.execute('SELECT count(*) FROM med_entry').fetchone()[0]==0


@pytest.mark.parametrize('catalog_change',["UPDATE product SET strength=75 WHERE id='henning50'", "UPDATE ingredient SET chemical_form='TEST modified form' WHERE id='t4'"])
def test_chemical_identity_change_blocks_selection_and_model_coupling(setup,catalog_change):
    c,path,record,sid=setup
    wid,root=preview_workspace(c,record,sid)
    workspace=f'/api/v1/simulator/workspaces/{wid}'
    before=c.get(workspace).json()
    with connection(path) as db:
        db.execute(catalog_change)
    screened=c.post(url(sid),json=body(event())).json()
    assert screened['events'][0]['rounded_equivalent_ug'] is None
    assert any(x['code']=='unverified_product' and x['severity']=='unknown' for x in screened['conflicts'])
    assert c.post(root+'/select-variant',json={'synthetic':True,'expected_revision':2,'variant':0}).status_code==409
    assert c.post(root+'/2/model-preview',json={'synthetic':True,'confirm_chemical_assumptions':True}).status_code==422
    assert c.post(f'/api/v1/research/oral-absorption/{wid}/2',json={'synthetic':True,'variant':0}).status_code==422
    assert c.get(workspace).json()==before
    with connection(path) as db:
        assert db.execute('SELECT count(*) FROM research_run').fetchone()[0]==0


def test_general_multi_extended_matches_exhaustive_reference(setup,monkeypatch):
    from itertools import product
    from fractions import Fraction
    from turtlewatch import planning
    c,p,r,s=setup
    b=three_group_test_request(p)
    b['search_mode']='extended'
    b['events']=[event('biotin','2026-12-14T12:00:00+01:00')]
    req=planning.MultiSearch.model_validate(b)
    with connection(p) as db:
        ordered=sorted(req.optimizers,key=lambda o:o.ingredient_id,reverse=True)
        groups=[planning.joint_variants(db,s,planning.JointSearch(synthetic=True,events=req.events,timezone=req.timezone,monday=req.monday,schedules=req.schedules,optimizer=o,search_mode='extended'),all_candidates=True,reserved_events=14)['variants'] for o in ordered]
        expected=[]
        for indices in product(*(range(len(g)) for g in groups)):
            variants=[g[i] for g,i in zip(groups,indices)]
            rows=[row for v in variants for row in v['events'] if row['index']>=len(req.events)]
            events=[*req.events,*[planning.Event.model_validate({k:r[k] for k in planning.Event.model_fields}) for r in rows]]
            if len(events)>200: continue
            screened=planning.evaluate(db,s,planning.Plan(synthetic=True,timezone=req.timezone,events=events))
            if any(x['severity'] in ('hard','evidence') for x in screened['conflicts']): continue
            rank=(sum(x['severity']=='unknown' for x in screened['conflicts']),sum(abs(Fraction(v['amount_variant']['deviation']))*100/Fraction(o.target) for v,o in zip(variants,ordered)),sum(v['amount_variant']['secondary_score'] for v in variants),len({r['utc'] for r in screened['events'] if r['kind']=='medication'}),indices)
            expected.append((rank,screened['events']))
        expected.sort(key=lambda x:x[0])
    result=c.post(url(s,'multi-variants'),json=b)
    assert result.status_code==200,result.text
    result=result.json()
    assert [v['events'] for v in result['variants']]==[e for _,e in expected[:3]]
    assert result['combined_checked']+result['combined_pruned']==result['combined_candidates']
    monkeypatch.setattr(planning,'MAX_COMBINED_RANK_VISITS',1)
    result=c.post(url(s,'multi-variants'),json=b)
    assert result.status_code==422 and 'Suchbudget' in result.text
