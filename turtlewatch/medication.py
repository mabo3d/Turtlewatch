"""Synthetic medication registry. No prescribing or therapeutic optimization."""
from datetime import date, time, timedelta
from decimal import Decimal
from typing import Annotated, Literal
from uuid import uuid4
import json
from fastapi import APIRouter, HTTPException
from pydantic import Field, model_validator, AwareDatetime, StrictBool
from turtlewatch.health import Strict, now, utc
from turtlewatch.db import connection

DDL = [
 "CREATE TABLE ingredient(id TEXT PRIMARY KEY, name TEXT NOT NULL, chemical_form TEXT NOT NULL)",
 "CREATE TABLE product(id TEXT PRIMARY KEY, ingredient_id TEXT NOT NULL REFERENCES ingredient(id), name TEXT NOT NULL, strength INTEGER NOT NULL CHECK(strength>0), unit TEXT NOT NULL, split_denominator INTEGER NOT NULL CHECK(split_denominator IN (1,2,4)), source TEXT NOT NULL CHECK(json_valid(source)))",
 "CREATE TABLE med_plan(id TEXT PRIMARY KEY, scope_id TEXT NOT NULL REFERENCES health_scope(id), state TEXT NOT NULL CHECK(state IN ('prescribed','planned','simulated')), payload TEXT NOT NULL CHECK(json_valid(payload)), created_at TEXT NOT NULL)",
 "CREATE TABLE med_entry(id TEXT PRIMARY KEY, scope_id TEXT NOT NULL REFERENCES health_scope(id), product_id TEXT NOT NULL REFERENCES product(id), state TEXT NOT NULL CHECK(state IN ('prescribed','planned','taken','missed','simulated','stock_add','stock_remove')), half_units INTEGER NOT NULL CHECK(half_units>=0), effective_at TEXT NOT NULL, created_at TEXT NOT NULL)",
 "CREATE INDEX med_entry_scope ON med_entry(scope_id,effective_at,id)",
 "CREATE TRIGGER med_plan_scope BEFORE INSERT ON med_plan WHEN (NEW.state='simulated') != (SELECT kind='simulation' FROM health_scope WHERE id=NEW.scope_id) BEGIN SELECT RAISE(ABORT,'scope mismatch'); END",
 "CREATE TRIGGER med_entry_scope BEFORE INSERT ON med_entry WHEN (SELECT kind FROM health_scope WHERE id=NEW.scope_id)='simulation' AND NEW.state NOT IN ('simulated','stock_add','stock_remove') OR (SELECT kind FROM health_scope WHERE id=NEW.scope_id)='record' AND NEW.state='simulated' BEGIN SELECT RAISE(ABORT,'scope mismatch'); END",
]
for table in ('med_plan','med_entry'):
    for op in ('UPDATE','DELETE'):
        DDL.append(f"CREATE TRIGGER {table}_{op.lower()} BEFORE {op} ON {table} BEGIN SELECT RAISE(ABORT,'append only'); END")

def seed(db):
    db.executemany('INSERT INTO ingredient VALUES (?,?,?)', [('t4','Levothyroxin','Levothyroxin-Natrium'),('t3','Liothyronin','Liothyroninhydrochlorid')])
    for pid,ingredient,name,strength,url,leaflet in [
        ('henning50','t4','L-Thyroxin Henning 50',50,'https://mein.sanofi.de/produkte/l-thyroxin-henning','https://www.patienteninfo-service.de/a-z-liste/l/l-thyroxin-henningR-50'),
        ('henning100','t4','L-Thyroxin Henning 100',100,'https://mein.sanofi.de/produkte/l-thyroxin-henning','https://www.patienteninfo-service.de/a-z-liste/l/l-thyroxin-henningR-100'),
        ('thybon20','t3','Thybon 20 Henning',20,'https://mein.sanofi.de/produkte/thybon','https://www.patienteninfo-service.de/a-z-liste/t/thybon-20-henning?schrift=1.8')]:
        source=dict(manufacturer_url=url,leaflet_url=leaflet,checked_on='2026-12-12',status='manufacturer_supported',clinical_review=False,version='AP05-1',document_revision='November 2024' if ingredient=='t3' else 'Juni 2023', fachinfo_url='https://www.fachinfo.de/fi/pdf/007748' if ingredient=='t3' else 'https://mein.sanofi.de/.rest/api/gsa/v1/pdf/VV-LBL-0330249_9252078_1_0.pdf?dataURL=%2Fresources%2FSPC%2F0900972f80109fd2%2Fdata', evidence_section='2–3', market='DE')
        db.execute('INSERT INTO product VALUES (?,?,?,?,?,?,?)',(pid,ingredient,name,strength,'µg',2,json.dumps(source)))

