"""Independent mathematical implementation of documented two-pool oral balance.
No Julia source copied; no systemic PK or clinical forecast.
"""
import math
from datetime import datetime
from typing import Literal
from fractions import Fraction
from pydantic import BaseModel, ConfigDict, StrictBool, Field
from fastapi import APIRouter, HTTPException
from turtlewatch.db import connection
from turtlewatch.simulator import workspace, revision

MODEL='thyrosim-oral-balance-research/1'
SOURCE='https://github.com/biona001/Thyrosim.jl/blob/master/src/thyrosim_odes.jl'
BLOB='1b4fc24abd99981af5fb2e636128e055fccc1dea'
RATES={'t4':(1.3,.88,.12*.88),'t3':(1.78,.88,.12*.88)}
class Strict(BaseModel):
    model_config=ConfigDict(extra='forbid',strict=True,allow_inf_nan=False)
class Event(Strict):
    hour:float=Field(ge=0,le=336)
    amount:float=Field(ge=0,le=10000)
    ingredient:Literal['t4','t3']
class Request(Strict):
    synthetic:StrictBool
    duration:float=Field(gt=0,le=336)
    events:list[Event]=Field(max_length=100)
class PlanRequest(Strict):
    synthetic:StrictBool
    variant:int=Field(ge=0,le=2)

def impulse(t,ingredient):
    d,a,e=RATES[ingredient]; k=a+e
    pill=math.exp(-d*t)
    gut=d/(d-k)*(math.exp(-k*t)-pill)
    processed=max(0.,1-pill-gut)
    return pill,gut,processed*a/k,processed*e/k

def run(body):
    if not body.synthetic or any(e.hour>body.duration for e in body.events):
        raise ValueError('Nur künstliche Ereignisse innerhalb des Zeitraums')
    times=sorted({0.,body.duration,*[i/4 for i in range(1,math.ceil(body.duration*4))],*[e.hour for e in body.events]})
    points=[]
    for t in times:
        row={'hour':t}
        for drug in RATES:
            events=[e for e in body.events if e.ingredient==drug and e.hour<=t]
            vals=[0.,0.,0.,0.]
            for e in events:
                for i,v in enumerate(impulse(t-e.hour,drug)):vals[i]+=e.amount*v
            total=sum(e.amount for e in events)
            row[drug]=dict(zip(('pill','gut','absorbed','loss'),vals))|{'input':total,'balance_error':sum(vals)-total}
        points.append(row)
    return {'model':MODEL,'synthetic':True,'clinical_ready':False,'forecast':None,'unit':'nominal µg','source':SOURCE,'source_blob':BLOB,'rates_per_hour':RATES,'assumptions':body.model_dump(),'points':points,'limitations':['Nominale Masse, keine Salz/Base-Umrechnung','Aufnahme kumulativ, keine Plasmakonzentration','Keine systemische Verteilung, Elimination oder SimThyr-Kopplung','Repository-Parameter, keine individuelle Bioverfügbarkeit','Keine Einnahmeempfehlung']}

def router(path):
    r=APIRouter(prefix='/api/v1/research')
    @r.post('/oral-absorption')
    def calculate(body:Request):
        try:return run(body)
        except ValueError as e:raise HTTPException(422,str(e)) from e
    @r.post('/oral-absorption/{sid}/{rev}')
    def plan(sid:str,rev:int,body:PlanRequest):
        if not body.synthetic:raise HTTPException(422,'Nur künstliche Daten')
        # Read one consistent snapshot, but do not lock the database while
        # constructing the numerical time series. Use the same safety gate as
        # systemic PK, then recheck prerequisites before returning results.
        with connection(path) as db:
            db.execute('BEGIN')
            workspace(db,sid); p=revision(db,sid,rev)['payload']
            inputs=None
            if p.get('planning') is not None:
                # Local import avoids a module cycle: planning uses OralEvent.
                from turtlewatch.planning import selected_model_inputs, verify_selected_model_inputs
                inputs=selected_model_inputs(db,sid,rev)
                if body.variant!=inputs.variant:
                    raise HTTPException(422,'Nur ausgewählte Planungsvariante verwendbar')
        if inputs is not None:
            plan=inputs.screened.plan
            checked=inputs.screened.checked
            rows=checked['events']
            start=datetime.fromisoformat(rows[0]['utc'])
            if len(rows)>100 or any(r['ingredient'] not in RATES for r in rows):
                raise HTTPException(422,'Plan außerhalb des Modellumfangs')
            events=[Event(hour=(datetime.fromisoformat(r['utc'])-start).total_seconds()/3600,amount=float(Fraction(r['nominal_ug'])),ingredient=r['ingredient']) for r in rows]
            duration=max(168.,math.ceil(events[-1].hour+24.))
            if duration>336: raise HTTPException(422,'Plan außerhalb des Modellzeitraums')
            result=calculate(Request(synthetic=True,duration=duration,events=events))|{'context':{'workspace_id':sid,'revision':rev,'variant':body.variant,'start_utc':start.isoformat(),'timezone':plan.timezone,'saved_rule_version':inputs.saved_rule_version,'rule_version':checked['rule_version'],'timing':'Explizite künstliche Einnahmezeitpunkte; keine Einnahmeempfehlung'}}
            with connection(path) as db:
                db.execute('BEGIN')
                verify_selected_model_inputs(db,sid,rev,inputs)
            return result
        opt=p.get('optimizer') or {};result=p.get('result') or {}; variants=result.get('variants',[])
        if body.variant>=len(variants) or opt.get('ingredient_id') not in RATES or result.get('hypothetical'):
            raise HTTPException(422,'Keine passende bestätigte mathematische Variante')
        events=[Event(hour=float(i*24),amount=float(Fraction(d['nominal'])),ingredient=opt['ingredient_id']) for i,d in enumerate(variants[body.variant]['days'])]
        return calculate(Request(synthetic=True,duration=192.,events=events))|{'context':{'workspace_id':sid,'revision':rev,'variant':body.variant,'timing':'Technische Tagesgrenzen, keine tatsächlichen Einnahmezeitpunkte'}}
    return r
