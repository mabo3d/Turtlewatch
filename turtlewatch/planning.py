"""AP11 synthetic-only scheduling foundation; no clinical clearance."""
from datetime import datetime, timezone, timedelta, date
from itertools import product as combinations
from math import prod
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
from fractions import Fraction
from typing import Literal
from uuid import uuid4
import json
from fastapi import APIRouter, HTTPException
from pydantic import Field, StrictInt, model_validator
from turtlewatch.medication import Synthetic, scope, product, balances
from turtlewatch.health import Strict, now
from turtlewatch.db import connection
from turtlewatch.equivalence import EVIDENCE, CHEMISTRY
from turtlewatch.systemic import Request as SystemicRequest, run_events, MOLAR_MASS
from turtlewatch.absorption import Event as OralEvent
from turtlewatch.optimizer import Request as OptimizeRequest, solve

DDL = ["CREATE TABLE planning_revision (id TEXT PRIMARY KEY, scope_id TEXT NOT NULL REFERENCES health_scope(id), plan_id TEXT NOT NULL, revision INTEGER NOT NULL, payload TEXT NOT NULL CHECK(json_valid(payload)), result TEXT NOT NULL CHECK(json_valid(result)), created_at TEXT NOT NULL, UNIQUE(scope_id,plan_id,revision))"]
for op in ('UPDATE','DELETE'):
    DDL.append(f"CREATE TRIGGER planning_{op.lower()} BEFORE {op} ON planning_revision BEGIN SELECT RAISE(ABORT,'append only'); END")
ETA='https://pmc.ncbi.nlm.nih.gov/articles/PMC12323320/'
THYBON='https://www.patienteninfo-service.de/a-z-liste/t/thybon-20-henning/'
RULE_VERSION='AP11-research-1'
class Event(Strict):
    kind: Literal['medication','meal','coffee','calcium','iron','magnesium','antacid','ppi','biotin','lab','sleep','other']
    at: str = Field(max_length=40)
    product_id: str | None = None
    half_units: StrictInt | None = Field(default=None,ge=1,le=200)
    locked: bool = True
    @model_validator(mode='after')
    def check(self):
        if self.kind=='medication' and (not self.product_id or self.half_units is None): raise ValueError('Präparat und Halb-Einheiten erforderlich')
        if self.kind!='medication' and (self.product_id is not None or self.half_units is not None): raise ValueError('Keine Schilddrüsenmenge für Kontext-Ereignis')
        return self
class Plan(Synthetic):
    timezone: str = Field(default='Europe/Berlin',max_length=80)
    events: list[Event] = Field(min_length=1,max_length=200)
    plan_id: str | None = None
    revision: StrictInt = Field(default=0,ge=0)


def instant(s,zone):
    try:
        d=datetime.fromisoformat(s)
        if d.tzinfo is None or d.utcoffset() is None: raise ValueError()
        local=d.astimezone(zone)
        if local.replace(tzinfo=None)!=d.replace(tzinfo=None) or local.utcoffset()!=d.utcoffset(): raise ValueError()
        return d.astimezone(timezone.utc)
    except (ValueError, OverflowError): raise HTTPException(422,'Zeitpunkt benötigt gültigen lokalen UTC-Offset; Sommerzeit prüfen')

