"""Synthetic sandbox: immutable baseline and append-only scenario revisions."""
import json
from decimal import Decimal
from fractions import Fraction
from uuid import uuid4
from typing import Annotated
from pydantic import Field, StrictBool
from fastapi import APIRouter, HTTPException
from turtlewatch.db import connection
from turtlewatch.health import Scope, Strict, Quantity, now
from turtlewatch.optimizer import Request, solve
from turtlewatch.medication import active_plans, balances

DDL=[
'''CREATE TABLE sim_workspace (id TEXT PRIMARY KEY, baseline_id TEXT NOT NULL REFERENCES health_scope(id), label TEXT NOT NULL, snapshot TEXT NOT NULL CHECK(json_valid(snapshot)), created_at TEXT NOT NULL)''',
'''CREATE TABLE sim_revision (workspace_id TEXT NOT NULL REFERENCES sim_workspace(id), revision INTEGER NOT NULL CHECK(revision>=0), payload TEXT NOT NULL CHECK(json_valid(payload)), created_at TEXT NOT NULL, PRIMARY KEY(workspace_id,revision))''',
]
for table in ('sim_workspace','sim_revision'):
    for op in ('UPDATE','DELETE'):
        DDL.append(f"CREATE TRIGGER {table}_{op.lower()} BEFORE {op} ON {table} BEGIN SELECT RAISE(ABORT,'immutable scenario'); END")

class Create(Scope):
    baseline_id: str
class LabEdit(Strict):
    event_id: str
    value: Quantity
    locked: StrictBool=False
class Draft(Strict):
    synthetic: StrictBool
    expected_revision: Annotated[int,Field(strict=True,ge=0)]
    labs: Annotated[list[LabEdit],Field(max_length=500)]=[]
    optimizer: Request | None=None
    medication_locked: StrictBool=False
class Restore(Strict):
    synthetic: StrictBool
    expected_revision: Annotated[int,Field(strict=True,ge=0)]
    revision: Annotated[int,Field(strict=True,ge=0)]

def fail(code,msg): raise HTTPException(code,msg)
def dump(x): return json.dumps(x,ensure_ascii=False,allow_nan=False)
def workspace(db,sid):
    r=db.execute('SELECT * FROM sim_workspace WHERE id=?',(sid,)).fetchone()
    if not r: fail(404,'Szenario nicht gefunden')
    return dict(r)|{'snapshot':json.loads(r['snapshot'])}
def revision(db,sid,n=None):
    r=db.execute('SELECT * FROM sim_revision WHERE workspace_id=? '+('ORDER BY revision DESC LIMIT 1' if n is None else 'AND revision=?'),(sid,) if n is None else (sid,n)).fetchone()
    if not r: fail(404,'Revision nicht gefunden')
    return dict(r)|{'payload':canonical_payload(json.loads(r['payload']))}
def canonical_payload(payload):
    """One active medication representation; historical bytes remain immutable."""
    p=dict(payload)
    if p.get('planning') is not None:
        p.update(medication_mode='planning', optimizer=None, result=None)
    else:
        p['medication_mode']='optimizer' if p.get('optimizer') is not None else 'baseline'
    return p

def check(db,sid,body):
    if not body.synthetic: fail(422,'Nur Testdaten')
    w=workspace(db,sid); old=revision(db,sid)
    if old['revision']!=body.expected_revision: fail(409,'Szenario wurde geändert; neu laden')
    return w,old

def insert(db,sid,n,payload, *, record_review=False):
    # A review belongs to one exact revision. Normal saves, selections and
    # restores must not reactivate an earlier decision, even if content matches.
    payload=dict(payload)
    if not record_review:
        payload.pop('planning_review',None)
    db.execute('INSERT INTO sim_revision VALUES (?,?,?,?)',(sid,n,dump(canonical_payload(payload)),now()))
    return revision(db,sid,n)

def has_locked_plan_events(payload):
    planning = payload.get('planning')
    return bool(planning and any(e.get('locked', True) for e in planning['search']['events']))

def weekly(req):
    return Fraction(req.target)*(7 if req.period=='day' else 1)

