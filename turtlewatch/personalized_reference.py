"""AP108: fixed notebook reference cases, independent mathematical reconstruction.
Coordinate interpretation is an explicit hypothesis, not a clinically validated tissue volume.
No original notebook program text distributed. No arbitrary patient or dose input.
"""
import math
import json
from uuid import uuid4
from typing import Literal
import numpy as np
from scipy.integrate import solve_ivp
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, StrictBool, Field
from turtlewatch.systemic import INITIAL, PARAMETERS, NAMES, RATES
from turtlewatch.db import connection
from turtlewatch.simulator import workspace, revision
from turtlewatch.health import now

SOURCE='https://github.com/rchen724/pthyrosim'
TREE='67e80407ca83e5e370ac1d71ff6b491de2c05a6a'
MODEL='pthyrosim-notebook-coordinate-research/1'
BLOBS=['738618c73a3bb550ee99eeec00acfae11a9b4d87','0ed717d94781ecd9ac1c3e950b386dd722d31221']
# Fixed profiles and rounded stored model outputs: long notebook cells 10 and 15 (zero-based).
CASES={'male':(80*.0254,308*.453592,True),'female':(65*.0254,140*.453592,False)}
# Rounded values printed by source notebook, not independently measured observations.
RTF_GRID=(0.,.001,.003,.005,.007,.01,.02,.05,.1,.2,.3,.4,.5,.8,1.)
REFERENCE={
 'male':dict(zip(RTF_GRID, [
 [0.,0.,0.,1089.35],[2.69,1.15,.52,578.80],[3.54,1.36,.61,235.04],
 [3.92,1.44,.64,152.13],[4.18,1.50,.66,114.14],[4.47,1.56,.68,84.05],
 [5.08,1.68,.73,46.25],[6.01,1.85,.79,20.98],[6.87,2.,.84,11.59],
 [8.02,2.19,.91,6.51],[9.,2.35,.96,4.74],[9.95,2.50,1.,3.84],
 [10.90,2.64,1.05,3.29],[13.70,3.06,1.16,2.45],[15.53,3.33,1.24,2.15]])),
 'female':dict(zip(RTF_GRID, [
 [0.,0.,0.,873.58],[2.54,1.17,.55,460.37],[3.30,1.36,.63,186.97],
 [3.64,1.45,.67,121.06],[3.87,1.50,.69,90.82],[4.13,1.55,.71,66.88],
 [4.65,1.66,.76,36.81],[5.43,1.82,.83,16.70],[6.14,1.95,.88,9.23],
 [7.07,2.12,.95,5.19],[7.85,2.26,1.,3.78],[8.59,2.38,1.05,3.06],
 [9.30,2.50,1.09,2.62],[11.38,2.84,1.22,1.95],[12.68,3.04,1.29,1.72]]))}



def plasma_estimate(h,w,male):
    """Published sex-specific empirical regression (height m, weight kg, output L)."""
    if male:
        ideal=176.3-220.6*h+93.5*h*h; hematocrit=.45
    else:
        ideal=145.8-182.7*h+79.55*h*h; hematocrit=.40
    deviation=100*(w/ideal-1)
    per_kg=71.96*math.exp(-.007516*deviation) if male else 43.65+20.79*math.exp(-.01545*deviation)+2.043*math.exp(-.08392*deviation)
    return w*per_kg/1000*(1-hematocrit)


def configuration(case):
    h,w,male=CASES[case]
    bmi=21.82854404275587 if male else 22.99050845201536
    hm,hf=1.7608716659237555,1.6696106891941103
    ref=(plasma_estimate(hm,bmi*hm**2,True)+plasma_estimate(hf,bmi*hf**2,False))/2
    raw=plasma_estimate(h,w,male); ratio=raw/ref
    p=dict(PARAMETERS);p.update(S4=.0027785399344,VmaxD1fast=.012101809339,k05=.184972339613*(1.0499391485135692 if male else 1),Bzero=450.,Azero=219.7085301388,VmaxTSH=.226,k3=.058786935033,Kcirc=3.001011022378,Ksecretion=3.094711690204,ncirc=5.674773816316,nsecretion=6.290803221796,Kbrain=8.498343729591,nbrain=14.36664496926,Vp=3.2*ratio,VTSH=5.2+3.2*(ratio-1))
    return p,ratio,{'height_m':h,'weight_kg':w,'sex_model':'male' if male else 'female','raw_plasma_l':raw,'reference_plasma_l':ref,'ratio':ratio,'scaled_plasma_l':p['Vp'],'tsh_volume_l':p['VTSH']}


