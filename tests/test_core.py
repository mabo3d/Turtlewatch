import sqlite3
import pytest
from fastapi.testclient import TestClient
from turtlewatch.main import create_app, normalize_host
from turtlewatch.db import migrate, connection

@pytest.fixture
def client(tmp_path):
    with TestClient(create_app(tmp_path/'test.sqlite3')) as c:
        yield c

def test_status(client):
    r=client.get('/api/v1/status'); assert r.status_code==200
    assert r.json()['clinical_ready'] is False
    assert all(m['status']=='planned' for m in r.json()['modules'])
def test_static(client):
    assert 'Turtlewatch' in client.get('/').text
    for name in ['app.js','state.js','style.css']:
        assert client.get('/static/'+name).status_code==200
    assert client.get('/').headers['cache-control']=='no-store'
def test_settings(client):
    assert client.get('/api/v1/settings').json()=={'language_level':2,'display_language':'de','revision':0}
    assert client.put('/api/v1/settings',json={'language_level':3,'display_language':'en','revision':0}).json()=={'language_level':3,'display_language':'en','revision':1}
    assert client.get('/api/v1/settings').json()['language_level']==3
@pytest.mark.parametrize('body',[{'language_level':0,'revision':0},{'language_level':4,'revision':0},{'language_level':'2','revision':0},{'language_level':True,'revision':0},{'language_level':2,'revision':-1},{'language_level':2,'revision':0,'clinical_ready':True},{}])
def test_validation(client,body):
    assert client.put('/api/v1/settings',json=body).status_code==422
    assert client.get('/api/v1/settings').json()['revision']==0
def test_conflict(client):
    assert client.put('/api/v1/settings',json={'language_level':1,'display_language':'original','revision':0}).status_code==200
    assert client.put('/api/v1/settings',json={'language_level':3,'display_language':'de','revision':0}).status_code==409
    assert client.get('/api/v1/settings').json()['language_level']==1
def test_origin(client):
    assert client.put('/api/v1/settings',json={'language_level':1,'display_language':'de','revision':0},headers={'Origin':'https://foreign.example'}).status_code==403
    assert client.put('/api/v1/settings',json={'language_level':1,'display_language':'de','revision':0},headers={'Origin':'http://testserver'}).status_code==200
    assert client.get('/',headers={'Host':'foreign.example'}).status_code==400
def test_content_type(client):
    assert client.put('/api/v1/settings',content='{}').status_code==415
def test_persistence(tmp_path):
    path=tmp_path/'db.sqlite3'
    with TestClient(create_app(path)) as c:
        c.put('/api/v1/settings',json={'language_level':1,'display_language':'de','revision':0})
    with TestClient(create_app(path)) as c:
        assert c.get('/api/v1/settings').json()=={'language_level':1,'display_language':'de','revision':1}
def test_future_schema(tmp_path):
    path=tmp_path/'db.sqlite3'; migrate(path)
    with connection(path) as db: db.execute('PRAGMA user_version=999')
    with pytest.raises(RuntimeError): migrate(path)
    with connection(path) as db: assert db.execute('PRAGMA user_version').fetchone()[0]==999
def test_rollback(tmp_path):
    path=tmp_path/'db.sqlite3'; migrate(path)
    with pytest.raises(sqlite3.IntegrityError):
        with connection(path) as db:
            db.execute('UPDATE settings SET language_level=1')
            db.execute('UPDATE settings SET language_level=8')
    with connection(path) as db: assert db.execute('SELECT language_level FROM settings').fetchone()[0]==2
def test_schema(client):
    assert '/api/v1/settings' in client.get('/api/v1/schema').json()['paths']

def test_custom_allowed_hosts(tmp_path, monkeypatch):
    monkeypatch.setenv('TURTLEWATCH_ALLOWED_HOSTS','localhost,testserver,ipad-a.local,ipad-b.local')
    with TestClient(create_app(tmp_path/'hosts.sqlite3')) as c:
        assert c.get('/',headers={'Host':'ipad-a.local'}).status_code==200
        assert c.get('/',headers={'Host':'ipad-b.local'}).status_code==200
        assert c.get('/',headers={'Host':'foreign.example'}).status_code==400

