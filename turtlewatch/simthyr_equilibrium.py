"""SimThyr deterministic extension; derived from predictor.pas and simulator.pas.
Copyright and BSD-2 terms: docs/LICENSE-SimThyr.txt. Research only.
"""
import math,json
from uuid import uuid4
import numpy as np
from scipy.optimize import brentq
from fastapi import APIRouter,HTTPException
from pydantic import BaseModel,ConfigDict,StrictBool,Field
from typing import Literal
from turtlewatch.simthyr_port import DT,TRH,GH,LS,K3,F4,F3,FZ,GAINS,RATES,DELAYS,Delay,pt1,SOURCE,SOURCE_BLOB
from turtlewatch.db import connection
from turtlewatch.simulator import workspace,revision
from turtlewatch.health import now
PREDICTOR_BLOB='a60792770cb35cc1b77f6d5dd103c78ce025cbb1'
MODEL='simthyr-equilibrium-research/1'

def cubic(capacity):
    # PredictEquilibrium: k22 etc., retaining original units and constants.
    k11=GAINS[0]; k22=3.375e-12*capacity*GAINS[2]/F4
    ss=100.; ds=50.; alpha=2.6e5; beta=140.; dh=47e-9; dr=1e-10; dt=2.75
    k61=k11/(2*(1+ss)*alpha); k8=alpha*GH*TRH/(dh+TRH); k9=ds*beta
    g3=K3/(K3+dr); d3=1e-9*dr/(K3+dr)
    return [(d3+k22+LS*g3*k22)/k61,
            d3*dt/k61+2*d3*k9+2*k9*k22+2*LS*g3*k9*k22-2*d3*k8-2*k8*k22,
            2*(d3*dt*k9-d3*dt*k8-2*(1+ss)*d3*k8*k9*k61-2*(1+ss)*k8*k9*k22*k61),
            -4*(1+ss)*d3*dt*k8*k9*k61]

def secretion(trh,local,z):
    free=z/FZ
    return GH*trh/((47e-9+trh)*(1+LS*free/(1e-10+free))*(1+100*local/(50+local)))

def stationary_states(tsh,capacity):
    q4=GAINS[2]*3.375e-12*capacity*tsh/(2.75+tsh); f4=q4/F4
    return [tsh,tsh*GAINS[1]/GAINS[0],q4,GAINS[3]*4.3e-15*f4/(1e-9+f4),GAINS[4]*2.8e-8*f4/(.5e-6+f4)]

def equilibrium(capacity):
    # Original cubic uses the equilibrium of the local TSH branch. Check it
    # independently against the actual stationary secretion balance.
    coeff=cubic(capacity)
    roots=np.roots(coeff)
    positive=[float(r.real) for r in roots if abs(r.imag)<1e-8 and r.real>0]
    def residual(tsh):
        y=stationary_states(tsh,capacity)
        return GAINS[0]*secretion(TRH,y[1],y[3])-tsh
    hi=GAINS[0]*GH+1
    root=brentq(residual,0,hi,xtol=1e-12)
    # Do not silently treat an inconsistent original polynomial as exact.
    match=min(positive,key=lambda v:abs(v-root)) if positive else None
    return stationary_states(root,capacity), {'coefficients':coeff,'roots':[{'real':float(r.real),'imag':float(r.imag)} for r in roots], 'positive_cubic_root':match,'balance_root':root,'difference':None if match is None else match-root,'balance_residual':residual(root)}

class Request(BaseModel):
    model_config=ConfigDict(extra='forbid',strict=True,allow_inf_nan=False)
    synthetic:StrictBool
    capacity:Literal[0.5,1.0]=1.0
    circadian:StrictBool=False
    days:Literal[1,7,30,90]=7
    workspace_id:str|None=None
    revision:int|None=Field(default=None,ge=0)


