"""Read-only evidence catalogue. No clinical or model authorization."""
import json
from pathlib import Path
from fastapi import APIRouter, HTTPException
from turtlewatch.db import connection

DDL = [
'''CREATE TABLE knowledge_source (id TEXT NOT NULL, revision INTEGER NOT NULL CHECK(revision>0), payload TEXT NOT NULL CHECK(json_valid(payload)), PRIMARY KEY(id,revision))''',
'''CREATE TABLE knowledge_fact (id TEXT NOT NULL, revision INTEGER NOT NULL CHECK(revision>0), source_id TEXT NOT NULL, source_revision INTEGER NOT NULL, payload TEXT NOT NULL CHECK(json_valid(payload)), PRIMARY KEY(id,revision), FOREIGN KEY(source_id,source_revision) REFERENCES knowledge_source(id,revision))''',
'''CREATE TABLE knowledge_model_assumption (id TEXT PRIMARY KEY, payload TEXT NOT NULL CHECK(json_valid(payload)))''',
]
for table in ('knowledge_source','knowledge_fact','knowledge_model_assumption'):
    for op in ('UPDATE','DELETE'):
        DDL.append(f"CREATE TRIGGER {table}_{op.lower()} BEFORE {op} ON {table} BEGIN SELECT RAISE(ABORT,'immutable evidence'); END")

def seed(db):
    data=json.loads((Path(__file__).parent/'knowledge_seed_v1.json').read_text(encoding='utf-8'))
    for s in data['sources']:
        db.execute('INSERT INTO knowledge_source VALUES (?,?,?)',(s['id'],s['revision'],json.dumps(s,ensure_ascii=False)))
    for f in data['facts']:
        db.execute('INSERT INTO knowledge_fact VALUES (?,?,?,?,?)',(f['id'],f['revision'],f['source_id'],f['source_revision'],json.dumps(f,ensure_ascii=False)))

def seed_ap11(db):
    rows=json.loads((Path(__file__).parent/'knowledge_seed_ap11.json').read_text(encoding='utf-8'))
    for f in rows:
        old=db.execute('SELECT payload FROM knowledge_fact WHERE id=? AND revision=?',(f['id'],f['revision'])).fetchone()
        if old is not None:
            if json.loads(old[0])!=f: raise RuntimeError('Unveränderliche Evidenzrevision weicht ab')
            continue
        db.execute('INSERT INTO knowledge_fact VALUES (?,?,?,?,?)',(f['id'],f['revision'],f['source_id'],f['source_revision'],json.dumps(f,ensure_ascii=False)))

def router(path):
    r=APIRouter(prefix='/api/v1/knowledge')
    @r.get('/sources')
    def sources():
        with connection(path) as db:
            return [json.loads(x[0]) for x in db.execute('SELECT payload FROM knowledge_source ORDER BY id,revision')]
    @r.get('/facts')
    def facts(subject: str | None=None, category: str | None=None, history: bool=False):
        with connection(path) as db:
            sql='SELECT payload FROM knowledge_fact f' + ('' if history else ' WHERE revision=(SELECT max(revision) FROM knowledge_fact WHERE id=f.id)')+' ORDER BY id,revision'
            rows=[json.loads(x[0]) for x in db.execute(sql)]
        return [x for x in rows if (subject is None or x['subject']==subject) and (category is None or x['category']==category)]
    @r.get('/facts/{fact_id}/{revision}')
    def fact(fact_id:str,revision:int):
        with connection(path) as db:
            row=db.execute('SELECT payload FROM knowledge_fact WHERE id=? AND revision=?',(fact_id,revision)).fetchone()
        if row is None: raise HTTPException(404,'Unbekannte Evidenzversion')
        return json.loads(row[0])
    @r.get('/release')
    def release():
        return {'catalog_version':2,'model_ready':False,'clinical_ready':False,'approved_pause_rules':[], 'model_parameters':[], 'reason':'Unabhängige fachliche Prüfung und Modellvalidierung fehlen.'}
    return r
