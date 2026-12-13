"""AP11 synthetic-only scheduling foundation; no clinical clearance."""
from datetime import datetime, timezone, timedelta, date, time
from collections import Counter
from dataclasses import dataclass
from itertools import product as combinations
from math import prod
from heapq import heapify, heappop, heappush
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
from fractions import Fraction
from typing import Literal
from uuid import uuid4
import json
from hashlib import sha256
from fastapi import APIRouter, HTTPException
from pydantic import Field, StrictInt, StrictBool, model_validator, field_validator
from turtlewatch.medication import Synthetic, scope, product, balances, active_plans, scheduled_plan_days
from turtlewatch.health import Strict, now
from turtlewatch.db import connection
from turtlewatch.equivalence import CHEMISTRY, matched_chemical_evidence
from turtlewatch.systemic import Request as SystemicRequest, run_events, MOLAR_MASS
from turtlewatch.absorption import Event as OralEvent
from turtlewatch.optimizer import Request as OptimizeRequest, solve

DDL = ["CREATE TABLE planning_revision (id TEXT PRIMARY KEY, scope_id TEXT NOT NULL REFERENCES health_scope(id), plan_id TEXT NOT NULL, revision INTEGER NOT NULL, payload TEXT NOT NULL CHECK(json_valid(payload)), result TEXT NOT NULL CHECK(json_valid(result)), created_at TEXT NOT NULL, UNIQUE(scope_id,plan_id,revision))"]
for op in ('UPDATE','DELETE'):
    DDL.append(f"CREATE TRIGGER planning_{op.lower()} BEFORE {op} ON planning_revision BEGIN SELECT RAISE(ABORT,'append only'); END")
ETA='https://pmc.ncbi.nlm.nih.gov/articles/PMC12323320/'
THYBON='https://www.patienteninfo-service.de/a-z-liste/t/thybon-20-henning/'
from turtlewatch.knowledge import RULE_VERSION, screening_rules
class Event(Strict):
    kind: Literal['medication','meal','coffee','calcium','iron','magnesium','antacid','ppi','biotin','lab','sleep','other','breakfast','calcium_carbonate','calcium_citrate','calcium_acetate','ferrous_sulfate','ferrous_fumarate','aluminium_antacid','colesevelam','colestyramine','colestipol','sevelamer','calcium_polystyrene_sulfonate','sodium_polystyrene_sulfonate','sucralfate','coumarin_anticoagulant','sertraline','chloroquine_proguanil','rifampicin','carbamazepine','phenytoin','barbiturates','st_johns_wort','antidiabetic','amiodarone','iodinated_contrast','tyrosine_kinase_inhibitor','salicylate','furosemide','clofibrate','estrogen_therapy','lopinavir_ritonavir','soy','propylthiouracil','glucocorticoid','beta_blocker','semaglutide','orlistat']
    event_id: str | None = Field(default=None, pattern=r"^[A-Za-z0-9_-]{1,80}$")
    at: str = Field(max_length=40)
    product_id: str | None = None
    half_units: StrictInt | None = Field(default=None,ge=1,le=200)
    locked: StrictBool = True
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

    @model_validator(mode="after")
    def unique_event_ids(self):
        ids = [e.event_id for e in self.events if e.event_id is not None]
        if len(ids) != len(set(ids)):
            raise ValueError("Doppelte Ereignisidentität")
        return self


def instant(s,zone):
    try:
        d=datetime.fromisoformat(s)
        if d.tzinfo is None or d.utcoffset() is None: raise ValueError()
        local=d.astimezone(zone)
        if local.replace(tzinfo=None)!=d.replace(tzinfo=None) or local.utcoffset()!=d.utcoffset(): raise ValueError()
        return d.astimezone(timezone.utc)
    except (ValueError, OverflowError): raise HTTPException(422,'Zeitpunkt benötigt gültigen lokalen UTC-Offset; Sommerzeit prüfen')


def unique_local_time(local,zone):
    """Resolve an unambiguous wall-clock time; never choose a DST fold."""
    valid=[]
    for fold in (0,1):
        t=local.replace(tzinfo=zone,fold=fold)
        try: u=instant(t.isoformat(),zone)
        except HTTPException: continue
        if u not in valid: valid.append(u)
    return valid[0].astimezone(zone) if len(valid)==1 else None


class PlanProjectionRequest(Synthetic):
    start: date
    days: StrictInt = Field(default=7,ge=1,le=28)
    timezone: str = Field(default='Europe/Berlin',max_length=80)


def project_medication_plans(db,sid,body):
    """Nonpersistent import of active synthetic recurring medication plans.

    Dates, intervals and active revisions come from the existing registry.
    Stable IDs encode the immutable source-plan ID and original occurrence;
    they are not derived from subsequently edited event values. No existing
    medication ledger or scenario revision is modified.
    """
    scope(db,'simulations',sid)
    try: zone=ZoneInfo(body.timezone)
    except (ValueError,ZoneInfoNotFoundError): raise HTTPException(422,'Unbekannte Zeitzone')
    try: body.start+timedelta(days=body.days-1)
    except OverflowError: raise HTTPException(422,'Planzeitraum außerhalb des Datumsbereichs')
    events=[]; origins=[]
    for day,pid,p in scheduled_plan_days(active_plans(db,sid,'simulated'),body.start,body.days):
        for clock in sorted(time.fromisoformat(t) for t in p['times']):
            at=unique_local_time(datetime.combine(day,clock),zone)
            if at is None:
                raise HTTPException(422,f'Uneindeutige oder nicht existierende lokale Planzeit {day.isoformat()} {clock.isoformat()}; Zeit ausdrücklich festlegen')
            for i,part in enumerate(p['parts']):
                event_id=f'plan_{pid}_{day:%Y%m%d}_{clock:%H%M%S%f}_{i}'
                events.append(Event(kind='medication',event_id=event_id,at=at.isoformat(),product_id=part['product_id'],half_units=part['half_units'],locked=True))
                origins.append({'event_id':event_id,'source_plan_id':pid,'snapshot_plan_id':p.get('snapshot_plan_id')})
                if len(events)>200: raise HTTPException(422,'Mehr als 200 Planereignisse; Zeitraum verkleinern')
    # Use the same rule and product checks as manually entered events. Do not
    # silently discard conflicting/overlapping source plans.
    screening=evaluate(db,sid,Plan(synthetic=True,timezone=body.timezone,events=events)) if events else None
    return {'stored':False,'synthetic':True,'clinical_ready':False,'forecast_ready':False,
            'scope_id':sid,'start':body.start.isoformat(),'days':body.days,'timezone':body.timezone,
            'events':[e.model_dump(mode='json') for e in events],'origins':origins,'screening':screening}

def protect_locked_events(previous, incoming):
    """Preserve locked explicit events across revisions, including multiplicity.

    Unlocking the identical event is permitted; moving, changing or removing it
    requires a subsequent revision. Identified events must retain their ID.
    Legacy anonymous rows retain the content/multiplicity protection.
    Reordering and equivalent ISO formatting do not change identity.
    No clinical approval follows from unlocking.
    """
    locked = [Event.model_validate(e) for e in previous['events'] if e.get('locked', True)]
    if not locked:
        return
    if previous['timezone'] != incoming.timezone:
        raise HTTPException(409, 'Zeitzone gesperrter Ereignisse nicht ändern')
    zone = ZoneInfo(incoming.timezone)
    def key(e):
        return (e.kind, instant(e.at, zone), e.product_id, e.half_units)
    identified = {e.event_id: e for e in incoming.events if e.event_id is not None}
    for e in locked:
        if e.event_id is not None and (e.event_id not in identified or key(e) != key(identified[e.event_id])):
            raise HTTPException(409, "Gesperrte Ereignisidentität unverändert erhalten")
    required = Counter(key(e) for e in locked if e.event_id is None)
    protected_ids = {e.event_id for e in locked if e.event_id is not None}
    available = Counter(key(e) for e in incoming.events if e.event_id not in protected_ids)
    if required - available:
        raise HTTPException(409, 'Gesperrtes Ereignis zuerst unverändert entsperren und speichern')