class Synthetic(Strict):
    synthetic: StrictBool
    @model_validator(mode="after")
    def synthetic_only(self):
        if self.synthetic is not True: raise ValueError("synthetic only")
        return self
class Part(Strict):
    product_id: str
    half_units: Annotated[int, Field(strict=True,ge=1,le=200)]
class Plan(Synthetic):
    state: Literal['prescribed','planned','simulated']
    parts: Annotated[list[Part], Field(min_length=1,max_length=20)]
    start: date
    end: date | None = None
    times: Annotated[list[time], Field(min_length=1,max_length=12)]
    weekdays: Annotated[list[Annotated[int,Field(strict=True,ge=0,le=6)]],Field(min_length=1,max_length=7)]
    interval_days: Annotated[int,Field(strict=True,ge=1,le=365)] = 1
    supersedes: str | None = None
    @model_validator(mode='after')
    def valid(self):
        if self.end and self.end<self.start: raise ValueError('end before start')
        if len(set(self.weekdays))!=len(self.weekdays) or len(set(self.times))!=len(self.times) or len({p.product_id for p in self.parts})!=len(self.parts): raise ValueError('duplicates')
        if any(t.tzinfo is not None for t in self.times): raise ValueError('local wall clock only')
        return self
class Entry(Synthetic):
    product_id: str
    state: Literal['prescribed','planned','taken','missed','simulated','stock_add','stock_remove']
    half_units: Annotated[int,Field(strict=True,ge=0,le=200000)]
    effective_at: AwareDatetime
    @model_validator(mode='after')
    def valid(self):
        if self.half_units==0 and self.state!='missed': raise ValueError('zero quantity')
        return self

def fail(code,msg): raise HTTPException(code,msg)
def scope(db,namespace,sid):
    kind='record' if namespace=='records' else 'simulation'
    if not db.execute('SELECT 1 FROM health_scope WHERE id=? AND kind=?',(sid,kind)).fetchone(): fail(404,'Testbereich nicht gefunden')
    return kind

def product(db,pid,units):
    p=db.execute('SELECT * FROM product WHERE id=?',(pid,)).fetchone()
    if not p: fail(422,'Unbekanntes Präparat')
    if units%2 and p['split_denominator']!=2: fail(422,'Halbierung nicht bestätigt')
    return p

def snapshot(db,baseline,sid):
    # copy plans as hypothetical; inventory snapshot is not the original ledger
    for p in active_plans(db,baseline,'planned'):
        payload=json.loads(p['payload']); payload['state']='simulated'; payload['snapshot_plan_id']=p['id']; payload['supersedes']=None
        db.execute('INSERT INTO med_plan VALUES (?,?,?,?,?)',(str(uuid4()),sid,'simulated',json.dumps(payload),now()))
    for pid,balance in balances(db,baseline).items():
        if balance>0: db.execute('INSERT INTO med_entry VALUES (?,?,?,?,?,?,?)',(str(uuid4()),sid,pid,'stock_add',balance,now(),now()))

def active_plans(db,sid,state):
    return db.execute("SELECT * FROM med_plan p WHERE p.scope_id=? AND p.state=? AND NOT EXISTS(SELECT 1 FROM med_plan n WHERE n.scope_id=p.scope_id AND json_extract(n.payload,'$.supersedes')=p.id) ORDER BY p.created_at,p.id",(sid,state)).fetchall()

def scheduled_plan_days(rows,start,days):
    """Single local-calendar recurrence rule for inventory and plan import.

    Callers choose the appropriate state/scope with active_plans(). Each
    occurrence retains its immutable source plan ID. No timezone guessing.
    """
    plans=[]
    for row in rows:
        p=json.loads(row['payload'])
        plans.append((row['id'],p,date.fromisoformat(p['start']),date.fromisoformat(p['end']) if p['end'] else None))
    for offset in range(days):
        day=start+timedelta(days=offset)
        for pid,p,anchor,end in plans:
            if day<anchor or (end and day>end) or day.weekday() not in p['weekdays'] or (day-anchor).days%p['interval_days']:
                continue
            yield day,pid,p


def balances(db,sid):
    return {r[0]:r[1] for r in db.execute("SELECT product_id,SUM(CASE state WHEN 'stock_add' THEN half_units WHEN 'stock_remove' THEN -half_units WHEN 'taken' THEN -half_units WHEN 'simulated' THEN -half_units ELSE 0 END) FROM med_entry WHERE scope_id=? GROUP BY product_id",(sid,))}

