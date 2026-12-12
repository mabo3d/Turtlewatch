"""Synthetic-only health record API; no clinical interpretation."""
from datetime import datetime, timezone
from decimal import Decimal
from typing import Literal, Annotated
from uuid import uuid4
import json
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, ConfigDict, Field, model_validator, AwareDatetime
from turtlewatch.db import connection

DDL = [
'''CREATE TABLE health_scope (id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('record','simulation')), baseline_id TEXT REFERENCES health_scope(id), label TEXT NOT NULL, synthetic INTEGER NOT NULL CHECK(synthetic=1), CHECK((kind='record' AND baseline_id IS NULL) OR (kind='simulation' AND baseline_id IS NOT NULL)))''',
'''CREATE TABLE health_event (id TEXT PRIMARY KEY, scope_id TEXT NOT NULL REFERENCES health_scope(id), kind TEXT NOT NULL CHECK(kind IN ('lab','diagnosis','symptom','measure','target','medication','profile')), effective_at TEXT NOT NULL, recorded_at TEXT NOT NULL, payload TEXT NOT NULL CHECK(json_valid(payload)), source TEXT NOT NULL CHECK(json_valid(source)), review TEXT NOT NULL CHECK(review IN ('unreviewed','confirmed','rejected')), supersedes TEXT, UNIQUE(scope_id,id), FOREIGN KEY(scope_id,supersedes) REFERENCES health_event(scope_id,id))''',
'''CREATE UNIQUE INDEX health_event_successor ON health_event(supersedes) WHERE supersedes IS NOT NULL''',
'''CREATE INDEX health_event_timeline ON health_event(scope_id,effective_at,id)''',
'''CREATE TRIGGER health_scope_baseline BEFORE INSERT ON health_scope WHEN NEW.kind='simulation' AND NOT EXISTS(SELECT 1 FROM health_scope WHERE id=NEW.baseline_id AND kind='record') BEGIN SELECT RAISE(ABORT,'invalid baseline'); END''',
'''CREATE TRIGGER health_scope_immutable BEFORE UPDATE ON health_scope BEGIN SELECT RAISE(ABORT,'immutable scope'); END''',
'''CREATE TRIGGER health_event_immutable BEFORE UPDATE ON health_event BEGIN SELECT RAISE(ABORT,'append only'); END''',
'''CREATE TRIGGER health_event_no_delete BEFORE DELETE ON health_event BEGIN SELECT RAISE(ABORT,'append only'); END''',
]
Text = Annotated[str, Field(min_length=1,max_length=200)]
Review = Literal['unreviewed','confirmed','rejected']
class Strict(BaseModel):
    model_config=ConfigDict(extra='forbid')
class Scope(Strict):
    label: Annotated[str, Field(pattern=r'^TEST-[A-Za-z0-9_-]{1,60}$')]
    synthetic: Annotated[bool, Field(strict=True)]
    @model_validator(mode='after')
    def synthetic_only(self):
        if self.synthetic is not True: raise ValueError('synthetic only')
        return self
class Scenario(Scope):
    baseline_id: Text
class Source(Strict):
    kind: Literal['synthetic_manual','synthetic_document','synthetic_import']
    reference: Text
    location: Text | None = None
    document_at: AwareDatetime | None = None
    imported_at: AwareDatetime | None = None
class Quantity(Strict):
    value: Annotated[str,Field(pattern=r'^-?[0-9]{1,15}(\.[0-9]{1,12})?$')]
    unit: Text
class Range(Strict):
    low: Quantity | None = None
    high: Quantity | None = None
    @model_validator(mode='after')
    def bounds(self):
        if self.low is None and self.high is None: raise ValueError('empty range')
        if self.low and self.high and (self.low.unit!=self.high.unit or Decimal(self.low.value)>Decimal(self.high.value)): raise ValueError('range mismatch')
        return self