def stock_findings(events,used,stock, *, ingredients=None):
    """Inventory screening; enforce only ingredients selected as mandatory.

    Keep preference findings for all shortages in the plan result. When a
    caller requires stock for a subset, the same deficits become blockers.
    """
    product_ingredients={r['product_id']:r['ingredient'] for r in events if r['kind']=='medication'}
    return [dict(code='stock',events=[],message=f'Rechnerische Fehlmenge {pid}: {n-stock.get(pid,0)} Halb-Einheiten',source=None,severity='preference',product_id=pid,ingredient=product_ingredients[pid],required_half_units=n,available_half_units=stock.get(pid,0))
            for pid,n in used.items() if n>stock.get(pid,0) and (ingredients is None or product_ingredients[pid] in ingredients)]


def mandatory_stock_findings(result,ingredients):
    if not ingredients: return []
    return stock_findings(result['events'],result['consumption_half_units'],result['stock_half_units'],ingredients=ingredients)


@dataclass(frozen=True)
class ScreeningSnapshot:
    """Request-local inputs, never a global cache or a clinical release."""
    scope_id: str
    rule_version: str
    by_kind: dict
    stock: dict
    rule_identity: tuple
    chemical_products: dict


def screening_snapshot(db, sid):
    by_kind = {}
    identities = []
    for entry in screening_rules(db):
        fact, source = entry['fact'], entry['source']
        identities.append((fact['id'], fact['revision'], source['id'], source['revision']))
        rule = entry['fact']['screening_rule']
        for kind in dict.fromkeys(rule['kinds'] + rule['possible_kinds']):
            by_kind.setdefault(kind, []).append(entry)
    chemical_products={p['id']:ev for p in db.execute('SELECT p.*,i.chemical_form FROM product p JOIN ingredient i ON i.id=p.ingredient_id')
                       if (ev:=matched_chemical_evidence(p['id'],p)) is not None}
    return ScreeningSnapshot(sid, RULE_VERSION, by_kind, balances(db,sid), (RULE_VERSION, tuple(identities)),chemical_products)


def evaluate(db,sid,body, *, snapshot=None):
    if snapshot is None: snapshot=screening_snapshot(db,sid)
    if snapshot.scope_id!=sid: raise RuntimeError('Abweichender Screening-Testbereich')
    try: zone=ZoneInfo(body.timezone)
    except (ValueError,ZoneInfoNotFoundError): raise HTTPException(422,'Unbekannte Zeitzone')
    events=[]; totals={}; used={}; conflicts=[]; seen=set()
    def conflict(code,indices,message,source=None,severity='unknown',**metadata):
        conflicts.append(dict(code=code,events=indices,message=message,source=source,severity=severity,**metadata))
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
            ev=snapshot.chemical_products.get(e.product_id)
            row.update(ingredient=ing,nominal_ug=str(float(dose)),rounded_equivalent_ug=str(float(Fraction(ev['equivalent_ug']*e.half_units,2))) if ev else None)
            if ev is None:
                conflict('unverified_product',[i],'Präparat außerhalb der bestätigten chemischen Modellbasis; weitere Wechselwirkungen und Eignung nicht bewertet')
        events.append((t,row))
    for t,a in events:
        if a['kind']!='medication': continue
        for u,b in events:
            if a['index']==b['index']: continue
            minutes=(u-t).total_seconds()/60; k=b['kind']; pair=[a['index'],b['index']]
            source_context=False
            for entry in snapshot.by_kind.get(k, ()):
                f,src=entry['fact'],entry['source']; rule=f['screening_rule']
                if rule.get('ingredient_id',a['ingredient'])!=a['ingredient'] or a['product_id'] not in rule.get('product_ids',[a['product_id']]): continue
                provenance=dict(fact_id=f['id'],fact_revision=f['revision'],source_revision=src['revision'],document_version=src['document_version'],locator=f['locator'],source_kind=src['evidence_type'],conditions=f['conditions'],interaction_type=rule['type'])
                if rule['direction']=='context_only':
                    conflict(rule['code'],pair,f['summary']+' – '+f['uncertainty'],src['url'],'unknown',**provenance)
                    source_context=True
                    continue
                threshold=float(Fraction(f['lower'])*60)
                if 0<=minutes<threshold:
                    possible=k in rule['possible_kinds']
                    message=('Leitlinienabstand' if src['evidence_type']=='guideline' else 'Präparatspezifischer Abstand')+' im Forschungscheck unterschritten'+('; konkrete Substanz bestätigen' if possible else '')
                    conflict(rule['code'],pair,message,src['url'],'evidence',minimum_minutes=threshold,actual_minutes=minutes,context_identity_unconfirmed=possible,**provenance)
                if rule.get('retain_unresolved_context'):
                    # Even a satisfied numerical screen cannot establish safety.
                    # Exactly one unknown finding per pair preserves the solver bound.
                    conflict('unresolved_context',pair,f['summary']+' – '+f['uncertainty'],src['url'],'unknown',**provenance)
                    source_context=True
            # This is an unresolved-context screen, not an assumed drug action duration.
            if not source_context and ((k in ('calcium','iron','antacid','magnesium','meal') and abs(minutes)<=1440) or k in ('ppi','breakfast','calcium_carbonate','calcium_citrate','calcium_acetate','ferrous_sulfate','ferrous_fumarate','aluminium_antacid','colesevelam','colestyramine','colestipol','sevelamer','calcium_polystyrene_sulfonate','sodium_polystyrene_sulfonate','sucralfate','coumarin_anticoagulant','sertraline','chloroquine_proguanil','rifampicin','carbamazepine','phenytoin','barbiturates','st_johns_wort','other','antidiabetic','amiodarone','iodinated_contrast','tyrosine_kinase_inhibitor','salicylate','furosemide','clofibrate','estrogen_therapy','lopinavir_ritonavir','soy','propylthiouracil','glucocorticoid','beta_blocker','semaglutide','orlistat') or (k=='coffee' and minutes<0 and a['ingredient']=='t4')):
                conflict('unresolved_context',pair,'Keine spezifisch zugeordnete Wechselwirkungsregel; konkrete Substanz und Bedingungen prüfen')
            if k=='biotin' and not source_context:
                conflict('biotin',pair,'Messmethodenabhängige Laborinterferenz prüfen; kein physiologischer Faktor',ETA,interaction_type='lab_analytical')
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
    stock=dict(snapshot.stock)
    conflicts.extend(stock_findings([r for _,r in events],used,stock))
    return dict(rule_version=snapshot.rule_version,clinical_ready=False,forecast_ready=False,approval='not_evaluable',status='hard_conflict' if any(c['severity']=='hard' for c in conflicts) else 'research_only',events=[r for _,r in sorted(events,key=lambda x:x[0])],nominal_totals_ug={k:str(float(v)) for k,v in totals.items()},daily_nominal_ug={d:{k:str(float(v)) for k,v in b.items()} for d,b in sorted(daily.items())},weekly_nominal_ug={d:{k:str(float(v)) for k,v in b.items()} for d,b in weeks.items()},stock_half_units=stock,consumption_half_units=used,conflicts=conflicts,coverage='Unvollständig; keine Aussage zur Unbedenklichkeit, keine Therapieänderung, keine Pausenfreigabe.')