def initial_state(ratio):
    y=np.array(INITIAL+(0.,)*9)
    # Notebook q1,q4 are already scaled plasma amounts; tissue coordinates are reference-scale.
    y[[1,2,4,5]]*=ratio
    # q7 is represented on the normalized reference scale in this implementation.
    y[6]/=ratio
    return y


def rhs(hour,y,p,r,rtf):
    # Algebraically transformed source default (plasma exponent 1, tissue ratios 1).
    # All systemic hormone amounts use the same r mapping; all transfer fluxes cancel.
    q=y[:6]/r; z=np.zeros(28)
    a,b,c,d=p['free4'];f4=q[0]*(a+q[0]*(b+q[0]*(c+d*q[0])))
    a,b,c,d=p['free3'];f3=q[3]*(a+q[0]*(b+q[0]*(c+d*q[0])))
    if min(f4,f3)<0:raise ValueError('Bindungsfunktion außerhalb des Forschungsbereichs')
    def move(i,j,v):z[i]-=v;z[j]+=v
    for i,j,rate in [(0,1,p['k21free']*f4),(1,0,p['k12']*q[1]),(0,2,p['k31free']*f4),(2,0,p['k13']*q[2]),(3,4,p['k54free']*f3),(4,3,p['k45']*q[4]),(3,5,p['k64free']*f3),(5,3,p['k46']*q[5])]:move(i,j,r*rate)
    for i,j,name in [(1,4,'D1fast'),(2,5,'D1slow'),(2,5,'D2slow')]:
        rate=r*p['Vmax'+name]*q[i]/(p['Km'+name]+q[i]);move(i,j,rate);z[21]+=rate
    z[19]=r*p['S4']*y[18]*rtf;z[20]=r*p['S3']*y[18]*rtf;z[0]+=z[19];z[3]+=z[20]
    z[22]=p['k02']*y[1];z[23]=p['k05']*y[4];z[1]-=z[22];z[4]-=z[23]
    for drug,i,j,k,l,aidx in [('t4',9,10,0,24,26),('t3',11,12,3,25,27)]:
        dissolve,absorb,loss=RATES[drug];move(i,j,dissolve*y[i]);move(j,k,absorb*y[j]);z[aidx]=absorb*y[j];z[l]=loss*y[j];z[j]-=z[l]
    brain,lag=y[7:9]
    def hill(x,k,n):return x**n/(k**n+x**n)
    z[6]=(p['Bzero']+p['Azero']*hill(lag,p['Kcirc'],p['ncirc'])*math.sin(math.pi*hour/12-p['phi']))*(1-hill(lag,p['Ksecretion'],p['nsecretion']))-(p['kdegTSH']+p['VmaxTSH']/(p['K50TSH']+y[6]))*y[6]
    z[7]=p['k3']*(1+5*(1-hill(brain,p['Kbrain'],p['nbrain'])))*q[0]/p['T4P_EU']+p['k3']*q[3]/p['T3P_EU']-p['KdegT3B']*brain
    z[8]=(p['KLAG_HYPO']+2*hill(brain,p['KLAG'],11))*(brain-lag)
    for i in range(13,19):z[i]=p['kdelay']*(y[6 if i==13 else i-1]-y[i])
    return z


def model_outputs(y,p,r):
    # Notebook plotting functions explicitly differ from the binding equations.
    # Use their positive cubic T3 term only for output comparison, not for physical flux.
    x=y[0];t3=y[3]
    f4=.495*x*(.000289+x*(.000214+x*(.000128-8.83e-6*x)))
    f3=.525*t3*(.00395+x*(.00185+x*(.00061+.000505*x)))
    return list(map(float,[1000*777*f4/p['Vp'],1000*651*f3/p['Vp'],651*t3/p['Vp'],5.6*r*y[6]/p['VTSH']]))


def balance(y,start):
    t4=sum(y[i]-start[i] for i in (0,1,2,9,10))-y[19]+y[21]+y[22]+y[24]
    t3=sum(y[i]-start[i] for i in (3,4,5,11,12))-y[20]-y[21]+y[23]+y[25]
    return [float(t4),float(t3)]