def run(body):
    if not body.synthetic: raise ValueError('Nur künstliche Forschungsdaten')
    if (body.workspace_id is None)!=(body.revision is None): raise ValueError('Szenario und Revision gemeinsam angeben')
    x,diag=equilibrium(1.0); y=x.copy(); delays=[Delay(n,v) for n,v in zip(DELAYS,y)]
    points=[]; steps=body.days*864; gt=3.375e-12*body.capacity
    # Output every 36 steps (one hour), while model integration stays at 100 s.
    for i in range(steps+1):
        t=i*DT
        trh=TRH*(1+.6*math.cos(2*math.pi*t/86400-2*math.pi*5/24)) if body.circadian else TRH
        if i%36==0:
            points.append(dict(hour=t/3600,tsh=y[0],ft4=y[2]/F4*1e12,ft3=y[4]/F3*1e12,local_tsh=y[1],central_t3=y[3]*1e12,trh=trh*1e12))
        if i==steps:break
        next_trh=TRH*(1+.6*math.cos(2*math.pi*(t+DT)/86400-2*math.pi*5/24)) if body.circadian else TRH
        sec=secretion(next_trh,y[1],y[3])
        for j in (1,0):
            x[j]=pt1(x[j],RATES[j],GAINS[j]*sec);y[j]=delays[j].step(x[j])
        x[2]=pt1(x[2],RATES[2],GAINS[2]*gt*y[0]/(2.75+y[0]));y[2]=delays[2].step(x[2])
        f4=y[2]/F4
        for j,gd,km in ((3,4.3e-15,1e-9),(4,2.8e-8,.5e-6)):
            x[j]=pt1(x[j],RATES[j],GAINS[j]*gd*f4/(km+f4));y[j]=delays[j].step(x[j])
        if not all(math.isfinite(v) and v>=0 for v in x+y):raise ValueError('Instabiler Modellzustand')
    return {'model':MODEL,'synthetic':True,'clinical_ready':False,'forecast':None,'source':SOURCE,'source_blobs':[SOURCE_BLOB,PREDICTOR_BLOB], 'equilibrium':diag,'assumptions':body.model_dump(),'units':{'hour':'h','tsh':'mIU/L','ft4':'pmol/L','ft3':'pmol/L','local_tsh':'mIU/L','central_t3':'pmol/L','trh':'pmol/L'},'points':points,'limitations':['Vollständig konsistente stationäre Initialisierung statt originaler partieller preview-Initialisierung','TRH-Tagesrhythmus optional; initiale Phase bereits bei t=0 angezeigt','GT-Änderung ist künstlicher Sprung, keine individuelle Restfunktionsschätzung','Keine orale LT4/LT3-Aufnahme; Szenariobezug nur Kontext','Keine klinische Prognose; Pascal-Referenzlauf fehlt']}

def router(path):
    r=APIRouter(prefix='/api/v1/research')
    @r.post('/simthyr-equilibrium')
    def calculate(body:Request):
        try: result=run(body)
        except ValueError as e:raise HTTPException(422,str(e)) from e
        with connection(path) as db:
            if body.workspace_id is not None:
                workspace(db,body.workspace_id);revision(db,body.workspace_id,body.revision)
            sources=[dict(x) for x in db.execute('SELECT id,revision,source_id,source_revision FROM knowledge_fact ORDER BY id,revision')]
        return result|{'evidence_context_not_parameters':sources}
    @r.post('/simthyr-runs',status_code=201)
    def save(body:Request):
        result=calculate(body);rid=str(uuid4())
        with connection(path) as db:db.execute('INSERT INTO research_run VALUES (?,?,?,?)',(rid,MODEL,json.dumps({'result':result},allow_nan=False),now()))
        return {'id':rid,'clinical_ready':False}
    @r.get('/simthyr-runs/{sid}/{rev}')
    def listing(sid:str,rev:int):
        with connection(path) as db:
            workspace(db,sid);revision(db,sid,rev)
            return [dict(x) for x in db.execute("SELECT id,created_at FROM research_run WHERE model=? AND json_extract(payload,'$.result.assumptions.workspace_id')=? AND json_extract(payload,'$.result.assumptions.revision')=? ORDER BY created_at,id",(MODEL,sid,rev))]
    return r
