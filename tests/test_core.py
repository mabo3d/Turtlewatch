import sqlite3
import pytest
from fastapi.testclient import TestClient
from turtlewatch.main import create_app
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