def run(case,rtf,method='LSODA', *, rtol=2e-9, atol=2e-11, max_step=.5, warmup_h=720, simulation_h=720):
    if method not in ('LSODA','Radau','DOP853','BDF') or not (0<rtol<=1e-4 and 0<atol<=1e-5 and 0<max_step<=24): raise ValueError('Ungültige Solverparameter')
    if not (24<=warmup_h<=8760 and 24<=simulation_h<=8760 and warmup_h%24==0 and simulation_h%24==0): raise ValueError('Nur vollständige Tagesperioden')
    p,r,profile=configuration(case); initial=initial_state(r)
    # 30-day warmup with the same RTF, then 30 days, matching notebook calls.
    times=np.arange(0.,warmup_h+simulation_h+1,24.)
    sol=solve_ivp(lambda t,y:rhs(t,y,p,r,rtf),(0,warmup_h+simulation_h),initial,t_eval=times,method=method,rtol=rtol,atol=atol,max_step=max_step)
    if not sol.success or len(sol.t)!=len(times) or not np.isfinite(sol.y).all() or sol.y.min() < -1e-8:raise ValueError('Referenzintegration fehlgeschlagen')
    err=max(abs(v) for y in sol.y.T for v in balance(y,initial))
    if err>1e-7:raise ValueError('Molare Koordinatenbilanz fehlgeschlagen')
    expected=REFERENCE[case][rtf];end=model_outputs(sol.y[:,-1],p,r)
    return {'model':MODEL,'synthetic':True,'clinical_ready':False,'forecast':None,'source':SOURCE,'source_blobs':BLOBS,'source_tree':TREE,'profile':profile,'rtf':rtf,'parameters':p,'units':['ng/L','ng/L','µg/L','mIU/L'],'analytes':['fT4','fT3','TT3','TSH'],'stored_notebook_endpoint':expected,'computed_endpoint':end,'endpoint_difference':[a-b for a,b in zip(end,expected)],'last_day_scaled_state_difference':float(np.max(np.abs(sol.y[:19,-1]-sol.y[:19,-2])/np.maximum(np.abs(sol.y[:19,-2]),1e-6))),'matches_rounding':all(abs(a-b)<=.005 for a,b in zip(end,expected)),'max_balance_error_umol':float(err),'points':[{'hour':float(t-warmup_h),'values':model_outputs(y,p,r)} for t,y in zip(sol.t,sol.y.T) if t>=warmup_h],'solver':method,'solver_configuration':{'rtol':rtol,'atol':atol,'max_step_h':max_step,'warmup_h':warmup_h,'simulation_h':simulation_h,'output_step_h':24},'initial_states':dict(zip(NAMES,map(float,initial[:19]))),'limitations':['Feste künstliche Notebookprofile, keine Patientendaten','Gewebe-Zustände mit konstantem r gewichtet: mathematische Koordinateninterpretation, nicht extern bestätigte Gewebevolumina','Gespeicherte gerundete Notebook-Endwerte, keine klinische Validierung oder Originalsoftwareausführung','30-Tage-Endwerte sind keine nachgewiesenen periodischen Gleichgewichte','Keine klinische Prognose; keine frei wählbare Dosis']}

class Request(BaseModel):
    model_config=ConfigDict(extra='forbid',strict=True)
    synthetic:StrictBool
    case:Literal['male','female']
    rtf:Literal[0.,.001,.003,.005,.007,.01,.02,.05,.1,.2,.3,.4,.5,.8,1.]

class SaveRequest(Request):
    workspace_id:str
    revision:int=Field(ge=0)

def router(path):
    r=APIRouter(prefix='/api/v1/research')
    @r.post('/notebook-reference')
    def calculate(b:Request):
        if not b.synthetic:raise HTTPException(422,'Nur künstliche Referenzfälle')
        try:return run(b.case,b.rtf)
        except (ValueError,OverflowError) as e:raise HTTPException(422,str(e)) from e
    @r.post('/notebook-reference-runs',status_code=201)
    def save(b:SaveRequest):
        if not b.synthetic:raise HTTPException(422,'Nur künstliche Referenzfälle')
        with connection(path) as db: workspace(db,b.workspace_id);revision(db,b.workspace_id,b.revision)
        result=calculate(b);result['assumptions']=b.model_dump();rid=str(uuid4())
        with connection(path) as db: db.execute('INSERT INTO research_run VALUES (?,?,?,?)',(rid,MODEL,json.dumps({'result':result},allow_nan=False),now()))
        return {'id':rid,'result':result}
    @r.get('/notebook-reference-runs/{sid}/{rev}')
    def listing(sid:str,rev:int):
        with connection(path) as db:
            workspace(db,sid);revision(db,sid,rev)
            return [dict(x) for x in db.execute("SELECT id,created_at FROM research_run WHERE model=? AND json_extract(payload,'$.result.assumptions.workspace_id')=? AND json_extract(payload,'$.result.assumptions.revision')=? ORDER BY created_at,id",(MODEL,sid,rev))]
    return r