class Lab(Strict):
    kind: Literal['lab']
    analyte: Text
    quantity: Quantity
    reference_range: Range | None = None
    sample_at: AwareDatetime | None = None
    measured_at: AwareDatetime | None = None
    report_at: AwareDatetime | None = None
    @model_validator(mode='after')
    def units(self):
        if self.reference_range and any(q and q.unit!=self.quantity.unit for q in (self.reference_range.low,self.reference_range.high)): raise ValueError('unit mismatch')
        return self
class Target(Strict):
    kind: Literal['target']
    analyte: Text
    category: Literal['medical','individual','wellbeing','warning','critical']
    bounds: Range
    basis: Text
class Diagnosis(Strict):
    kind: Literal['diagnosis']
    name: Text
    state: Literal['suspected','documented','resolved']
class Symptom(Strict):
    kind: Literal['symptom']
    name: Text
    severity: Annotated[int,Field(strict=True,ge=0,le=10)] | None = None
    wellbeing: Annotated[int,Field(strict=True,ge=0,le=10)] | None = None
class Measure(Strict):
    kind: Literal['measure']
    name: Text
    description: Text | None = None
class Profile(Strict):
    kind: Literal['profile']
    age_years: Annotated[int,Field(strict=True,ge=0,le=130)] | None = None
    weight: Quantity | None = None
    height: Quantity | None = None
    note: Text | None = None
class Medication(Strict):
    kind: Literal['medication']
    name: Text
    amount: Quantity
    state: Literal['prescribed','planned','taken','simulated','missed']
class Event(Strict):
    synthetic: Annotated[bool, Field(strict=True)]
    @model_validator(mode='after')
    def synthetic_only(self):
        if self.synthetic is not True: raise ValueError('synthetic only')
        return self
    effective_at: AwareDatetime
    source: Source
    review: Review = 'unreviewed'
    data: Annotated[Lab | Target | Diagnosis | Symptom | Measure | Medication | Profile,Field(discriminator='kind')]
    supersedes: Text | None = None
class Conversion(Strict):
    quantity: Quantity
    to_unit: Text