def evaluate(db,sid,body):
    try: zone=ZoneInfo(body.timezone)
    except (ValueError,ZoneInfoNotFoundError): raise HTTPException(422,'Unbekannte Zeitzone')
    events=[]; totals={}; used={}; conflicts=[]; seen=set()
    def conflict(code,indices,message,source=None,severity='unknown'):
        conflicts.append(dict(code=code,events=indices,message=message,source=source,severity=severity))
    for i,e in enumerate(body.events):
        t=instant(e.at,zone); key=(t,e.kind,e.product_id)
        if key in seen: conflict('duplicate',[i],'Doppeltes Ereignis',severity='hard')
        seen.add(key)
        row=dict(index=i,**e.model_dump(),utc=t.isoformat())
        if e.kind=='medication':
            p=product(db,e.product_id,e.half_units)
            if e.half_units % 2 and json.loads(p['source']).get('status') != 'manufacturer_supported': raise HTTPException(422,'Teilbarkeit nicht quellenbestätigt')
            if p['unit']!='µg': raise HTTPException(422,'Einheit nicht unterstützt')
            dose=Fraction(p['strength']*e.half_units,2); ing=p['ingredient_id']
            totals[ing]=totals.get(ing,Fraction(0))+dose; used[e.product_id]=used.get(e.product_id,0)+e.half_units
            ev=EVIDENCE.get(e.product_id)
            row.update(ingredient=ing,nominal_ug=str(float(dose)),rounded_equivalent_ug=str(float(Fraction(ev['equivalent_ug']*e.half_units,2))) if ev else None)
        events.append((t,row))
    for t,a in events:
        if a['kind']!='medication': continue
        for u,b in events:
            if a['index']==b['index']: continue
            minutes=(u-t).total_seconds()/60; k=b['kind']; pair=[a['index'],b['index']]
            if a['ingredient']=='t4' and k=='coffee' and 0<=minutes<60:
                conflict('coffee',pair,'LT4/Kaffee: Leitlinienabstand im Forschungscheck unterschritten',ETA,'evidence')
            if a['ingredient']=='t3' and k in ('calcium','iron','antacid') and 0<=minutes<120:
                conflict('thybon_spacing',pair,'Thybon: Abstand prüfen; Kategorie muss konkret bestätigt werden',THYBON,'evidence')
            if k in ('calcium','iron','antacid','magnesium','ppi','meal','other') and abs(minutes)<=1440:
                conflict('unresolved_context',pair,'Konkrete Substanz, Bedingungen und vollständige Wechselwirkungsprüfung fehlen',ETA if a['ingredient']=='t4' else THYBON)
            if k=='biotin':
                conflict('biotin',pair,'Messmethodenabhängige Laborinterferenz prüfen; kein physiologischer Faktor',ETA)
            if k=='lab': conflict('lab_context',pair,'Probenzeitpunkt und Messverfahren prüfen')
    daily={}
    for t,row in events:
        if row['kind']!='medication': continue
        day=t.astimezone(zone).date().isoformat()
        bucket=daily.setdefault(day,{})
        drug=row['ingredient']; bucket[drug]=bucket.get(drug,Fraction(0))+Fraction(row['nominal_ug'])
    weeks={}
    for day,bucket in sorted(daily.items()):
        date=datetime.fromisoformat(day).date(); monday=(date-timedelta(days=date.weekday())).isoformat()
        week=weeks.setdefault(monday,{})
        for drug,amount in bucket.items(): week[drug]=week.get(drug,Fraction(0))+amount
    stock=balances(db,sid)
    for pid,n in used.items():
        if n>stock.get(pid,0): conflict('stock',[],f'Rechnerische Fehlmenge {pid}: {n-stock.get(pid,0)} Halb-Einheiten',severity='preference')
    return dict(rule_version=RULE_VERSION,clinical_ready=False,forecast_ready=False,approval='not_evaluable',status='hard_conflict' if any(c['severity']=='hard' for c in conflicts) else 'research_only',events=[r for _,r in sorted(events,key=lambda x:x[0])],nominal_totals_ug={k:str(float(v)) for k,v in totals.items()},daily_nominal_ug={d:{k:str(float(v)) for k,v in b.items()} for d,b in sorted(daily.items())},weekly_nominal_ug={d:{k:str(float(v)) for k,v in b.items()} for d,b in weeks.items()},stock_half_units=stock,consumption_half_units=used,conflicts=conflicts,coverage='Unvollständig; keine Aussage zur Unbedenklichkeit, keine Therapieänderung, keine Pausenfreigabe.')

class TimeChoice(Strict):
    index: StrictInt = Field(ge=0,le=199)
    times: list[str] = Field(min_length=1,max_length=8)
class TimeSearch(Plan):
    choices: list[TimeChoice] = Field(min_length=1,max_length=6)
class ModelRun(Plan):
    confirm_chemical_assumptions: Literal[True]
    duration: Literal[24,72,168,336] = 168

def time_variants(db,sid,body):
    if len({c.index for c in body.choices})!=len(body.choices) or prod(len(c.times) for c in body.choices)>256:
        raise HTTPException(422,'Suchraum zu groß oder doppelte Auswahl')
    for c in body.choices:
        if c.index>=len(body.events) or body.events[c.index].locked or body.events[c.index].kind!='medication':
            raise HTTPException(422,'Nur entsperrte Medikamentenereignisse verschiebbar')
    try: zone=ZoneInfo(body.timezone)
    except (ValueError,ZoneInfoNotFoundError): raise HTTPException(422,'Unbekannte Zeitzone')
    for c in body.choices:
        original=instant(body.events[c.index].at,zone).astimezone(zone).date()
        if any(instant(t,zone).astimezone(zone).date()!=original for t in c.times):
            raise HTTPException(422,'Zeitoptimierung darf den lokalen Einnahmetag nicht verändern')
    candidates=[]; rejected=0
    for times in combinations(*(c.times for c in body.choices)):
        events=list(body.events)
        for c,t in zip(body.choices,times): events[c.index]=events[c.index].model_copy(update={'at':t})
        trial=Plan(synthetic=True,timezone=body.timezone,events=events)
        result=evaluate(db,sid,trial)
        if any(c['severity'] in ('hard','evidence') for c in result['conflicts']):
            rejected+=1; continue
        unknown=sum(c['severity']=='unknown' for c in result['conflicts'])
        count=len({r['utc'] for r in result['events'] if r['kind']=='medication'})
        candidates.append((unknown,count,times,result))
    candidates.sort(key=lambda x:x[:3])
    return {'clinical_ready':False,'status':'research_only' if candidates else 'no_candidate','searched':len(candidates)+rejected,'rejected':rejected,'variants':[x[3] for x in candidates[:3]],'coverage':'Nur explizite Zeitkandidaten; keine vollständige medizinische Prüfung.'}

