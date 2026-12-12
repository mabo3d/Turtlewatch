"""Dimensionless educational dynamics. No physiological parameter mapping."""
import math
from datetime import datetime
from typing import Annotated
from pydantic import BaseModel, ConfigDict, Field, StrictBool
from fastapi import APIRouter, HTTPException
from turtlewatch.db import connection
from turtlewatch.simulator import workspace, revision

class Strict(BaseModel):
    model_config=ConfigDict(extra='forbid',allow_inf_nan=False)
class Pulse(Strict):
    hour: float=Field(ge=0,le=8760)
    amount: float=Field(ge=0,le=10000)
class Learning(Strict):
    synthetic: StrictBool
    duration: float=Field(ge=0.000001,le=8760)
    step: float=Field(ge=0.000001,le=24)
    half_life: float=Field(ge=0.000001,le=8760)
    effect_tau: float=Field(ge=0.000001,le=8760)
    delay: float=Field(ge=0,le=8760)
    initial: float=Field(default=0,ge=0,le=10000)
    pulses: Annotated[list[Pulse],Field(max_length=1000)]=[]

MODEL='dimensionless-decay-lag/1'
def simulate(req):
    if not req.synthetic: raise ValueError('Nur synthetische Lernmodelle')
    if req.duration/req.step>10000: raise ValueError('Maximal 10000 Zeitschritte')
    if any(p.hour>req.duration for p in req.pulses): raise ValueError('Ereignis außerhalb des Zeitraums')
    k=math.log(2)/req.half_life; b=1/req.effect_tau
    events={}
    for p in req.pulses:
        t=p.hour+req.delay
        if t<=req.duration: events[t]=events.get(t,0)+p.amount
    times=sorted(set([0.,req.duration]+[i*req.step for i in range(1,math.ceil(req.duration/req.step))]+list(events)))
    x=req.initial;y=0.;last=0.;points=[]
    for t in times:
        dt=t-last; a=math.exp(-k*dt); c=math.exp(-b*dt)
        # Stable convolution of two exponential kernels, including equal rates.
        z=abs(b-k)*dt
        kernel=dt*math.exp(-min(b,k)*dt)*(-math.expm1(-z)/z if z else 1)
        y=y*c+b*x*kernel; x=x*a+events.get(t,0);last=t
        points.append({'hour':t,'state':x,'response':y,'input':events.get(t,0)})
    return {'model':MODEL,'clinical_ready':False,'forecast':None,'unit':'dimensionless','assumptions':req.model_dump(),'points':points,'equilibrium':None,'label':'Mathematisches Lernmodell; keine Hormon- oder Blutwerte'}

def router(path):
    r=APIRouter(prefix='/api/v1/timeline')
    @r.post('/learn')
    def learn(body:Learning):
        try:return simulate(body)
        except ValueError as e:raise HTTPException(422,str(e)) from e
    @r.get('/workspaces/{sid}/{rev}/events')
    def events(sid:str,rev:int):
        with connection(path) as db:
            workspace(db,sid); p=revision(db,sid,rev)['payload']
            facts=[dict(x) for x in db.execute('SELECT id,revision,source_id,source_revision FROM knowledge_fact ORDER BY id,revision')]
        result=p.get('result') or {}; variants=result.get('variants',[])
        planning=p.get('planning'); selected=None
        if planning and planning['selected'] is not None:
            rows=planning['result']['variants'][planning['selected']]['events']
            start=datetime.fromisoformat(next(e['utc'] for e in rows if e['kind']=='medication'))
            selected={'variant':planning['selected'],'timezone':planning['search']['timezone'],'start_utc':start.isoformat(),'events':[dict(e,hour=(datetime.fromisoformat(e['utc'])-start).total_seconds()/3600) for e in rows], 'clinical_ready':False}
        return {'planning_selection':selected,'workspace_id':sid,'revision':rev,'model':None,'clinical_ready':False,'forecast':None,'evidence_revisions':facts,'variants':[{'index':i,'events':[{'hour':24*j,'nominal':d['nominal'],'unit':'µg','parts':d['parts'],'products':result['products']} for j,d in enumerate(v['days'])]} for i,v in enumerate(variants)],'label':'Nominale mathematische Ereignisse; Stunde 0 des jeweiligen Tages als technische Konvention, keine Einnahmezeitempfehlung. Keine Kopplung an Lernmodell.'}
    return r