class TimeChoice(Strict):
    index: StrictInt = Field(ge=0,le=199)
    times: list[str] = Field(min_length=1,max_length=8)
class TimeSearch(Plan):
    choices: list[TimeChoice] = Field(min_length=1,max_length=6)
class ModelRun(Plan):
    confirm_chemical_assumptions: StrictBool
    duration: Literal[24,72,168,336] = 168
    @model_validator(mode='after')
    def confirmed(self):
        if not self.confirm_chemical_assumptions: raise ValueError('Chemische Annahmen ausdrücklich bestätigen')
        return self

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
    snapshot=screening_snapshot(db,sid)
    candidates=[]; rejected=0
    for times in combinations(*(c.times for c in body.choices)):
        events=list(body.events)
        for c,t in zip(body.choices,times): events[c.index]=events[c.index].model_copy(update={'at':t})
        trial=Plan(synthetic=True,timezone=body.timezone,events=events)
        result=evaluate(db,sid,trial,snapshot=snapshot)
        if any(c['severity'] in ('hard','evidence') for c in result['conflicts']):
            rejected+=1; continue
        unknown=sum(c['severity']=='unknown' for c in result['conflicts'])
        count=len({r['utc'] for r in result['events'] if r['kind']=='medication'})
        candidates.append((unknown,count,times,result))
    candidates.sort(key=lambda x:x[:3])
    return {'clinical_ready':False,'status':'research_only' if candidates else 'no_candidate','searched':len(candidates)+rejected,'rejected':rejected,'variants':[x[3] for x in candidates[:3]],'coverage':'Nur explizite Zeitkandidaten; keine vollständige medizinische Prüfung.'}

def pattern_limit(mode):
    return 128 if mode=="extended" else 8

def amount_limit(mode):
    return 6 if mode=="extended" else 3

class JointSearch(Plan):
    events: list[Event] = Field(max_length=200)
    optimizer: OptimizeRequest
    monday: date
    search_mode: Literal["standard","extended"] = "standard"
    schedules: list[list[str]] = Field(min_length=1,max_length=128)


