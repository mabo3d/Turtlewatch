import sqlite3
from decimal import Decimal
import pytest
from fastapi.testclient import TestClient
from turtlewatch.main import create_app
from turtlewatch.db import connection,migrate

@pytest.fixture
def setup(tmp_path):
    p=tmp_path/'test.sqlite3'
    with TestClient(create_app(p)) as c: yield c,p

def test_catalog(setup):
    c,p=setup
    sources={(s['id'],s['revision']) for s in c.get('/api/v1/knowledge/sources').json()}
    facts=c.get('/api/v1/knowledge/facts').json()
    assert len(sources)==13 and len(facts)==34
    for f in facts:
        assert (f['source_id'],f['source_revision']) in sources
        assert f['population'] and f['conditions'] and f['uncertainty'] and f['locator']
        assert not f['model_release'] and not f['clinical_release']
        if f['lower'] is not None: assert f['unit'] and Decimal(f['lower'])<=Decimal(f['upper'])
        else: assert f['upper'] is None and f['unit'] is None

def test_filter(setup):
    c,p=setup
    rows=c.get('/api/v1/knowledge/facts?subject=LT3&category=pk').json()
    assert len(rows)==4 and all(r['subject']=='LT3' and r['category']=='pk' for r in rows)

def test_release(setup):
    c,p=setup
    r=c.get('/api/v1/knowledge/release').json()
    assert not r['clinical_ready'] and not r['model_ready'] and not r['approved_pause_rules'] and not r['model_parameters']

def test_revision(setup):
    c,p=setup
    assert c.get('/api/v1/knowledge/facts/lt4-half/1').json()['lower']=='7.5'
    assert c.get('/api/v1/knowledge/facts/lt4-half/2').status_code==404

def test_immutable(setup):
    c,p=setup
    with pytest.raises(sqlite3.IntegrityError):
        with connection(p) as db: db.execute('DELETE FROM knowledge_fact')
    with pytest.raises(sqlite3.IntegrityError):
        with connection(p) as db: db.execute('UPDATE knowledge_source SET revision=2')

def test_migration_v3(setup):
    c,p=setup
    with connection(p) as db:
        db.execute('UPDATE settings SET language_level=3,revision=9')
        for table in ['planning_revision','research_run','sim_revision','sim_workspace','knowledge_fact','knowledge_source','knowledge_model_assumption']: db.execute('DROP TABLE '+table)
        db.execute('PRAGMA user_version=3')
    migrate(p); migrate(p)
    with connection(p) as db:
        assert db.execute('PRAGMA user_version').fetchone()[0]==7
        assert tuple(db.execute('SELECT language_level,revision FROM settings').fetchone())==(3,9)
        assert db.execute('SELECT count(*) FROM knowledge_fact').fetchone()[0]==37
        assert not db.execute('PRAGMA foreign_key_check').fetchall()

def test_read_only(setup):
    c,p=setup
    assert c.post('/api/v1/knowledge/facts',json={}).status_code==405
    assert 'data-page="knowledge"' in c.get('/').text

def test_existing_v7_catalog_extension(setup):
    c,p=setup
    original=c.get('/api/v1/knowledge/facts').json()
    ids={'eta-coffee','eta-calcium','eta-iron','eta-breakfast'}
    with connection(p) as db:
        db.execute('DROP TRIGGER knowledge_fact_delete')
        db.execute("DELETE FROM knowledge_fact WHERE id IN ('eta-coffee','eta-calcium','eta-iron','eta-breakfast')")
        db.execute("CREATE TRIGGER knowledge_fact_delete BEFORE DELETE ON knowledge_fact BEGIN SELECT RAISE(ABORT,'immutable evidence'); END")
        assert db.execute('SELECT count(*) FROM knowledge_fact').fetchone()[0]==30
    migrate(p);migrate(p)
    assert c.get('/api/v1/knowledge/facts').json()==original
    facts={f['id']:f for f in original}
    assert ids<=facts.keys()
    assert all(facts[i]['source_id']=='eta25' and not facts[i]['model_release'] and not facts[i]['clinical_release'] for i in ids)
    assert facts['eta-calcium']['lower']=='4' and facts['eta-calcium']['upper']=='6'


def test_existing_v7_rule_seed_preserves_old_evidence(setup):
    c,p=setup
    import json
    from pathlib import Path
    seed=json.loads((Path(__file__).parents[1]/'turtlewatch'/'knowledge_seed_ap11_dev10.json').read_text())
    full=c.get('/api/v1/knowledge/facts?history=true').json()
    with connection(p) as db:
        db.execute('DROP TRIGGER knowledge_fact_delete');db.execute('DROP TRIGGER knowledge_source_delete')
        for f in seed['facts']:db.execute('DELETE FROM knowledge_fact WHERE id=? AND revision=?',(f['id'],f['revision']))
        for s in seed['sources']:db.execute('DELETE FROM knowledge_source WHERE id=? AND revision=?',(s['id'],s['revision']))
        for t in ('knowledge_fact','knowledge_source'):db.execute(f"CREATE TRIGGER {t}_delete BEFORE DELETE ON {t} BEGIN SELECT RAISE(ABORT,'immutable evidence'); END")
        old=[tuple(x) for x in db.execute('SELECT id,revision,payload FROM knowledge_fact ORDER BY id,revision')]
        assert len(old)==26
    migrate(p);migrate(p)
    with connection(p) as db:
        for fid,rev,payload in old:assert db.execute('SELECT payload FROM knowledge_fact WHERE id=? AND revision=?',(fid,rev)).fetchone()[0]==payload
    assert c.get('/api/v1/knowledge/facts?history=true').json()==full