def router(path):
    r=APIRouter(prefix='/api/v1/simulator')
    @r.get('/workspaces')
    def listing():
        with connection(path) as db:
            return [dict(x) for x in db.execute('SELECT id,baseline_id,label,created_at FROM sim_workspace ORDER BY created_at,id')]
    @r.post('/workspaces',status_code=201)
    def create(body:Create):
        with connection(path) as db:
            db.execute('BEGIN IMMEDIATE')
            if not db.execute("SELECT 1 FROM health_scope WHERE id=? AND kind='record' AND synthetic=1",(body.baseline_id,)).fetchone(): fail(404,'Test-Ausgangsakte fehlt')
            labs=[dict(x)|{'payload':json.loads(x['payload']),'source':json.loads(x['source'])} for x in db.execute("SELECT * FROM health_event e WHERE scope_id=? AND kind='lab' AND NOT EXISTS(SELECT 1 FROM health_event n WHERE n.supersedes=e.id) ORDER BY effective_at,id",(body.baseline_id,))]
            plans=[dict(p)|{'payload':json.loads(p['payload'])} for p in active_plans(db,body.baseline_id,'planned')]
            snap={'labs':labs,'plans':plans,'stock_half_units':balances(db,body.baseline_id),'captured_at':now()}
            sid=str(uuid4());db.execute('INSERT INTO sim_workspace VALUES (?,?,?,?,?)',(sid,body.baseline_id,body.label,dump(snap),now()))
            insert(db,sid,0,{'labs':[],'optimizer':None,'medication_locked':False,'result':None})
            return workspace(db,sid)|{'current':revision(db,sid)}
    @r.get('/workspaces/{sid}')
    def read(sid:str):
        with connection(path) as db: return workspace(db,sid)|{'current':revision(db,sid)}
    @r.get('/workspaces/{sid}/revisions')
    def history(sid:str):
        with connection(path) as db:
            workspace(db,sid)
            return [dict(x)|{'payload':json.loads(x['payload'])} for x in db.execute('SELECT * FROM sim_revision WHERE workspace_id=? ORDER BY revision DESC',(sid,))]
    @r.post('/workspaces/{sid}/save')
    def save(sid:str,body:Draft):
        with connection(path) as db:
            db.execute('BEGIN IMMEDIATE'); w,old=check(db,sid,body)
            originals={x['id']:x['payload']['quantity'] for x in w['snapshot']['labs']}
            edits={x.event_id:x for x in body.labs}
            if len(edits)!=len(body.labs): fail(422,'Doppelte Laborgröße')
            for k,e in edits.items():
                if k not in originals or originals[k]['unit']!=e.value.unit: fail(422,'Unbekannte Laborgröße oder Einheit')
            # Unlock must be a separate revision, cannot change a locked value simultaneously.
            for e in old['payload']['labs']:
                if e['locked'] and (e['event_id'] not in edits or edits[e['event_id']].value.model_dump()!=e['value']): fail(409,'Gesperrter Laborwert')
            opt=body.optimizer.model_dump(mode='json') if body.optimizer else None
            if old['payload']['medication_locked'] and opt!=old['payload']['optimizer']: fail(409,'Gesperrte Medikamenteneingabe')
            if opt is not None and has_locked_plan_events(old['payload']): fail(409,'Gesperrte Planungsereignisse zuerst separat entsperren; Mengenmodus würde sie entfernen')
            result=None
            if body.optimizer:
                catalog={p['id']:dict(p)|{'source':json.loads(p['source'])} for p in db.execute('SELECT * FROM product')}
                try: result=solve(body.optimizer,catalog)
                except ValueError as e: fail(422,str(e))
            payload={'labs':[x.model_dump(mode='json') for x in body.labs],'optimizer':opt,'medication_locked':body.medication_locked,'result':result}
            if 'planning' in old['payload'] and opt==old['payload']['optimizer']: payload['planning']=old['payload']['planning']
            elif 'planning' in old['payload']: payload['planning_invalidated']='Mengenentwurf geändert; frühere Planung in Historie erhalten'
            elif 'planning_invalidated' in old['payload']: payload['planning_invalidated']=old['payload']['planning_invalidated']
            return insert(db,sid,old['revision']+1,payload)
    @r.post('/workspaces/{sid}/restore')
    def restore(sid:str,body:Restore):
        with connection(path) as db:
            db.execute('BEGIN IMMEDIATE'); _,old=check(db,sid,body)
            if old['payload']['medication_locked'] or has_locked_plan_events(old['payload']) or any(e['locked'] for e in old['payload']['labs']): fail(409,'Vor Wiederherstellung entsperren')
            target=revision(db,sid,body.revision)
            return insert(db,sid,old['revision']+1,target['payload'])
    @r.get('/network')
    def network():
        with connection(path) as db:
            facts={x['id']:json.loads(x['payload']) for x in db.execute('SELECT * FROM knowledge_fact f WHERE revision=(SELECT max(revision) FROM knowledge_fact WHERE id=f.id)')}
        edges=[('LT4','T4','Zufuhr / Aufnahme','lt4-gut'),('LT3','T3','Zufuhr / Aufnahme','lt3-abs'),('T4','T3','Umwandlung','conversion'),('T3','TSH','Rückkopplung, zeitabhängig','lt3-feedback'),('Calcium','LT4','Aufnahme kann sinken','calcium'),('Eisen','LT4','Aufnahme kann sinken','iron'),('PPI','LT4','Aufnahme kann sinken','ppi'),('Biotin','Labor-T4','Messinterferenz','biotin')]
        return {'nodes':[{'name':n,'role':role} for n,role in [('LT4','input'),('LT3','input'),('T4','state'),('T3','state'),('TSH','output'),('Calcium','disturbance'),('Eisen','disturbance'),('PPI','disturbance'),('Biotin','measurement_disturbance'),('Labor-T4','measurement')]],'edges':[{'from':a,'to':b,'relation':c,'evidence':facts[d]} for a,b,c,d in edges if d in facts], 'clinical_ready':False,'model_ready':False,'forecast':None,'reason':'Keine freigegebenen Modellparameter; keine numerische Blutwertprognose.'}
    return r