# Exact dimensional scale only, no analyte-specific molecular factors.
UNITS={'g':('mass',Decimal('1')),'mg':('mass',Decimal('.001')),'µg':('mass',Decimal('.000001')),'ng':('mass',Decimal('.000000001')),'L':('volume',Decimal('1')),'mL':('volume',Decimal('.001')),'mol/L':('molar',Decimal('1')),'mmol/L':('molar',Decimal('.001')),'µmol/L':('molar',Decimal('.000001')),'nmol/L':('molar',Decimal('.000000001')),'pmol/L':('molar',Decimal('.000000000001')),'mIU/L':('activity',Decimal('1')),'µIU/mL':('activity',Decimal('1'))}
def utc(t): return t.astimezone(timezone.utc).isoformat(timespec='microseconds')
def now(): return utc(datetime.now(timezone.utc))
def fail(code,message): raise HTTPException(code,detail=message)
def router(path):
    r=APIRouter(prefix='/api/v1/health',tags=['synthetic health records'])
    def scope(db,sid,kind):
        row=db.execute('SELECT * FROM health_scope WHERE id=? AND kind=?',(sid,kind)).fetchone()
        if not row: fail(404,'Testbereich nicht gefunden')
        return dict(row)
    def event_row(row):
        d=dict(row); d['data']=json.loads(d.pop('payload')); d['source']=json.loads(d['source']); d['synthetic']=True; return d
    @r.post('/records',status_code=201)
    def new_record(body:Scope):
        sid=str(uuid4())
        with connection(path) as db:
            db.execute('INSERT INTO health_scope VALUES (?,?,?,?,1)',(sid,'record',None,body.label))
            return scope(db,sid,'record')
    @r.get('/records')
    def records():
        with connection(path) as db: return [dict(x) for x in db.execute("SELECT * FROM health_scope WHERE kind='record' ORDER BY id")]
    @r.post('/simulations',status_code=201)
    def new_sim(body:Scenario):
        sid=str(uuid4())
        with connection(path) as db:
            db.execute('BEGIN IMMEDIATE'); scope(db,body.baseline_id,'record')
            db.execute('INSERT INTO health_scope VALUES (?,?,?,?,1)',(sid,'simulation',body.baseline_id,body.label))
            # Snapshot current entries only; new IDs, no cross-scope references.
            for row in db.execute('SELECT * FROM health_event e WHERE scope_id=? AND NOT EXISTS(SELECT 1 FROM health_event n WHERE n.supersedes=e.id)',(body.baseline_id,)).fetchall():
                db.execute('INSERT INTO health_event VALUES (?,?,?,?,?,?,?,?,?)',(str(uuid4()),sid,row['kind'],row['effective_at'],row['recorded_at'],row['payload'],json.dumps({**json.loads(row['source']), 'snapshot_event_id':row['id'], 'snapshot_scope_id':body.baseline_id}),row['review'],None))
            from turtlewatch.medication import snapshot
            snapshot(db,body.baseline_id,sid)
            return scope(db,sid,'simulation')
    @r.get('/simulations')
    def simulations():
        with connection(path) as db: return [dict(x) for x in db.execute("SELECT * FROM health_scope WHERE kind='simulation' ORDER BY id")]
    @r.post('/{namespace}/{sid}/events',status_code=201)
    def add(namespace:Literal['records','simulations'],sid:str,body:Event):
        kind='record' if namespace=='records' else 'simulation'; eid=str(uuid4())
        with connection(path) as db:
            db.execute('BEGIN IMMEDIATE'); scope(db,sid,kind)
            if isinstance(body.data,Medication):
                if (kind=='simulation') != (body.data.state=='simulated'): fail(422,'Medikationszustand passt nicht zum Bereich')
                if Decimal(body.data.amount.value)<0: fail(422,'Negative Menge')
            if body.supersedes:
                old=db.execute('SELECT * FROM health_event WHERE scope_id=? AND id=?',(sid,body.supersedes)).fetchone()
                if not old or old['kind']!=body.data.kind: fail(422,'Ungültiger Vorgänger')
                if db.execute('SELECT 1 FROM health_event WHERE supersedes=?',(body.supersedes,)).fetchone(): fail(409,'Vorgänger bereits ersetzt')
            db.execute('INSERT INTO health_event VALUES (?,?,?,?,?,?,?,?,?)',(eid,sid,body.data.kind,utc(body.effective_at),now(),body.data.model_dump_json(),body.source.model_dump_json(),body.review,body.supersedes))
            return event_row(db.execute('SELECT * FROM health_event WHERE id=?',(eid,)).fetchone())
    @r.get('/{namespace}/{sid}/events')
    def events(namespace:Literal['records','simulations'],sid:str,history:bool=False,limit:int=Query(100,ge=1,le=500),offset:int=Query(0,ge=0)):
        with connection(path) as db:
            scope(db,sid,'record' if namespace=='records' else 'simulation')
            sql='SELECT * FROM health_event e WHERE scope_id=?'+('' if history else ' AND NOT EXISTS(SELECT 1 FROM health_event n WHERE n.supersedes=e.id)')+' ORDER BY effective_at,id LIMIT ? OFFSET ?'
            return [event_row(x) for x in db.execute(sql,(sid,limit,offset))]
    @r.post('/convert')
    def convert(body:Conversion):
        a=UNITS.get(body.quantity.unit); b=UNITS.get(body.to_unit)
        if not a or not b or a[0]!=b[0]: fail(422,'Umrechnung nicht unterstützt')
        from decimal import localcontext
        with localcontext() as ctx:
            ctx.prec=64; result=Decimal(body.quantity.value)*a[1]/b[1]
        return {'original':body.quantity.model_dump(),'converted':{'value':format(result,'f'),'unit':body.to_unit},'method':'exact_decimal_scale'}
    return r
