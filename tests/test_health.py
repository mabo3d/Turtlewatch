import sqlite3
import pytest
from fastapi.testclient import TestClient
from turtlewatch.main import create_app
from turtlewatch.db import connection,migrate

@pytest.fixture
def c(tmp_path):
    with TestClient(create_app(tmp_path/'synthetic.sqlite3')) as client: yield client

def record(c):
    r=c.post('/api/v1/health/records',json={'label':'TEST-A','synthetic':True}); assert r.status_code==201,r.text
    return r.json()['id']
def event(data=None,**kw):
    return {'synthetic':True,'effective_at':'2026-01-02T12:00:00+01:00','source':{'kind':'synthetic_manual','reference':'TEST-SOURCE'},'data':data or {'kind':'lab','analyte':'TEST-ANALYTE','quantity':{'value':'2.50','unit':'mIU/L'}},**kw}
def url(s,namespace='records'): return f'/api/v1/health/{namespace}/{s}/events'
def add(c,s,body=None,namespace='records'):
    r=c.post(url(s,namespace),json=body or event()); assert r.status_code==201,r.text; return r.json()
def sim(c,s):
    r=c.post('/api/v1/health/simulations',json={'label':'TEST-SIM','synthetic':True,'baseline_id':s}); assert r.status_code==201,r.text; return r.json()['id']
def test_migration(tmp_path):
    p=tmp_path/'old.sqlite3'
    with sqlite3.connect(p) as db:
        db.execute('CREATE TABLE settings (id INTEGER PRIMARY KEY,language_level INTEGER,revision INTEGER)'); db.execute('INSERT INTO settings VALUES (1,3,7)'); db.execute('PRAGMA user_version=1')
    migrate(p); migrate(p)
    with connection(p) as db:
        assert tuple(db.execute('SELECT * FROM settings').fetchone())==(1,3,7,'de')
        assert db.execute('PRAGMA user_version').fetchone()[0]==8
        assert not db.execute('PRAGMA foreign_key_check').fetchall()
def test_history(c):
    s=record(c); first=add(c,s); second=add(c,s,event(review='confirmed',supersedes=first['id']))
    assert first['effective_at']=='2026-01-02T11:00:00.000000+00:00'
    assert first['source']['reference']=='TEST-SOURCE'
    assert c.get(url(s)).json()==[second]
    assert len(c.get(url(s)+'?history=true').json())==2
    assert c.post(url(s),json=event(supersedes=first['id'])).status_code==409
    assert c.post(url(record(c)),json=event(supersedes=second['id'])).status_code==422

def test_isolation(c):
    s=record(c); first=add(c,s); sid=sim(c,s)
    snap=c.get(url(sid,'simulations')).json()[0]; assert snap['id']!=first['id']; assert snap['source']['snapshot_event_id']==first['id']
    add(c,sid,event(supersedes=snap['id'],review='rejected'),'simulations')
    assert c.get(url(s)).json()==[first]
    add(c,s,event(supersedes=first['id'],review='confirmed'))
    assert c.get(url(sid,'simulations')).json()[0]['review']=='rejected'
    assert c.get(url(sid)).status_code==404
    assert c.post(url(s,'simulations'),json=event()).status_code==404
    assert c.post(url(sid,'simulations'),json=event(supersedes=first['id'])).status_code==422

@pytest.mark.parametrize('data',[{'kind':'profile','age_years':42},{'kind':'diagnosis','name':'TEST-D','state':'suspected'},{'kind':'symptom','name':'TEST-S','severity':4,'wellbeing':6},{'kind':'measure','name':'TEST-M'},{'kind':'target','analyte':'TEST-A','category':'wellbeing','bounds':{'low':{'value':'1','unit':'X'}},'basis':'TEST-B'},{'kind':'medication','name':'TEST-M','amount':{'value':'1','unit':'µg'},'state':'planned'}])
def test_types(c,data):
    s=record(c); assert add(c,s,event(data))['data']['kind']==data['kind']
@pytest.mark.parametrize('synthetic',[False,1,'true',None])
def test_synthetic_gate(c,synthetic):
    assert c.post('/api/v1/health/records',json={'label':'TEST-A','synthetic':synthetic}).status_code==422
    s=record(c); assert c.post(url(s),json=event(synthetic=synthetic)).status_code==422

def test_units(c):
    u='/api/v1/health/convert'; r=c.post(u,json={'quantity':{'value':'0.125','unit':'mg'},'to_unit':'µg'}); assert r.status_code==200; assert r.json()['converted']['value']=='125'
    for unit in ['mL','unknown','pmol/L']:
        assert c.post(u,json={'quantity':{'value':'1','unit':'mg'},'to_unit':unit}).status_code==422

def test_invalid(c):
    s=record(c)
    for data in [{'kind':'lab','analyte':'TEST','quantity':{'value':'NaN','unit':'X'}},{'kind':'lab','analyte':'TEST','quantity':{'value':'1','unit':'X'},'reference_range':{'low':{'value':'2','unit':'Y'}}},{'kind':'symptom','name':'TEST','severity':11}]:
        assert c.post(url(s),json=event(data)).status_code==422
    assert c.post(url(s),json=event(effective_at='2026-01-01T12:00:00')).status_code==422
    assert c.get(url(s)).json()==[]
def test_medication_boundary(c):
    s=record(c); sid=sim(c,s); d={'kind':'medication','name':'TEST-M','amount':{'value':'1','unit':'µg'},'state':'simulated'}
    assert c.post(url(s),json=event(d)).status_code==422
    add(c,sid,event(d),'simulations'); d['state']='taken'; assert c.post(url(sid,'simulations'),json=event(d)).status_code==422

def test_database_constraints(tmp_path):
    p=tmp_path/'db'; migrate(p)
    with TestClient(create_app(p)) as c:
        s=record(c); e=add(c,s); other=record(c)
    with connection(p) as db:
        with pytest.raises(sqlite3.IntegrityError): db.execute('UPDATE health_event SET review=? WHERE id=?',('confirmed',e['id']))
        with pytest.raises(sqlite3.IntegrityError): db.execute('INSERT INTO health_event SELECT ?,?,kind,effective_at,recorded_at,payload,source,review,id FROM health_event WHERE id=?',('new',other,e['id']))