class JointSearch(Plan):
    events: list[Event] = Field(max_length=200)
    optimizer: OptimizeRequest
    monday: date
    schedules: list[list[str]] = Field(min_length=1,max_length=8)


def joint_variants(db,sid,body):
    """Combine existing solver's three best amount plans with explicit seven-day schedules."""
    req=body.optimizer
    if req.hypothetical or req.allow_zero_days or not Fraction(req.target) or any(c.denominator not in (1,2) for c in req.choices):
        raise HTTPException(422,'Nur positive Sollmenge, bestätigte ganze/halbe Tabletten und keine Pausen')
    if body.monday.weekday()!=0: raise HTTPException(422,'Wochenbeginn muss Montag sein')
    try: zone=ZoneInfo(body.timezone)
    except (ValueError,ZoneInfoNotFoundError): raise HTTPException(422,'Unbekannte Zeitzone')
    catalog={p['id']:dict(p)|{'source':json.loads(p['source'])} for p in db.execute('SELECT * FROM product')}
    # Never replace existing events, or silently double the chosen ingredient in this week.
    checked=evaluate(db,sid,body)
    if any(r.get('ingredient')==req.ingredient_id and body.monday<=instant(r['at'],zone).astimezone(zone).date()<body.monday+timedelta(days=7) for r in checked['events']):
        raise HTTPException(422,'Wirkstoff in Zielwoche bereits vorhanden; Entwurf bewusst bereinigen')
    for schedule in body.schedules:
        if len(schedule)!=7 or any(instant(t,zone).astimezone(zone).date()!=body.monday+timedelta(days=i) for i,t in enumerate(schedule)):
            raise HTTPException(422,'Jede Zeitvariante benötigt sieben gültige lokale Tage ab Montag')
    # Inventory comes from the same synthetic scope, not user-supplied stock estimates.
    stock=balances(db,sid)
    remaining={p:max(0,n-checked['consumption_half_units'].get(p,0)) for p,n in stock.items()}
    choices=[]
    for c in req.choices:
        n=max(0,remaining.get(c.product_id,0)); choices.append(c.model_copy(update={'whole_stock':n//2,'loose_stock':n%2 if c.denominator==2 else 0}))
    req=req.model_copy(update={'choices':choices})
    try: amounts=solve(req,catalog)
    except ValueError as e: raise HTTPException(422,str(e)) from e
    ranked=[]; rejected=0
    for v in amounts['variants']:
        for schedule in body.schedules:
            events=list(body.events)
            for day,t in zip(v['days'],schedule):
                for n,c in zip(day['parts'],req.choices):
                    if n: events.append(Event(kind='medication',at=t,product_id=c.product_id,half_units=n*(2//c.denominator),locked=False))
            if len(events)>200: raise HTTPException(422,'Zu viele Ereignisse')
            trial=Plan(synthetic=True,timezone=body.timezone,events=events)
            result=evaluate(db,sid,trial)
            if any(c['severity'] in ('hard','evidence') or (req.enforce_stock and c['code']=='stock') for c in result['conflicts']):
                rejected+=1; continue
            key=(sum(c['severity']=='unknown' for c in result['conflicts']),abs(Fraction(v['deviation'])),v['secondary_score'],len({r['utc'] for r in result['events'] if r['kind']=='medication'}))
            ranked.append((key,dict(result,amount_variant=v)))
    ranked.sort(key=lambda x:x[0])
    return {'clinical_ready':False,'status':'research_only' if ranked else 'no_candidate','searched':len(ranked)+rejected,'rejected':rejected,'variants':[r for _,r in ranked[:3]],'coverage':'Begrenzte Kombination der drei besten Mengenpläne mit expliziten Wochenzeitmustern; kein globales Optimum, keine medizinische Freigabe.'}


def model_run(db,sid,body):
    checked=evaluate(db,sid,body)
    if any(c['severity'] in ('hard','evidence','unknown') for c in checked['conflicts']): raise HTTPException(422,'Konflikte oder ungeklärte Einflüsse; keine Modellkopplung')
    rows=[r for r in checked['events'] if r['kind']=='medication']
    if not rows or len(rows)!=len(checked['events']): raise HTTPException(422,'Nur reine künstliche LT4/LT3-Ereignisse unterstützt')
    start=datetime.fromisoformat(rows[0]['utc']); events=[]; expected={k:0. for k in ('t4','t3')}
    for r in rows:
        ev=EVIDENCE.get(r['product_id']); drug=r['ingredient']; p=db.execute('SELECT p.*,i.chemical_form FROM product p JOIN ingredient i ON i.id=p.ingredient_id WHERE p.id=?',(r['product_id'],)).fetchone()
        if not ev or p['strength']!=ev['nominal_ug'] or p['chemical_form']!=ev['chemical_form'] or ev['ingredient']!=drug: raise HTTPException(422,'Chemische Identität nicht bestätigt')
        mol=Fraction(r['nominal_ug'])/Fraction(CHEMISTRY[drug]['salt_molar_mass']); expected[drug]+=float(mol)
        hour=(datetime.fromisoformat(r['utc'])-start).total_seconds()/3600
        if hour>=body.duration: raise HTTPException(422,'Ereignis außerhalb des Modellzeitraums')
        events.append(OralEvent(hour=hour,amount=float(mol)*MOLAR_MASS[drug],ingredient=drug))
    try: result=run_events(SystemicRequest(synthetic=True,duration=body.duration),events)
    except (ValueError,OverflowError) as e: raise HTTPException(422,str(e)) from e
    if any(abs(result['inputs_free_hormone_umol'][k]-v)>1e-10 for k,v in expected.items()): raise HTTPException(422,'Stoffmengenbilanz fehlgeschlagen')
    result['planning_context']={'scope_id':sid,'start_utc':start.isoformat(),'plan':body.model_dump(),'expected_umol':expected,'rule_version':RULE_VERSION}
    result['limitations'].append('Künstlicher Zeitplan, keine persönliche Prognose oder Wechselwirkungsmodellierung; chemische Äquivalenz ist keine Bioäquivalenz.')
    return result

def router(path):
    r=APIRouter(prefix='/api/v1/planning')
    @r.post('/simulations/{sid}/evaluate')
    def check(sid:str,body:Plan):
        with connection(path) as db:
            scope(db,'simulations',sid); return evaluate(db,sid,body)
    @r.post('/simulations/{sid}/save',status_code=201)
    def save(sid:str,body:Plan):
        with connection(path) as db:
            db.execute('BEGIN IMMEDIATE'); scope(db,'simulations',sid)
            pid=body.plan_id or str(uuid4()); rev=db.execute('SELECT max(revision) FROM planning_revision WHERE scope_id=? AND plan_id=?',(sid,pid)).fetchone()[0] or 0
            if rev!=body.revision or (body.plan_id and rev==0): raise HTTPException(409,'Revision stimmt nicht')
            result=evaluate(db,sid,body); eid=str(uuid4())
            db.execute('INSERT INTO planning_revision VALUES (?,?,?,?,?,?,?)',(eid,sid,pid,rev+1,body.model_dump_json(),json.dumps(result,ensure_ascii=False),now()))
            return dict(id=eid,plan_id=pid,revision=rev+1,result=result)
    @r.get('/simulations/{sid}/history')
    def history(sid:str):
        with connection(path) as db:
            scope(db,'simulations',sid)
            return [dict(x)|{'payload':json.loads(x['payload']),'result':json.loads(x['result'])} for x in db.execute('SELECT * FROM planning_revision WHERE scope_id=? ORDER BY created_at,revision',(sid,))]
    @r.post('/simulations/{sid}/amount-variants')
    def variants(sid:str,body:OptimizeRequest):
        if body.hypothetical or body.allow_zero_days or not Fraction(body.target): raise HTTPException(422,'Keine hypothetische Teilung oder Einnahmepausen in dieser Planung')
        with connection(path) as db:
            scope(db,'simulations',sid)
            catalog={p['id']:dict(p)|{'source':json.loads(p['source'])} for p in db.execute('SELECT * FROM product')}
            try: return solve(body,catalog)
            except ValueError as e: raise HTTPException(422,str(e)) from e
    @r.post('/simulations/{sid}/time-variants')
    def times(sid:str,body:TimeSearch):
        with connection(path) as db:
            scope(db,'simulations',sid); return time_variants(db,sid,body)
    @r.post('/simulations/{sid}/joint-variants')
    def joint(sid:str,body:JointSearch):
        with connection(path) as db:
            scope(db,'simulations',sid); return joint_variants(db,sid,body)
    @r.post('/simulations/{sid}/model-run',status_code=201)
    def model(sid:str,body:ModelRun):
        with connection(path) as db:
            scope(db,'simulations',sid); result=model_run(db,sid,body); rid=str(uuid4())
            db.execute('INSERT INTO research_run VALUES (?,?,?,?)',(rid,'AP11-plan-research/1',json.dumps({'result':result},allow_nan=False),now()))
            return {'id':rid,'result':result}
    return r
