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
    assert len(sources)==22 and len(facts)==81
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
        assert db.execute('SELECT count(*) FROM knowledge_fact').fetchone()[0]==84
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
        assert db.execute('SELECT count(*) FROM knowledge_fact').fetchone()[0]==77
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
        assert len(old)==73
    migrate(p);migrate(p)
    with connection(p) as db:
        for fid,rev,payload in old:assert db.execute('SELECT payload FROM knowledge_fact WHERE id=? AND revision=?',(fid,rev)).fetchone()[0]==payload
    assert c.get('/api/v1/knowledge/facts?history=true').json()==full


def test_dev21_v7_upgrade_preserves_prior_evidence_and_plans(setup):
    import json
    from pathlib import Path
    c,p=setup
    rid=c.post('/api/v1/health/records',json={'synthetic':True,'label':'TEST-old'}).json()['id']
    sid=c.post('/api/v1/health/simulations',json={'synthetic':True,'label':'TEST-old-sim','baseline_id':rid}).json()['id']
    data=json.loads((Path(__file__).parents[1]/'turtlewatch'/'knowledge_seed_ap11_dev21.json').read_text())
    dev22=json.loads((Path(__file__).parents[1]/'turtlewatch'/'knowledge_seed_ap11_dev22.json').read_text())
    data['facts']+=dev22['facts'];data['sources']+=dev22['sources']
    dev33=json.loads((Path(__file__).parents[1]/'turtlewatch'/'knowledge_seed_ap11_dev33.json').read_text())
    data['facts']+=dev33['facts'];data['sources']+=dev33['sources']
    with connection(p) as db:
        db.execute('DROP TRIGGER knowledge_fact_delete');db.execute('DROP TRIGGER knowledge_source_delete')
        for f in data['facts']:db.execute('DELETE FROM knowledge_fact WHERE id=? AND revision=?',(f['id'],f['revision']))
        for s in data['sources']:db.execute('DELETE FROM knowledge_source WHERE id=? AND revision=?',(s['id'],s['revision']))
        for t in ('knowledge_fact','knowledge_source'):db.execute(f"CREATE TRIGGER {t}_delete BEFORE DELETE ON {t} BEGIN SELECT RAISE(ABORT,'immutable evidence'); END")
        old_facts=[tuple(x) for x in db.execute('SELECT * FROM knowledge_fact ORDER BY id,revision')]
        old_sources=[tuple(x) for x in db.execute('SELECT * FROM knowledge_source ORDER BY id,revision')]
    assert len(old_facts)==37 and len(old_sources)==13
    from unittest.mock import patch
    from turtlewatch.knowledge import RULE_IDS,screening_rules
    old_ids=RULE_IDS[:11]
    req={'synthetic':True,'events':[{'kind':'medication','at':'2026-12-14T08:00:00+01:00','product_id':'henning50','half_units':1},{'kind':'ppi','at':'2026-12-14T10:00:00+01:00'}]}
    with patch('turtlewatch.knowledge.RULE_IDS',old_ids),patch('turtlewatch.planning.RULE_VERSION','AP11-research-3'):
        saved=c.post(f'/api/v1/planning/simulations/{sid}/save',json=req)
        assert saved.status_code==201,saved.text
    history_url=f'/api/v1/planning/simulations/{sid}/history'
    before=c.get(history_url).json();assert before[0]['result']['rule_version']=='AP11-research-3'
    migrate(p);migrate(p)
    with connection(p) as db:
        assert db.execute('PRAGMA user_version').fetchone()[0]==7
        assert not db.execute('PRAGMA foreign_key_check').fetchall()
        for old,table in ((old_facts,'knowledge_fact'),(old_sources,'knowledge_source')):
            for row in old:assert tuple(db.execute(f'SELECT * FROM {table} WHERE id=? AND revision=?',row[:2]).fetchone())==row
        assert len(screening_rules(db))==58
    assert c.get(history_url).json()==before
    new=c.post(f'/api/v1/planning/simulations/{sid}/evaluate',json=req).json()
    assert new['rule_version']=='AP11-research-6'
    assert any(x.get('fact_id')=='henning50-ppi' for x in new['conflicts']) and not new['clinical_ready']
