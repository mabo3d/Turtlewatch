"""Synthetic calibration benchmark, never a thyroid predictor. No medical coefficients."""
import math,json
from uuid import uuid4
from typing import Annotated
from pydantic import Field,StrictBool
from fastapi import APIRouter,HTTPException
from turtlewatch.timeline import Strict,Learning,simulate
from turtlewatch.db import connection
from turtlewatch.simulator import workspace,revision
from turtlewatch.health import now
DDL=['''CREATE TABLE research_run(id TEXT PRIMARY KEY, model TEXT NOT NULL, payload TEXT NOT NULL CHECK(json_valid(payload)), created_at TEXT NOT NULL)''']+[f"CREATE TRIGGER research_run_{op.lower()} BEFORE {op} ON research_run BEGIN SELECT RAISE(ABORT,'immutable research run'); END" for op in ('UPDATE','DELETE')]
MODEL='synthetic-affine-benchmark/1'
class Point(Strict):
    hour: float=Field(ge=0,le=8760)
    x: float=Field(ge=-10000,le=10000)
    y: float=Field(ge=-10000,le=10000)
class Fit(Strict):
    synthetic: StrictBool
    train: Annotated[list[Point],Field(min_length=4,max_length=500)]
    holdout: Annotated[list[Point],Field(min_length=2,max_length=500)]

def fit(req):
    if not req.synthetic: raise ValueError('Nur synthetische Daten')
    a,b=req.train,req.holdout
    times=[p.hour for p in a+b]
    if any(v<=u for u,v in zip(times,times[1:])): raise ValueError('Strikt chronologische, getrennte Daten erforderlich')
    n=len(a); mx=math.fsum(p.x for p in a)/n; my=math.fsum(p.y for p in a)/n
    sxx=math.fsum((p.x-mx)**2 for p in a)
    if sxx<=1e-12*max(1,math.fsum(p.x*p.x for p in a)): raise ValueError('Parameter nicht ausreichend identifizierbar')
    slope=math.fsum((p.x-mx)*(p.y-my) for p in a)/sxx; intercept=my-slope*mx
    sigma=math.sqrt(math.fsum((p.y-intercept-slope*p.x)**2 for p in a)/(n-2))
    rows=[{'hour':p.hour,'observed':p.y,'estimate':intercept+slope*p.x,'prediction_standard_error':sigma*math.sqrt(1+1/n+(p.x-mx)**2/sxx),'extrapolation':not min(q.x for q in a)<=p.x<=max(q.x for q in a)} for p in b]
    return {'model':MODEL,'clinical_ready':False,'forecast':None,'unit':'dimensionless','parameters':{'intercept':intercept,'slope':slope},'identifiability':{'rank':2,'centered_sxx':sxx},'residual_sd':sigma,'holdout_rmse':math.sqrt(math.fsum((p['observed']-p['estimate'])**2 for p in rows)/len(rows)),'holdout':rows,'label':'Synthetischer Kalibrierungsbenchmark; Standardfehler unter linearen IID-Annahmen, kein klinisches Prognoseintervall'}

def router(path):
    r=APIRouter(prefix='/api/v1/research')
    @r.get('/status')
    def status(): return {'clinical_ready':False,'forecast':None,'model':None,'candidate':'p-THYROSIM 2026','blockers':['Lizenz und vollständige Parameter nicht verifiziert','Keine unabhängige klinische Validierung','Keine individuelle physiologische Kalibrierung'],'analytes':['TSH','fT4','fT3']}
    @r.post('/benchmark')
    def benchmark(body:Fit):
        try: return fit(body)
        except ValueError as e: raise HTTPException(422,str(e)) from e
    @r.post('/learning-runs',status_code=201)
    def save(body:Learning):
        try: result=simulate(body)
        except ValueError as e: raise HTTPException(422,str(e)) from e
        with connection(path) as db:
            sources=[dict(x) for x in db.execute('SELECT id,revision,source_id,source_revision FROM knowledge_fact ORDER BY id,revision')]
            payload={'result':result,'evidence_context_not_parameters':sources}; rid=str(uuid4());db.execute('INSERT INTO research_run VALUES (?,?,?,?)',(rid,result['model'],json.dumps(payload,allow_nan=False),now()))
        return {'id':rid,'model':result['model'],'clinical_ready':False}
    @r.get('/learning-runs/{rid}')
    def read(rid:str):
        with connection(path) as db: row=db.execute('SELECT * FROM research_run WHERE id=?',(rid,)).fetchone()
        if not row: raise HTTPException(404,'Lernlauf fehlt')
        return dict(row)|{'payload':json.loads(row['payload'])}
    @r.get('/workspaces/{sid}/{rev}/context')
    def context(sid:str,rev:int):
        with connection(path) as db:
            w=workspace(db,sid); v=revision(db,sid,rev)
            # Current history is not part of frozen snapshot: explicitly separate it.
            entries=[dict(x) for x in db.execute('SELECT * FROM med_entry WHERE scope_id=? ORDER BY effective_at',(w['baseline_id'],))]
        return {'snapshot':w['snapshot'],'revision':v,'current_medication_history_not_snapshot':entries,'clinical_ready':False,'forecast':None}
    return r