def test_allowed_hosts_normalizes_urls_and_ports(tmp_path, monkeypatch):
    monkeypatch.setenv('TURTLEWATCH_ALLOWED_HOSTS','http://ipad-a.local:8765,https://ipad-b.local,192.168.0.51:8000,[::1]:8765')
    with TestClient(create_app(tmp_path/'hosts-normalized.sqlite3')) as c:
        assert c.get('/',headers={'Host':'ipad-a.local'}).status_code==200
        assert c.get('/',headers={'Host':'ipad-b.local'}).status_code==200
        assert c.get('/',headers={'Host':'192.168.0.51'}).status_code==200
        assert c.get('/',headers={'Host':'foreign.example'}).status_code==400

def test_normalize_host():
    assert normalize_host('http://ipad-a.local:8765')=='ipad-a.local'
    assert normalize_host('https://ipad-b.local/path')=='ipad-b.local'
    assert normalize_host('192.168.0.51:8000')=='192.168.0.51'
    assert normalize_host('[::1]')=='[::1]'
    assert normalize_host('[::1]:8765')=='[::1]'
    assert normalize_host('IPAD-A.LOCAL')=='ipad-a.local'
    assert normalize_host('')==''

def test_app_reset_clears_synthetic_state_but_keeps_catalog(client, tmp_path):
    with connection(tmp_path/'test.sqlite3') as db:
        db.execute("INSERT INTO ingredient VALUES ('test-custom', 'Custom', 'test')")
    baseline=client.post('/api/v1/health/records',json={'synthetic':True,'label':'TEST-RESET'}).json()['id']
    event={'synthetic':True,'effective_at':'2026-01-02T12:00:00+01:00','source':{'kind':'synthetic_manual','reference':'TEST-SOURCE'},'data':{'kind':'lab','analyte':'TEST-ANALYTE','quantity':{'value':'2.50','unit':'mIU/L'}}}
    assert client.post(f'/api/v1/health/records/{baseline}/events',json=event).status_code==201
    assert client.post('/api/v1/health/simulations',json={'synthetic':True,'label':'TEST-COPY','baseline_id':baseline}).status_code==201
    client.post('/api/v1/simulator/workspaces',json={'synthetic':True,'label':'TEST-SIM','baseline_id':baseline}).json()['id']
    assert client.put('/api/v1/settings',json={'language_level':3,'revision':0}).status_code==200
    assert client.post('/api/v1/app/reset',json={'confirm':False}).status_code==400
    reset=client.post('/api/v1/app/reset',json={'confirm':True})
    assert reset.status_code==200
    assert reset.json()['reset'] is True
    assert 'ingredient' in reset.json()['preserved']
    assert client.get('/api/v1/health/records').json()==[]
    assert client.get('/api/v1/simulator/workspaces').json()==[]
    assert client.get('/api/v1/settings').json()=={'language_level':2,'display_language':'de','revision':0}
    assert len(client.get('/api/v1/medications/catalog').json())>=1
    with connection(tmp_path/'test.sqlite3') as db:
        assert db.execute("SELECT COUNT(*) FROM ingredient WHERE id='test-custom'").fetchone()[0]==1
        assert db.execute("SELECT COUNT(*) FROM sqlite_master WHERE type='trigger' AND name='health_event_no_delete'").fetchone()[0]==1
    new_record=client.post('/api/v1/health/records',json={'synthetic':True,'label':'TEST-AFTER'}).json()['id']
    assert client.post(f'/api/v1/health/records/{new_record}/events',json=event).status_code==201
    with pytest.raises(sqlite3.IntegrityError):
        with connection(tmp_path/'test.sqlite3') as db:
            db.execute('DELETE FROM health_event')
