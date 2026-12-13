"""Read-only evidence catalogue. No clinical or model authorization."""
import json
from fractions import Fraction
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

# Rule revisions are pinned to this release; importing newer unreviewed facts
# does not silently activate them. The existing immutable knowledge tables own
# both source metadata and numerical rule thresholds.
RULE_VERSION='AP11-research-6'
RULE_IDS=tuple((f'{pid}-{suffix}',1) for pid in ('henning50','henning100','thybon20') for suffix in ('spacing','colesevelam'))+tuple((f'{pid}-breakfast',1) for pid in ('henning50','henning100'))+(('eta-coffee',2),('eta-calcium',2),('eta-iron',2))

RULE_IDS+=tuple((f'{pid}-{suffix}',1) for pid in ('henning50','henning100','thybon20') for suffix in ('ion-exchanger','sucralfate'))+tuple((f'{pid}-ppi',1) for pid in ('henning50','henning100'))+tuple((f'{pid}-{suffix}',1) for pid in ('henning50','henning100','thybon20') for suffix in ('biotin','coumarin'))

RULE_IDS+=tuple((f'{pid}-{suffix}',1) for pid in ('henning50','henning100','thybon20') for suffix in ('reduced-effect','other-reduced-effect'))

# Preserve explicit historical rule sets for tests and migration audits.
RULE_IDS_V5=RULE_IDS
RULE_IDS_V4=RULE_IDS_V5[:-6]
RULE_IDS+=tuple((f'{pid}-{suffix}',1) for pid in ('henning50','henning100','thybon20') for suffix in ('antidiabetic','iodine-thyroid','kinase-inhibitors','dose-dependent','estrogen','protease-inhibitors','soy'))
RULE_IDS+=tuple((f'{pid}-{suffix}',1) for pid in ('henning50','henning100') for suffix in ('conversion-inhibitors','semaglutide','orlistat'))

def seed_versioned(db, filename):
    data=json.loads((Path(__file__).parent/filename).read_text(encoding='utf-8'))
    for table,rows in (('knowledge_source',data['sources']),('knowledge_fact',data['facts'])):
        for item in rows:
            old=db.execute(f'SELECT payload FROM {table} WHERE id=? AND revision=?',(item['id'],item['revision'])).fetchone()
            if old is not None:
                if json.loads(old[0])!=item: raise RuntimeError('Unveränderliche Evidenzrevision weicht ab')
                continue
            payload=json.dumps(item,ensure_ascii=False)
            if table=='knowledge_source': db.execute('INSERT INTO knowledge_source VALUES (?,?,?)',(item['id'],item['revision'],payload))
            else: db.execute('INSERT INTO knowledge_fact VALUES (?,?,?,?,?)',(item['id'],item['revision'],item['source_id'],item['source_revision'],payload))

def seed_ap11_dev10(db):
    seed_versioned(db,'knowledge_seed_ap11_dev10.json')

def seed_ap11_dev21(db):
    seed_versioned(db,'knowledge_seed_ap11_dev21.json')

def seed_ap11_dev22(db):
    seed_versioned(db,'knowledge_seed_ap11_dev22.json')

def seed_ap11_dev33(db):
    seed_versioned(db,'knowledge_seed_ap11_dev33.json')

def screening_rules(db):
    out=[]
    for fid,rev in RULE_IDS:
        row=db.execute('SELECT f.payload,s.payload FROM knowledge_fact f JOIN knowledge_source s ON s.id=f.source_id AND s.revision=f.source_revision WHERE f.id=? AND f.revision=?',(fid,rev)).fetchone()
        if row is None: raise RuntimeError('Verbindliche Forschungsregel fehlt: '+fid)
        fact,source=map(json.loads,row)
        rule=fact['screening_rule']
        if fact['clinical_release'] or fact['model_release']:
            raise RuntimeError('Unzulässige Forschungsregel: '+fid)
        if rule['direction']=='after_medication':
            valid=fact['unit']=='h' and rule['priority']=='evidence' and 0<Fraction(fact['lower'])<=Fraction(fact['upper'])
        elif rule['direction']=='context_only':
            valid=all(fact[k] is None for k in ('unit','lower','upper')) and rule['priority']=='unknown'
        else: valid=False
        if not valid: raise RuntimeError('Unzulässige Forschungsregel: '+fid)
        out.append({'fact':fact,'source':source})
    return out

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
    @r.get('/planning-rules')
    def planning_rules():
        with connection(path) as db: return {'rule_version':RULE_VERSION,'rules':screening_rules(db),'clinical_ready':False,'model_ready':False}
    @r.get('/release')
    def release():
        return {'catalog_version':6,'model_ready':False,'clinical_ready':False,'approved_pause_rules':[], 'model_parameters':[], 'reason':'Unabhängige fachliche Prüfung und Modellvalidierung fehlen.'}
    return r