def with_scope_stock(req, stock):
    choices=[]
    for choice in req.choices:
        n=max(0,stock.get(choice.product_id,0))
        choices.append(choice.model_copy(update={'whole_stock':n//2,'loose_stock':n%2 if choice.denominator==2 else 0}))
    return req.model_copy(update={'choices':choices})


def joint_variants(db,sid,body, *, all_candidates=False, snapshot=None, reserved_events=0):
    """Solve quantities conditional on each seven-day time pattern and recheck whole plans."""
    if len(body.schedules)>pattern_limit(body.search_mode): raise HTTPException(422,"Suchmodus: zu viele Wochenzeitmuster")
    if snapshot is None: snapshot=screening_snapshot(db,sid)
    req=body.optimizer
    if req.hypothetical or req.allow_zero_days or not Fraction(req.target) or any(c.denominator not in (1,2) for c in req.choices):
        raise HTTPException(422,'Nur positive Sollmenge, bestätigte ganze/halbe Tabletten und keine Pausen')
    if body.monday.weekday()!=0: raise HTTPException(422,'Wochenbeginn muss Montag sein')
    try: zone=ZoneInfo(body.timezone)
    except (ValueError,ZoneInfoNotFoundError): raise HTTPException(422,'Unbekannte Zeitzone')
    catalog={p['id']:dict(p)|{'source':json.loads(p['source'])} for p in db.execute('SELECT * FROM product')}
    # Never replace existing events, or silently double the chosen ingredient in this week.
    checked=evaluate(db,sid,body,snapshot=snapshot)
    if any(r.get('ingredient')==req.ingredient_id and body.monday<=instant(r['at'],zone).astimezone(zone).date()<body.monday+timedelta(days=7) for r in checked['events']):
        raise HTTPException(422,'Wirkstoff in Zielwoche bereits vorhanden; Entwurf bewusst bereinigen')
    for schedule in body.schedules:
        if len(schedule)!=7 or any(instant(t,zone).astimezone(zone).date()!=body.monday+timedelta(days=i) for i,t in enumerate(schedule)):
            raise HTTPException(422,'Jede Zeitvariante benötigt sieben gültige lokale Tage ab Montag')
    # Inventory comes from the same synthetic scope, not user-supplied stock estimates.
    stock=snapshot.stock
    remaining={p:max(0,n-checked['consumption_half_units'].get(p,0)) for p,n in stock.items()}
    req=with_scope_stock(req,remaining)
    # Resolve time-dependent feasibility before pruning quantities. The existing
    # screening rules are event-local with respect to the new medication rows;
    # evaluate() is the single source of truth and the whole plan is rechecked.
    baseline_unknown=sum(c['severity']=='unknown' for c in checked['conflicts'])
    baseline_blocked=any(c['severity'] in ('hard','evidence') for c in checked['conflicts'])
    # A probe requires one additional row; fail explicitly at the event limit.
    if len(body.events)>=200: raise HTTPException(422,'Zu viele Ereignisse')
    event_budget=max(0,200-len(body.events)-reserved_events)
    ranked=[]; rejected=0; event_limit_rejected=0; infeasible_schedules=0; evaluated=0; cache={}; probe_cache={}
    # Validate product identities/choices even if no time pattern is feasible.
    # No separate unconditioned solve: validate by the shared solver for each
    # distinct constraint matrix, including all-forbidden matrices.
    for schedule in body.schedules:
        penalties=[]
        for t in schedule:
            row=[]
            for choice in req.choices:
                probe_key=(instant(t,zone),choice.product_id,choice.denominator)
                if probe_key not in probe_cache:
                    probe=Event(kind='medication',at=t,product_id=choice.product_id,half_units=2//choice.denominator,locked=False)
                    checked_probe=evaluate(db,sid,Plan(synthetic=True,timezone=body.timezone,events=[*body.events,probe]),snapshot=snapshot)
                    blocked=baseline_blocked or any(c['severity'] in ('hard','evidence') for c in checked_probe['conflicts'])
                    probe_cache[probe_key]=None if blocked else max(0,sum(c['severity']=='unknown' for c in checked_probe['conflicts'])-baseline_unknown)
                row.append(probe_cache[probe_key])
            penalties.append(tuple(row))
        matrix=tuple(penalties)
        if matrix not in cache:
            try: cache[matrix]=solve(req,catalog,day_penalties=matrix,variant_limit=amount_limit(body.search_mode),max_events=event_budget)
            except ValueError as e: raise HTTPException(422,str(e)) from e
        amounts=cache[matrix]
        if not amounts['variants']:
            infeasible_schedules+=1; rejected+=1; continue
        for v in amounts['variants']:
            evaluated+=1
            events=list(body.events)
            for day,t in zip(v['days'],schedule):
                for n,c in zip(day['parts'],req.choices):
                    if n: events.append(Event(kind='medication',at=t,product_id=c.product_id,half_units=n*(2//c.denominator),locked=False))
            if len(events)>200-reserved_events:
                # Defensive check in addition to the pre-ranking DP constraint.
                rejected+=1; event_limit_rejected+=1; continue
            trial=Plan(synthetic=True,timezone=body.timezone,events=events)
            result=evaluate(db,sid,trial,snapshot=snapshot)
            if any(c['severity'] in ('hard','evidence') for c in result['conflicts']) or mandatory_stock_findings(result,{req.ingredient_id} if req.enforce_stock else set()):
                rejected+=1; continue
            key=(sum(c['severity']=='unknown' for c in result['conflicts']),abs(Fraction(v['deviation'])),v['secondary_score'],len({r['utc'] for r in result['events'] if r['kind']=='medication'}))
            ranked.append((key,dict(result,amount_variant=v)))
    ranked.sort(key=lambda x:x[0])
    return {'clinical_ready':False,'status':'research_only' if ranked else 'no_candidate','searched':evaluated+infeasible_schedules,'rejected':rejected,'evaluated_plans':evaluated,'infeasible_schedules':infeasible_schedules,'event_budget':event_budget,'event_limit_rejected':event_limit_rejected,'distinct_constraint_matrices':len(cache),'distinct_context_probes':len(probe_cache),'variants':[r for _,r in (ranked if all_candidates else ranked[:3])],'search_mode':body.search_mode,'amount_limit':amount_limit(body.search_mode),'coverage':'Kontextabhängige ganzzahlige Mengenoptimierung je vorgegebenem Wochenzeitmuster, begrenzte Zahl von Mengenplänen je Muster. Gesamtergebnis erneut geprüft. Begrenztes Zeit-/Modelluniversum; keine medizinische Freigabe.'}



MAX_MULTI_GROUPS=8
MAX_COMBINED_RANK_VISITS=100000
MAX_COMBINED_FULL_CHECKS=4096


class MultiSearch(Plan):
    events: list[Event] = Field(max_length=200)
    optimizers: list[OptimizeRequest] = Field(min_length=1,max_length=MAX_MULTI_GROUPS)
    monday: date
    search_mode: Literal["standard","extended"] = "standard"
    schedules: list[list[str]] = Field(default_factory=list,max_length=128)
    automatic_hours: list[StrictInt] = Field(default_factory=list,max_length=24)
    automatic_day_hours: list[list[StrictInt]] = Field(default_factory=list,max_length=7)


def generated_schedules(body):
    if sum(bool(x) for x in (body.schedules,body.automatic_hours,body.automatic_day_hours))!=1:
        raise HTTPException(422,'Genau einen Zeitmuster-Modus wählen')
    limit=pattern_limit(body.search_mode)
    if body.schedules:
        if len(body.schedules)>limit: raise HTTPException(422,"Suchmodus: zu viele Wochenzeitmuster")
        return body.schedules
    daily=body.automatic_day_hours
    if daily:
        if len(daily)!=7 or any(not row or len(row)>min(limit,24) or any(not 0<=h<=23 for h in row) for row in daily):
            raise HTTPException(422,'Sieben Tageslisten mit jeweils gültigen Stunden erforderlich')
        daily=[sorted(set(row)) for row in daily]
        if prod(map(len,daily))>limit: raise HTTPException(422,f'Maximal {limit} Wochenkombinationen; Tagesauswahl einschränken')
        patterns=combinations(*daily)
    else:
        if len(body.automatic_hours)>limit or any(not 0<=h<=23 for h in body.automatic_hours):
            raise HTTPException(422,'Gültige hypothetische Stunden erforderlich')
        patterns=((h,)*7 for h in sorted(set(body.automatic_hours)))
    try: zone=ZoneInfo(body.timezone)
    except (ValueError,ZoneInfoNotFoundError): raise HTTPException(422,'Unbekannte Zeitzone')
    schedules=[]
    for hours in patterns:
        pattern=[]
        for i,h in enumerate(hours):
            local=datetime.combine(body.monday+timedelta(days=i),datetime.min.time()).replace(hour=h)
            at=unique_local_time(local,zone)
            if at is None: break
            pattern.append(at.isoformat())
        if len(pattern)==7: schedules.append(pattern)
    if not schedules: raise HTTPException(422,'Keine eindeutigen lokalen Zeitmuster')
    return schedules


# Only these existing evaluate() codes are emitted monotonically per event
# pair. New unknown findings default to a zero lower-bound contribution until
# their semantics are explicitly reviewed. Do not deduplicate these codes
# across pairs without revising the optimization contract and tests.
PAIRWISE_UNKNOWN_CODES=frozenset({'unresolved_context','biotin','lab_context'})


def pairwise_unknown_count(result):
    return sum(c['severity']=='unknown' and c['code'] in PAIRWISE_UNKNOWN_CODES
               for c in result['conflicts'])


def bounded_candidate_order(groups):
    """Enumerate additive lower-bound prefixes in ascending order.

    Rows carry their original ordinal. The union of medication times is not
    additive, so it is deliberately excluded from the heap key. The caller
    must check the full lower bound, including the original stable tie order.
    One/two groups use the existing bounded-memory paths. More groups
    use a lazy unique-parent frontier: no Cartesian product is materialized.
    MultiSearch bounds both full evaluations and frontier visits.
    """
    if not groups or any(not group for group in groups):
        return
    ordered=[sorted(group,key=lambda row:(row[5],row[2],row[3],row[6])) for group in groups]
    if len(ordered)==1:
        for row in ordered[0]:
            yield (row,)
        return
    if len(ordered)>2:
        # Every index tuple except the origin has one parent: decrement its
        # first nonzero coordinate. Thus each tuple is enqueued exactly once.
        # Sorted additive lexicographic prefixes never decrease along edges.
        def entry(indices):
            rows=tuple(group[i] for group,i in zip(ordered,indices))
            return (sum(r[5] for r in rows),sum((r[2] for r in rows),Fraction(0)),sum(r[3] for r in rows),indices)
        origin=(0,)*len(ordered)
        heap=[entry(origin)]
        while heap:
            *_,indices=heappop(heap)
            yield tuple(group[i] for group,i in zip(ordered,indices))
            first=next((i for i,n in enumerate(indices) if n),len(indices)-1)
            for i in range(first+1):
                if indices[i]+1<len(ordered[i]):
                    child=indices[:i]+(indices[i]+1,)+indices[i+1:]
                    heappush(heap,entry(child))
        return
    left,right=ordered
    def entry(i,j):
        a,b=left[i],right[j]
        return (a[5]+b[5],a[2]+b[2],a[3]+b[3],i,j)
    heap=[entry(i,0) for i in range(len(left))]
    heapify(heap)
    while heap:
        _,_,_,i,j=heappop(heap)
        yield left[i],right[j]
        if j+1<len(right): heappush(heap,entry(i,j+1))


def multi_variants(db,sid,body):
    """Joint ranking of context-conditioned amount plans across all supplied patterns."""
    if len({r.ingredient_id for r in body.optimizers})!=len(body.optimizers):
        raise HTTPException(422,'Wirkstoff doppelt ausgewählt')
    schedules=generated_schedules(body)
    snapshot=screening_snapshot(db,sid)
    enforce_stock={req.ingredient_id for req in body.optimizers if req.enforce_stock}
    groups=[]; searched=rejected=0
    for req in sorted(body.optimizers,key=lambda r:r.ingredient_id,reverse=True):
        trial=JointSearch(synthetic=True,timezone=body.timezone,events=body.events,optimizer=req,monday=body.monday,schedules=schedules,search_mode=body.search_mode)
        # Every other positive, no-pause group needs at least seven rows.
        # Reserve these before truncating each individual amount shortlist.
        result=joint_variants(db,sid,trial,all_candidates=True,snapshot=snapshot,reserved_events=7*(len(body.optimizers)-1))
        searched+=result['searched']; rejected+=result['rejected']
        groups.append(result['variants'])
    # evaluate() emits unknown findings per medication/context pair, without
    # suppressing existing findings when more rows are added. Thus the sum of
    # per-group increments plus baseline is a lower bound for the joint plan.
    # Any future non-monotone/deduplicating unknown rule requires revisiting
    # this bound (or using zero instead). Whole-plan checks remain mandatory.
    baseline=evaluate(db,sid,body,snapshot=snapshot)
    baseline_unknown=pairwise_unknown_count(baseline)
    targets={r.ingredient_id:Fraction(r.target)*(7 if r.period=='day' else 1) for r in body.optimizers}
    prepared=[]
    for group in groups:
        rows=[]
        for ordinal,v in enumerate(group):
            added=[r for r in v['events'] if r['index']>=len(body.events)]
            ing=next(r['ingredient'] for r in added)
            amount=v['amount_variant']
            error=abs(Fraction(amount['deviation']))*100/targets[ing]
            unknown_increment=pairwise_unknown_count(v)-baseline_unknown
            if unknown_increment<0:
                raise RuntimeError('Verletzte monotone Konfliktschranke; Solver nicht verwendbar')
            rows.append((added,{'ingredient':ing,'variant':amount},error,amount['secondary_score'],frozenset(r['utc'] for r in v['events'] if r['kind']=='medication'),unknown_increment,ordinal))
        prepared.append(rows)
    ranked=[]; visited=pruned=checked_count=0; tail_pruned=0
    combined=prod(map(len,prepared))
    extended=body.search_mode=='extended'
    ordered_search=extended or len(prepared)>2
    candidates_iter=bounded_candidate_order(prepared) if ordered_search else combinations(*prepared)
    for candidates in candidates_iter:
        visited+=1
        # A separate traversal budget also bounds large equal-prefix plateaus.
        if len(prepared)>2 and visited>MAX_COMBINED_RANK_VISITS:
            raise HTTPException(422,f'Suchbudget ({MAX_COMBINED_RANK_VISITS} Rangschranken) erreicht; Suchraum verkleinern. Kein abschließendes Optimum.')
        error=sum((c[2] for c in candidates),Fraction(0))
        secondary=sum(c[3] for c in candidates)
        unknown_bound=baseline_unknown+sum(c[5] for c in candidates)
        times=len(set().union(*(c[4] for c in candidates)))
        ordinal=tuple(c[6] for c in candidates)
        lower=(unknown_bound,error,secondary,times,ordinal)
        # Prefix order is monotone. Strict comparison preserves ties whose
        # time-union or original ordinal might still improve the ranking.
        if ordered_search and len(ranked)==3:
            if lower[:3]>ranked[-1][0][:3]:
                tail_pruned=combined-visited+1
                pruned+=tail_pruned
                break
            if lower>=ranked[-1][0]:
                pruned+=1; continue
        if checked_count>=MAX_COMBINED_FULL_CHECKS:
            raise HTTPException(422,f'Prüfbudget ({MAX_COMBINED_FULL_CHECKS} kombinierte Vollprüfungen) erreicht; Suchraum verkleinern. Kein abschließendes Optimum.')
        checked_count+=1
        events=list(body.events); amounts=[]
        for added,amount,_,_,_,_,_ in candidates:
            events.extend(Event.model_validate({k:r[k] for k in Event.model_fields if k in r}) for r in added)
            amounts.append(amount)
        if len(events)>200: rejected+=1; continue
        result=evaluate(db,sid,Plan(synthetic=True,timezone=body.timezone,events=events),snapshot=snapshot)
        if any(c['severity'] in ('hard','evidence') for c in result['conflicts']) or mandatory_stock_findings(result,enforce_stock): rejected+=1; continue
        key=(sum(c['severity']=='unknown' for c in result['conflicts']),error,secondary,times,ordinal)
        if pairwise_unknown_count(result)<unknown_bound:
            raise RuntimeError('Verletzte monotone Konfliktschranke; Solver nicht verwendbar')
        ranked.append((key,dict(result,amount_variants=amounts, objectives={'unresolved_count':key[0],'sum_absolute_relative_percent':float(key[1]),'secondary_score':key[2],'distinct_medication_times':key[3]})))
        ranked.sort(key=lambda x:x[0]); del ranked[3:]
    return {'clinical_ready':False,'status':'research_only' if ranked else 'no_candidate','searched':searched+checked_count,'rejected':rejected,'combined_candidates':combined,'combined_checked':checked_count,'combined_pruned':pruned,'combined_tail_pruned':tail_pruned,'search_mode':body.search_mode,'pattern_count':len(schedules),'amount_limit':amount_limit(body.search_mode),'variants':[r for _,r in ranked],'coverage':'Kontextabhängige Mengenpläne je Wochenmuster; begrenzter Suchraum. Schranken kürzen nur die kombinierte Rangliste. Kein uneingeschränktes globales Optimum, keine medizinische Freigabe.'}



class WorkspacePlan(Synthetic):
    expected_revision: StrictInt = Field(ge=0)
    scope_id: str
    search: MultiSearch

    @model_validator(mode="after")
    def editor_capacity(self):
        # The existing editor has two slots. Never persist an API plan that
        # the editor would silently truncate on restoration.
        if len(self.search.optimizers)>2:
            raise ValueError('Szenarioeditor unterstützt derzeit zwei Wirkstoffpositionen; erweiterte Suche nur als nichtpersistente Testabfrage')
        return self


class WorkspaceSelection(Synthetic):
    expected_revision: StrictInt = Field(ge=0)
    variant: StrictInt = Field(ge=0,le=2)

class ReviewPreviewRequest(Synthetic):
    expected_revision: StrictInt = Field(ge=0)


class ReviewRequest(ReviewPreviewRequest):
    decision: Literal['medical_unreviewed','not_evaluable','rejected','simulated_physician_confirmation']
    source_ref: str = Field(pattern=r'^TEST-[A-Za-z0-9_-]{1,80}$')
    documented_on: date
    reason: str = Field(min_length=1,max_length=500)

    @field_validator('documented_on',mode='before')
    @classmethod
    def iso_date(cls,value):
        if not isinstance(value,str) or len(value)!=10: raise ValueError('ISO-Datum erforderlich')
        parsed=date.fromisoformat(value)
        if parsed.isoformat()!=value: raise ValueError('ISO-Datum erforderlich')
        return parsed

    @model_validator(mode='after')
    def nonblank(self):
        if not self.reason.strip(): raise ValueError('Begründung fehlt')
        return self


def review_snapshot(payload, variant, optimized):
    """Record evidence status without implying clinical validation."""
    conflicts=variant['conflicts']
    return {
        'mathematical_status':'hard_conflict' if any(c['severity']=='hard' for c in conflicts) else ('candidate_in_limited_search' if optimized else 'screened_only'),
        'scientific_status':'partial_screening_only',
        'hypothetical':True,
        'clinical_ready':False,
        'forecast_ready':False,
        'approval':'not_evaluable',
        'rule_version':variant['rule_version'],
        'conflicts':conflicts,
        'subject_sha256':sha256(json.dumps({k:v for k,v in payload.items() if k!='planning_review'},sort_keys=True,ensure_ascii=False,allow_nan=False).encode()).hexdigest(),
    }


def nominal_event_signature(result):
    """Compare each actual medication input, not just canceling weekly sums.

    IDs are deliberately not required for older saved variants. Exact rational
    quantities avoid false differences from decimal string formatting.
    """
    return Counter((e['utc'], e['product_id'], e['half_units'], e['ingredient'],
                    Fraction(e['nominal_ug']))
                   for e in result['events'] if e['kind']=='medication')


def stock_required(planning):
    return {r['ingredient_id'] for r in planning['search']['optimizers'] if r.get('enforce_stock',False)}


def screening_blockers(original,current, *, block_unknown=True,enforce_stock=()):
    blockers=[]
    if not any(e['kind']=='medication' for e in current['events']):
        blockers.append({'code':'no_medication','stage':'current'})
    severities=('hard','evidence','unknown') if block_unknown else ('hard','evidence')
    for stage,result in (('saved',original),('current',current)):
        for conflict in result['conflicts']:
            if conflict['severity'] in severities or conflict['code']=='unverified_product':
                blockers.append({'code':'screening_conflict','stage':stage,'finding':conflict})
        for conflict in mandatory_stock_findings(result,enforce_stock):
            blockers.append({'code':'screening_conflict','stage':stage,'finding':conflict|{'severity':'hard','message':'Verbindlicher Vorrat: '+conflict['message']}})
    if original['nominal_totals_ug']!=current['nominal_totals_ug']:
        blockers.append({'code':'nominal_totals_changed','stage':'comparison'})
    elif nominal_event_signature(original)!=nominal_event_signature(current):
        blockers.append({'code':'nominal_events_changed','stage':'comparison'})
    return blockers


def recheck_saved_variant(db, planning, variant, *, snapshot=None):
    plan=Plan(synthetic=True,timezone=planning['search']['timezone'],events=[Event.model_validate({k:r[k] for k in Event.model_fields if k in r}) for r in variant['events']])
    return plan,evaluate(db,planning['scope_id'],plan,snapshot=snapshot)


def check_model_variant(db, planning, variant, *, snapshot=None):
    plan,current=recheck_saved_variant(db,planning,variant,snapshot=snapshot)
    if screening_blockers(variant,current,enforce_stock=stock_required(planning)) or any(r['kind']!='medication' for r in current['events']):
        raise HTTPException(422,'Historische oder aktuelle Konflikte, ungeklärte Einflüsse oder geänderte Wirkstoffdaten; keine Modellkopplung')
    return plan,current


def review_preflight(original, current, *, enforce_stock=()):
    """One gate for preview and persistence; never grants clinical authority."""
    blockers=screening_blockers(original,current,enforce_stock=enforce_stock)
    return {'stored':False,'clinical_ready':False,'forecast_ready':False,
            'physician_verified':False,'approval':'not_evaluable',
            'simulated_confirmation_allowed':not blockers,'blockers':blockers,
            'saved_rule_version':original['rule_version'],'current_rule_version':current['rule_version'],
            'saved_events':original['events'],'current_events':current['events'],
            'required_documentation':['source_ref','documented_on','reason']}


def make_review(body, payload, original, current, subject_revision, variant=None, *, enforce_stock=()):
    # Recheck at write time; a successful preview is never an authorization.
    if body.decision=='simulated_physician_confirmation' and not review_preflight(original,current,enforce_stock=enforce_stock)['simulated_confirmation_allowed']:
        raise HTTPException(422,'Konflikte, ungeklärte Einflüsse oder geänderte Wirkstoffdaten; keine fiktive Bestätigung dokumentieren')
    snapshot=review_snapshot(payload,current,variant is not None)
    def counts(result):
        return dict(Counter(c['severity'] for c in result['conflicts']))
    snapshot['screening_comparison']={
        'saved_rule_version':original['rule_version'],
        'current_rule_version':current['rule_version'],
        'saved_counts':counts(original),'current_counts':counts(current),
        'saved_conflicts':original['conflicts'],
        'saved_events':original['events'],'current_events':current['events'],
        'nominal_totals_changed':original['nominal_totals_ug']!=current['nominal_totals_ug'],
        'nominal_events_changed':nominal_event_signature(original)!=nominal_event_signature(current),
    }
    if original['nominal_totals_ug']!=current['nominal_totals_ug'] or nominal_event_signature(original)!=nominal_event_signature(current):
        snapshot['mathematical_status']='not_evaluable'
    if any(c['severity']=='hard' for c in original['conflicts']):
        snapshot['mathematical_status']='hard_conflict'
    return snapshot|{
        'decision':body.decision,'source_ref':body.source_ref,
        'documented_on':body.documented_on.isoformat(),'reason':body.reason.strip(),
        'subject_revision':subject_revision,'variant':variant,
        'selection_rule_version':original['rule_version'],
        'recorded_at':now(),'source_kind':'unverified_synthetic_documentation',
        'physician_verified':False,
    }


class SavedModelRun(Synthetic):
    confirm_chemical_assumptions: StrictBool
    duration: Literal[24,72,168,336] = 168


def selected_plan(db,wid,rev):
    from turtlewatch.simulator import workspace, revision
    w=workspace(db,wid); p=revision(db,wid,rev)['payload'].get('planning')
    if not p or p['selected'] is None: raise HTTPException(422,'Keine gespeicherte Planungsvariante ausgewählt')
    scope(db,'simulations',p['scope_id'])
    if db.execute('SELECT baseline_id FROM health_scope WHERE id=?',(p['scope_id'],)).fetchone()[0]!=w['baseline_id']:
        raise HTTPException(422,'Ausgangsakte stimmt nicht überein')
    v=p['result']['variants'][p['selected']]
    return p, v


@dataclass(frozen=True)
class ScreenedModelInputs:
    """One short, consistent database snapshot, not a medical authorization."""
    scope_id: str
    plan: Plan
    checked: dict
    products: dict
    signature: tuple


@dataclass(frozen=True)
class SelectedModelInputs:
    screened: ScreenedModelInputs
    variant: int
    saved_rule_version: str
    was_current: bool


def screened_model_inputs(db,sid,plan,checked,snapshot, *, enforce_stock=()):
    """Build immutable-by-convention model inputs inside the read transaction.

    Compare applicable rule revisions, exact event amounts, product identity
    and binding inventory after integration. The model never reads live data
    during the numerical calculation. Nonbinding inventory changes do not
    invalidate the model's physical inputs.
    """
    if any(c['severity'] in ('hard','evidence','unknown') for c in checked['conflicts']):
        raise HTTPException(422,'Konflikte oder ungeklärte Einflüsse; keine Modellkopplung')
    rows=[r for r in checked['events'] if r['kind']=='medication']
    if not rows or len(rows)!=len(checked['events']):
        raise HTTPException(422,'Nur reine künstliche LT4/LT3-Ereignisse unterstützt')
    products={}
    for pid in sorted({r['product_id'] for r in rows}):
        product_row=db.execute('SELECT p.*,i.chemical_form FROM product p JOIN ingredient i ON i.id=p.ingredient_id WHERE p.id=?',(pid,)).fetchone()
        if product_row is None: raise HTTPException(422,'Präparat nicht verfügbar')
        products[pid]=dict(product_row)
    binding_stock=tuple(sorted({(r['product_id'],snapshot.stock.get(r['product_id'],0)) for r in rows if r['ingredient'] in enforce_stock}))
    signature=(snapshot.rule_identity, tuple(sorted(nominal_event_signature(checked).items())),
               tuple((pid,json.dumps(p,sort_keys=True,ensure_ascii=False)) for pid,p in products.items()), binding_stock)
    return ScreenedModelInputs(sid,plan,checked,products,signature)


def standalone_model_inputs(db,sid,plan):
    scope(db,'simulations',sid)
    snapshot=screening_snapshot(db,sid)
    return screened_model_inputs(db,sid,plan,evaluate(db,sid,plan,snapshot=snapshot),snapshot)


def selected_model_inputs(db,wid,rev, *, require_current=False):
    from turtlewatch.simulator import revision
    current=revision(db,wid)['revision']==rev
    if require_current and not current: raise HTTPException(409,'Szenariorevision geändert – neu laden')
    p,v=selected_plan(db,wid,rev)
    snapshot=screening_snapshot(db,p['scope_id'])
    plan,checked=check_model_variant(db,p,v,snapshot=snapshot)
    screened=screened_model_inputs(db,p['scope_id'],plan,checked,snapshot,enforce_stock=stock_required(p))
    return SelectedModelInputs(screened,p['selected'],v['rule_version'],current)


def verify_selected_model_inputs(db,wid,rev,original):
    """Recheck after the numerical run, using a fresh transaction.

    Explicit historical runs remain available. A request that started at the
    current revision must not silently become historical during computation.
    """
    try:
        current=selected_model_inputs(db,wid,rev,require_current=original.was_current)
    except HTTPException as e:
        if e.status_code not in (404,409,422): raise
        raise HTTPException(409,'Szenario oder Modellvoraussetzungen während Berechnung geändert – neu laden und erneut prüfen') from e
    if (current.variant,current.saved_rule_version,current.screened.signature)!=(original.variant,original.saved_rule_version,original.screened.signature):
        raise HTTPException(409,'Modellvoraussetzungen während Berechnung geändert – erneut prüfen')


def verify_standalone_model_inputs(db,original):
    try:
        current=standalone_model_inputs(db,original.scope_id,original.plan)
    except HTTPException as e:
        if e.status_code not in (404,409,422): raise
        raise HTTPException(409,'Modellvoraussetzungen während Berechnung geändert – erneut prüfen') from e
    if current.signature!=original.signature:
        raise HTTPException(409,'Modellvoraussetzungen während Berechnung geändert – erneut prüfen')


def model_run(inputs,body,workspace_id=None,revision=None):
    """Numerical integration of an already checked snapshot; no database IO."""
    rows=inputs.checked['events']
    start=datetime.fromisoformat(rows[0]['utc']); events=[]; expected={k:0. for k in ('t4','t3')}
    for r in rows:
        drug=r['ingredient']; p=inputs.products[r['product_id']]; ev=matched_chemical_evidence(r['product_id'],p)
        if not ev or ev['ingredient']!=drug: raise HTTPException(422,'Chemische Identität nicht bestätigt')
        mol=Fraction(r['nominal_ug'])/Fraction(CHEMISTRY[drug]['salt_molar_mass']); expected[drug]+=float(mol)
        hour=(datetime.fromisoformat(r['utc'])-start).total_seconds()/3600
        if hour>=body.duration: raise HTTPException(422,'Ereignis außerhalb des Modellzeitraums')
        events.append(OralEvent(hour=hour,amount=float(mol)*MOLAR_MASS[drug],ingredient=drug))
    try: result=run_events(SystemicRequest(synthetic=True,duration=body.duration,workspace_id=workspace_id,revision=revision),events)
    except (ValueError,OverflowError) as e: raise HTTPException(422,str(e)) from e
    if any(abs(result['inputs_free_hormone_umol'][k]-v)>1e-10 for k,v in expected.items()): raise HTTPException(422,'Stoffmengenbilanz fehlgeschlagen')
    result['planning_context']={'scope_id':inputs.scope_id,'start_utc':start.isoformat(),'plan':body.model_dump(),'expected_umol':expected,'rule_version':inputs.checked['rule_version']}
    result['limitations'].append('Künstlicher Zeitplan, keine persönliche Prognose oder Wechselwirkungsmodellierung; chemische Äquivalenz ist keine Bioäquivalenz.')
    return result

def router(path):
    r=APIRouter(prefix='/api/v1/planning')
    @r.post('/simulations/{sid}/project-medication-plans')
    def project_plans(sid:str,body:PlanProjectionRequest):
        with connection(path) as db:
            db.execute('BEGIN')
            return project_medication_plans(db,sid,body)
    @r.post('/simulations/{sid}/evaluate')
    def check(sid:str,body:Plan):
        with connection(path) as db:
            db.execute('BEGIN'); scope(db,'simulations',sid); return evaluate(db,sid,body)
    @r.post('/simulations/{sid}/save',status_code=201)
    def save(sid:str,body:Plan):
        with connection(path) as db:
            db.execute('BEGIN IMMEDIATE'); scope(db,'simulations',sid)
            pid=body.plan_id or str(uuid4()); rev=db.execute('SELECT max(revision) FROM planning_revision WHERE scope_id=? AND plan_id=?',(sid,pid)).fetchone()[0] or 0
            if rev!=body.revision or (body.plan_id and rev==0): raise HTTPException(409,'Revision stimmt nicht')
            if rev:
                previous=db.execute('SELECT payload FROM planning_revision WHERE scope_id=? AND plan_id=? AND revision=?',(sid,pid,rev)).fetchone()
                protect_locked_events(json.loads(previous['payload']),body)
            result=evaluate(db,sid,body); eid=str(uuid4())
            db.execute('INSERT INTO planning_revision VALUES (?,?,?,?,?,?,?)',(eid,sid,pid,rev+1,body.model_dump_json(),json.dumps(result,ensure_ascii=False),now()))
            return dict(id=eid,plan_id=pid,revision=rev+1,result=result)
    @r.get('/simulations/{sid}/history')
    def history(sid:str):
        with connection(path) as db:
            scope(db,'simulations',sid)
            return [dict(x)|{'payload':json.loads(x['payload']),'result':json.loads(x['result'])} for x in db.execute('SELECT * FROM planning_revision WHERE scope_id=? ORDER BY created_at,revision',(sid,))]
    def standalone_review_inputs(db,sid,pid,body):
        scope(db,'simulations',sid)
        row=db.execute('SELECT * FROM planning_revision WHERE scope_id=? AND plan_id=? ORDER BY revision DESC LIMIT 1',(sid,pid)).fetchone()
        if not row: raise HTTPException(404,'Testplan nicht gefunden')
        if row['revision']!=body.expected_revision: raise HTTPException(409,'Planrevision stimmt nicht')
        payload=json.loads(row['payload']); original=json.loads(row['result'])
        plan=Plan.model_validate(payload|{'plan_id':pid,'revision':row['revision']})
        current=evaluate(db,sid,plan)
        return row,payload,original,plan,current

    @r.post('/simulations/{sid}/plans/{pid}/review-preview')
    def preview_plan_review(sid:str,pid:str,body:ReviewPreviewRequest):
        with connection(path) as db:
            db.execute('BEGIN')
            row,_,original,_,current=standalone_review_inputs(db,sid,pid,body)
            return review_preflight(original,current)|{'subject_revision':row['revision'],'variant':None}

    @r.post('/simulations/{sid}/plans/{pid}/review',status_code=201)
    def review_plan(sid:str,pid:str,body:ReviewRequest):
        with connection(path) as db:
            db.execute('BEGIN IMMEDIATE')
            row,payload,original,plan,current=standalone_review_inputs(db,sid,pid,body)
            record=make_review(body,payload,original,current,row['revision'])
            result=current|{'planning_review':record}
            eid=str(uuid4()); n=row['revision']+1
            db.execute('INSERT INTO planning_revision VALUES (?,?,?,?,?,?,?)',(eid,sid,pid,n,plan.model_dump_json(),json.dumps(result,ensure_ascii=False),now()))
            return dict(id=eid,plan_id=pid,revision=n,result=result)
    @r.get('/simulations/{sid}/plans/{pid}/reviews')
    def reviews_plan(sid:str,pid:str):
        with connection(path) as db:
            scope(db,'simulations',sid)
            rows=db.execute('SELECT revision,result FROM planning_revision WHERE scope_id=? AND plan_id=? ORDER BY revision DESC',(sid,pid)).fetchall()
            if not rows: raise HTTPException(404,'Testplan nicht gefunden')
            return [{'revision':row['revision'],**review} for row in rows if (review:=json.loads(row['result']).get('planning_review')) is not None]
    @r.post('/simulations/{sid}/amount-variants')
    def variants(sid:str,body:OptimizeRequest):
        if body.hypothetical or body.allow_zero_days or not Fraction(body.target): raise HTTPException(422,'Keine hypothetische Teilung oder Einnahmepausen in dieser Planung')
        with connection(path) as db:
            db.execute('BEGIN'); scope(db,'simulations',sid)
            body=with_scope_stock(body,balances(db,sid))
            catalog={p['id']:dict(p)|{'source':json.loads(p['source'])} for p in db.execute('SELECT * FROM product')}
            try: return solve(body,catalog)
            except ValueError as e: raise HTTPException(422,str(e)) from e
    @r.post('/simulations/{sid}/time-variants')
    def times(sid:str,body:TimeSearch):
        with connection(path) as db:
            db.execute('BEGIN'); scope(db,'simulations',sid); return time_variants(db,sid,body)
    @r.post('/simulations/{sid}/joint-variants')
    def joint(sid:str,body:JointSearch):
        with connection(path) as db:
            db.execute('BEGIN'); scope(db,'simulations',sid); return joint_variants(db,sid,body)
    @r.post('/simulations/{sid}/multi-variants')
    def multi(sid:str,body:MultiSearch):
        with connection(path) as db:
            db.execute('BEGIN'); scope(db,'simulations',sid); return multi_variants(db,sid,body)
    @r.post('/workspaces/{wid}/save-search')
    def save_search(wid:str,body:WorkspacePlan):
        from turtlewatch.simulator import check as check_workspace, insert
        with connection(path) as db:
            db.execute('BEGIN IMMEDIATE'); w,old=check_workspace(db,wid,body)
            if old['payload']['medication_locked']: raise HTTPException(409,'Medikation gesperrt')
            scope(db,'simulations',body.scope_id)
            baseline=db.execute('SELECT baseline_id FROM health_scope WHERE id=?',(body.scope_id,)).fetchone()[0]
            if baseline!=w['baseline_id']: raise HTTPException(422,'Ausgangsakte stimmt nicht überein')
            previous=old['payload'].get('planning')
            if previous:
                if previous['scope_id']!=body.scope_id and any(e.get('locked',True) for e in previous['search']['events']):
                    raise HTTPException(409,'Testbereich gesperrter Ereignisse nicht ändern')
                protect_locked_events(previous['search'],body.search)
            result=multi_variants(db,body.scope_id,body.search)
            payload=old['payload']|{'planning':{'scope_id':body.scope_id,'search':body.search.model_dump(mode='json'),'result':result,'selected':None}}
            payload.pop('planning_invalidated',None)
            return insert(db,wid,old['revision']+1,payload)
    @r.post('/workspaces/{wid}/select-variant')
    def select_variant(wid:str,body:WorkspaceSelection):
        from turtlewatch.simulator import check as check_workspace, insert
        with connection(path) as db:
            db.execute('BEGIN IMMEDIATE'); w,old=check_workspace(db,wid,body)
            if old['payload']['medication_locked']: raise HTTPException(409,'Medikation gesperrt')
            p=old['payload'].get('planning')
            if not p or body.variant>=len(p['result']['variants']): raise HTTPException(422,'Variante nicht verfügbar')
            candidate=p['result']['variants'][body.variant]
            scope(db,'simulations',p['scope_id'])
            _,current=recheck_saved_variant(db,p,candidate)
            if candidate['rule_version']!=current['rule_version'] or screening_blockers(candidate,current,block_unknown=False,enforce_stock=stock_required(p)):
                raise HTTPException(409,'Gespeicherte Variante nicht mehr konsistent; Suche erneut ausführen')
            # Preserve the original search result; selection is a separate revision, not a prescription.
            payload=old['payload']|{'planning':p|{'selected':body.variant}}
            return insert(db,wid,old['revision']+1,payload)
    def workspace_review_inputs(db,wid,body):
        from turtlewatch.simulator import check as check_workspace
        _,old=check_workspace(db,wid,body)
        p,v=selected_plan(db,wid,old['revision'])
        _,current=recheck_saved_variant(db,p,v)
        return old,p,v,current

    @r.post('/workspaces/{wid}/review-preview')
    def preview_workspace_review(wid:str,body:ReviewPreviewRequest):
        with connection(path) as db:
            db.execute('BEGIN')
            old,p,v,current=workspace_review_inputs(db,wid,body)
            return review_preflight(v,current,enforce_stock=stock_required(p))|{'subject_revision':old['revision'],'variant':p['selected']}

    @r.post('/workspaces/{wid}/review',status_code=201)
    def review(wid:str,body:ReviewRequest):
        from turtlewatch.simulator import insert
        with connection(path) as db:
            db.execute('BEGIN IMMEDIATE')
            old,p,v,current=workspace_review_inputs(db,wid,body)
            record=make_review(body,old['payload'],v,current,old['revision'],p['selected'],enforce_stock=stock_required(p))
            return insert(db,wid,old['revision']+1,old['payload']|{'planning_review':record},record_review=True)
    @r.get('/workspaces/{wid}/reviews')
    def reviews(wid:str):
        from turtlewatch.simulator import workspace
        with connection(path) as db:
            workspace(db,wid)
            rows=db.execute('SELECT revision,payload FROM sim_revision WHERE workspace_id=? ORDER BY revision DESC',(wid,))
            return [{'revision':row['revision'],**review} for row in rows if (review:=json.loads(row['payload']).get('planning_review')) is not None]
    def saved_model_result(wid,rev,body, *, preview):
        if not body.confirm_chemical_assumptions: raise HTTPException(422,'Chemische Annahmen ausdrücklich bestätigen')
        # Do not keep a SQLite read lock during a potentially expensive model run.
        with connection(path) as db:
            db.execute('BEGIN')
            inputs=selected_model_inputs(db,wid,rev,require_current=preview)
        plan=inputs.screened.plan
        model=ModelRun(synthetic=True,timezone=plan.timezone,events=plan.events,confirm_chemical_assumptions=True,duration=body.duration)
        result=model_run(inputs.screened,model,workspace_id=wid,revision=rev)
        result['planning_context'].update(workspace_id=wid,revision=rev,variant=inputs.variant,saved_rule_version=inputs.saved_rule_version)
        # Recheck the latest inputs. Persisting a result and rechecking its
        # prerequisites happen inside one write transaction.
        with connection(path) as db:
            db.execute('BEGIN' if preview else 'BEGIN IMMEDIATE')
            verify_selected_model_inputs(db,wid,rev,inputs)
            if preview: return {'stored':False,'result':result}
            rid=str(uuid4());db.execute('INSERT INTO research_run VALUES (?,?,?,?)',(rid,'AP11-plan-research/1',json.dumps({'result':result},allow_nan=False),now()))
            return {'id':rid,'result':result}
    @r.post('/workspaces/{wid}/{rev}/model-preview')
    def saved_model_preview(wid:str,rev:int,body:SavedModelRun):
        return saved_model_result(wid,rev,body,preview=True)
    @r.post('/workspaces/{wid}/{rev}/model-run',status_code=201)
    def saved_model(wid:str,rev:int,body:SavedModelRun):
        return saved_model_result(wid,rev,body,preview=False)
    @r.post('/simulations/{sid}/model-run',status_code=201)
    def model(sid:str,body:ModelRun):
        with connection(path) as db:
            db.execute('BEGIN')
            inputs=standalone_model_inputs(db,sid,body)
        result=model_run(inputs,body)
        with connection(path) as db:
            db.execute('BEGIN IMMEDIATE')
            verify_standalone_model_inputs(db,inputs)
            rid=str(uuid4())
            db.execute('INSERT INTO research_run VALUES (?,?,?,?)',(rid,'AP11-plan-research/1',json.dumps({'result':result},allow_nan=False),now()))
            return {'id':rid,'result':result}
    return r