def router(path):
    r=APIRouter(prefix='/api/v1/medications',tags=['synthetic medication'])
    @r.get('/catalog')
    def catalog():
        with connection(path) as db:
            return [dict(x)|{'source':json.loads(x['source'])} for x in db.execute('SELECT p.*,i.name AS ingredient,i.chemical_form FROM product p JOIN ingredient i ON i.id=p.ingredient_id ORDER BY ingredient_id,strength')]
    @r.post('/{namespace}/{sid}/plans',status_code=201)
    def plan(namespace:Literal['records','simulations'],sid:str,body:Plan):
        with connection(path) as db:
            db.execute('BEGIN IMMEDIATE'); kind=scope(db,namespace,sid)
            if (kind=='simulation')!=(body.state=='simulated'): fail(422,'Status passt nicht zum Bereich')
            if body.supersedes:
                if not any(p['id']==body.supersedes for p in active_plans(db,sid,body.state)):
                    fail(409,'Vorgänger nicht aktiv oder falscher Bereich/Status')
            for p in body.parts: product(db,p.product_id,p.half_units)
            eid=str(uuid4()); db.execute('INSERT INTO med_plan VALUES (?,?,?,?,?)',(eid,sid,body.state,body.model_dump_json(),now()))
            return {'id':eid,**body.model_dump(mode='json')}
    @r.post('/{namespace}/{sid}/entries',status_code=201)
    def entry(namespace:Literal['records','simulations'],sid:str,body:Entry):
        with connection(path) as db:
            db.execute('BEGIN IMMEDIATE'); kind=scope(db,namespace,sid)
            if body.state not in ('stock_add','stock_remove') and (kind=='simulation')!=(body.state=='simulated'): fail(422,'Status passt nicht zum Bereich')
            p=product(db,body.product_id,body.half_units)
            if body.state=='stock_remove' and balances(db,sid).get(body.product_id,0)<body.half_units: fail(422,'Bestand reicht nicht')
            eid=str(uuid4()); db.execute('INSERT INTO med_entry VALUES (?,?,?,?,?,?,?)',(eid,sid,body.product_id,body.state,body.half_units,utc(body.effective_at),now()))
            return {'id':eid,'nominal_ug':str(Decimal(p['strength'])*body.half_units/2),**body.model_dump(mode='json')}
    @r.get('/{namespace}/{sid}')
    def read(namespace:Literal['records','simulations'],sid:str):
        with connection(path) as db:
            kind=scope(db,namespace,sid)
            plans=[dict(x)|{'payload':json.loads(x['payload'])} for x in db.execute('SELECT * FROM med_plan WHERE scope_id=? ORDER BY created_at,id',(sid,))]
            entries=[dict(x)|{'nominal_ug':str(Decimal(x['strength'])*x['half_units']/2), 'product_name':x['name'], 'chemical_form':x['chemical_form']} for x in db.execute('SELECT e.*,p.strength,p.name,i.chemical_form FROM med_entry e JOIN product p ON p.id=e.product_id JOIN ingredient i ON i.id=p.ingredient_id WHERE e.scope_id=? ORDER BY e.effective_at,e.id',(sid,))]
            active_ids={p['id'] for state in ('planned','prescribed','simulated') for p in active_plans(db,sid,state)}
            for p in plans: p['active']=p['id'] in active_ids
            legacy=[dict(x)|{'payload':json.loads(x['payload'])} for x in db.execute("SELECT id,effective_at,payload,review FROM health_event WHERE scope_id=? AND kind='medication' ORDER BY effective_at,id",(sid,))]
            stock=balances(db,sid)
            return {'plans':plans,'entries':entries,'stock_half_units':stock,'legacy_medication_events':legacy,'synthetic':True,'kind':kind}
    @r.get('/{namespace}/{sid}/projection')
    def projection(namespace:Literal['records','simulations'],sid:str,start:date,days:Annotated[int,Field(ge=1,le=366)]=30):
        with connection(path) as db:
            kind=scope(db,namespace,sid); state='planned' if kind=='record' else 'simulated'
            stock=balances(db,sid); remaining=stock.copy(); first_short={}; totals={}
            for day,_,p in scheduled_plan_days(active_plans(db,sid,state),start,days):
                for part in p['parts']:
                    pid=part['product_id']; units=part['half_units']*len(p['times']); totals[pid]=totals.get(pid,0)+units; remaining[pid]=remaining.get(pid,0)-units
                    if remaining[pid]<0: first_short.setdefault(pid,day.isoformat())
                # projection is nominal aggregate, no clinical judgement
            return {'start':start,'days':days,'demand_half_units':totals,'remaining_half_units':remaining,'first_shortage_date':first_short,'clinical_ready':False,'basis':'current ledger balance; active additive plans; local calendar; nominal tablet equivalents','unknown_opening_stock':[pid for pid in totals if pid not in stock]}
    return r
