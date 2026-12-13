"""Independent flux-balance reconstruction of the unscaled THYROSIM equations.
Scientific research fixtures only; see docs/Systemische_PK_AP106.md.
No Julia program text redistributed. The 2022/2026 personalized model is NOT implemented.
"""
import math
import json
from uuid import uuid4
from typing import Literal
from types import MappingProxyType
import numpy as np
from scipy.integrate import solve_ivp
from pydantic import BaseModel, ConfigDict, StrictBool, Field
from fastapi import APIRouter, HTTPException
from turtlewatch.absorption import RATES as ORAL_RATES, SOURCE, BLOB, Request as OralRequest, Event, run as oral_run
from turtlewatch.db import connection
from turtlewatch.health import now
from turtlewatch.simulator import workspace, revision

MODEL='thyrosim-unscaled-flux-research/1'
# Reference values of initialize_original_thyrosim, fixed volumes; no personalization.
INITIAL=(.322114215761171,.201296960359917,.638967411907560,.00663104034826483,.0112595761822961,.0652960640300348,1.78829584764370,7.05727560072869,7.05714474742141,0.,0.,0.,0.,3.34289716182018,3.69277248068433,3.87942133769244,3.90061903207543,3.77875734283571,3.55364471589659)
NAMES=('t4_plasma','t4_fast','t4_slow','t3_plasma','t3_fast','t3_slow','tsh_model','brain_model','brain_lag','t4_pill','t4_gut','t3_pill','t3_gut','tsh_lag1','tsh_lag2','tsh_lag3','tsh_lag4','tsh_lag5','tsh_lag6')
LEDGER=('secreted_t4','secreted_t3','converted_t4_to_t3','eliminated_t4','eliminated_t3','gut_loss_t4','gut_loss_t3','absorbed_t4','absorbed_t3')
MOLAR_MASS=MappingProxyType({'t4':777.,'t3':651.}) # source conversion; free hormone equivalent, not salt mass
RATES=MappingProxyType(dict(ORAL_RATES))
# Numerical values and names from the original unscaled initializer. Allometry is disabled.
# Indices and dimensions of physical quantities: docs/Systemische_PK_AP106.md.
PARAMETERS=MappingProxyType({
    'S4':.00174155,'S3':.00033572,'k12':.868,'k13':.108,'k31free':584.,'k21free':1503.,
    'free4':(.000289,.000214,.000128,-8.83e-6),'free3':(.00395,.00185,.00061,-.000505),
    'k02':.0189,'VmaxD1fast':.00998996,'KmD1fast':2.85,'VmaxD1slow':6.63e-4,'KmD1slow':95.,
    'VmaxD2slow':.00074619,'KmD2slow':.075,'k45':5.37,'k46':.0689,'k64free':127.,'k54free':2043.,'k05':.207,
    'Bzero':1166.,'Azero':581.,'Amax':2.37,'phi':-3.71,'kdegTSH':.53,'VmaxTSH':.037,'K50TSH':23.,
    'k3':.118,'T4P_EU':.29,'T3P_EU':.006,'KdegT3B':.037,'KLAG_HYPO':.0034,'KLAG':5.,'kdelay':.625,
    'Vp':3.2,'VTSH':5.2,'TSH_output_factor':5.6,
    # Constants in the published/source auxiliary functions, not additional fitted factors.
    'circadian_period_h':24.,'circadian_slope':10.,'circadian_offset':55.,'brain_gain_multiplier':5.,
    'brain_sigmoid_slope':2.,'brain_sigmoid_offset':7.,'lag_gain':2.,'lag_exponent':11,
})
# Immutable coefficients: build once, rather than at every ODE evaluation.
_DEIODINATION=tuple((i,j,PARAMETERS['Vmax'+suffix],PARAMETERS['Km'+suffix])
                    for i,j,suffix in ((1,4,'D1fast'),(2,5,'D1slow'),(2,5,'D2slow')))
_ORAL_TRANSFERS=tuple((pill,gut,plasma,loss,absorbed,*RATES[drug])
                      for drug,pill,gut,plasma,loss,absorbed in
                      (('t4',9,10,0,24,26),('t3',11,12,3,25,27)))
_LAG_POWER=PARAMETERS['KLAG']**PARAMETERS['lag_exponent']
PLASMA_L=PARAMETERS['Vp']
TSH_VOLUME_L=PARAMETERS['VTSH']
RTOL=2e-10;ATOL=2e-12;MAX_STEP=.05
SOURCES=(
    'https://doi.org/10.1089/thy.2007.0388',
    'https://doi.org/10.1089/thy.2009.0349',
    'https://pubmed.ncbi.nlm.nih.gov/26895744/',
    'https://doi.org/10.3389/fendo.2022.888429',
    'https://doi.org/10.3389/fendo.2025.1735282',
)
class Request(BaseModel):
    model_config=ConfigDict(extra='forbid',strict=True,allow_inf_nan=False)
    synthetic:StrictBool
    scenario:Literal['baseline','unit_t4','unit_t3','unit_both','unit_sequence']='baseline'
    duration:Literal[24,72,168,336]=72
    workspace_id:str|None=None
    revision:int|None=Field(default=None,ge=0)


def free_amounts(y):
    # Polynomial free-fraction functions; use Horner evaluation.
    v=y[0]
    def fraction(coeff):
        a,b,c,d=coeff
        return a+v*(b+v*(c+v*d))
    return v*fraction(PARAMETERS['free4']),y[3]*fraction(PARAMETERS['free3'])


def rhs(hour,y, secretion=(1.,1.)):
    """Net fluxes in µmol/h for physical hormone pools; virtual control states excluded from ledger."""
    # Scalar flux arithmetic avoids repeated NumPy scalar indexing in the
    # solver hot path; preserve the original operation order and float64 output.
    # The SciPy solvers supply 1-D float64 arrays. Retain the original NumPy
    # scalar path for other numeric input types rather than silently casting.
    if isinstance(y,np.ndarray) and y.dtype==np.float64 and y.ndim==1:
        y=y.tolist();z=[0.0]*28
    else:
        z=np.zeros(28)
    p=PARAMETERS
    f4,f3=free_amounts(y)
    if f4<0 or f3<0: raise ValueError('Bindungspolynom außerhalb des zulässigen Bereichs')
    def move(i,j,rate):
        z[i]-=rate;z[j]+=rate
    # Each transfer is recorded once at origin and destination.
    move(0,1,p['k21free']*f4);move(1,0,p['k12']*y[1])
    move(0,2,p['k31free']*f4);move(2,0,p['k13']*y[2])
    move(3,4,p['k54free']*f3);move(4,3,p['k45']*y[4])
    move(3,5,p['k64free']*f3);move(5,3,p['k46']*y[5])
    # Three deiodination paths conserve number of hormone molecules (not iodine or mass in grams).
    for i,j,vmax,km in _DEIODINATION:
        rate=vmax*y[i]/(km+y[i])
        move(i,j,rate);z[21]+=rate
    z[19]=p['S4']*y[18]*secretion[0];z[20]=p['S3']*y[18]*secretion[1]
    z[0]+=z[19];z[3]+=z[20]
    z[22]=p['k02']*y[1];z[23]=p['k05']*y[4]
    z[1]-=z[22];z[4]-=z[23]
    for pill,gut,plasma,loss,absorbed,d,a,e in _ORAL_TRANSFERS:
        absorbed_flux=a*y[gut]
        move(pill,gut,d*y[pill]);move(gut,plasma,absorbed_flux);z[absorbed]=absorbed_flux;z[loss]=e*y[gut];z[gut]-=z[loss]
    # Original unscaled control block, not the 2022 refitted Hill functions.
    lag=y[8]; brain=y[7]
    amplitude=1+(p['Amax']*math.exp(lag)/p['Azero']-1)/(1+math.exp(p['circadian_slope']*lag-p['circadian_offset']))
    phase=2*math.pi*hour/p['circadian_period_h']-p['phi']
    z[6]=(p['Bzero']+p['Azero']*amplitude*math.sin(phase))*math.exp(-lag)-(p['kdegTSH']+p['VmaxTSH']/(p['K50TSH']+y[6]))*y[6]
    brain_input=p['k3']*(1+p['brain_gain_multiplier']/(1+math.exp(p['brain_sigmoid_slope']*brain-p['brain_sigmoid_offset'])))
    z[7]=brain_input*y[0]/p['T4P_EU']+p['k3']*y[3]/p['T3P_EU']-p['KdegT3B']*brain
    brain_power=brain**p['lag_exponent'];z[8]=(p['KLAG_HYPO']+p['lag_gain']*brain_power/(_LAG_POWER+brain_power))*(brain-lag)
    previous=y[6]
    for i in range(13,19):
        z[i]=p['kdelay']*(previous-y[i]);previous=y[i]
    return np.asarray(z,dtype=np.float64)


def balances(y,inputs):
    t4=sum(y[i] for i in (0,1,2,9,10));t3=sum(y[i] for i in (3,4,5,11,12))
    return {'t4':t4-sum(INITIAL[:3])-inputs['t4']-y[19]+y[21]+y[22]+y[24],
            't3':t3-sum(INITIAL[3:6])-inputs['t3']-y[20]-y[21]+y[23]+y[25]}


def combined_mass_balance(y,inputs):
    # Derived active-hormone equivalent mass, not an elemental iodine balance.
    m4,m3=MOLAR_MASS['t4'],MOLAR_MASS['t3']
    current=m4*sum(y[i] for i in (0,1,2,9,10))+m3*sum(y[i] for i in (3,4,5,11,12))
    expected=m4*(sum(INITIAL[:3])+inputs['t4']+y[19]-y[22]-y[24])+m3*(sum(INITIAL[3:6])+inputs['t3']+y[20]-y[23]-y[25])-(m4-m3)*y[21]
    return current-expected


def fixture_events(scenario):
    # Fixed software verification pulses (no clinical regimen, arbitrary test times).
    if scenario=='unit_sequence':
        return [Event(hour=h,amount=1.,ingredient=d) for h,d in [(0.,'t4'),(1.125,'t3'),(6.125,'t4'),(6.125,'t3'),(24.,'t3')]]
    drugs={'baseline':(), 'unit_t4':('t4',), 'unit_t3':('t3',), 'unit_both':('t4','t3')}[scenario]
    return [Event(hour=0.,amount=1.,ingredient=d) for d in drugs]


def integrate(events,duration,times,method):
    # Right-continuous events: transfer once into the pill state, never into plasma directly.
    y=np.array(INITIAL+(0.,)*9);inputs={d:0. for d in RATES};samples=[]
    by_time={}
    for event in events:by_time.setdefault(event.hour,[]).append(event)
    boundaries=sorted({0.,float(duration),*by_time})
    def apply(hour):
        for event in by_time.get(hour,[]):
            drug=event.ingredient;amount=event.amount/MOLAR_MASS[drug]
            y[9 if drug=='t4' else 11]+=amount;inputs[drug]+=amount
    for start,end in zip(boundaries,boundaries[1:]):
        apply(start)
        wanted=[t for t in times if start<=t<end]
        sol=solve_ivp(rhs,(start,end),y,t_eval=wanted+[end],method=method,rtol=RTOL,atol=ATOL,max_step=MAX_STEP)
        if not sol.success or len(sol.t)!=len(wanted)+1 or not np.isfinite(sol.y).all() or np.min(sol.y)<-1e-10:
            raise ValueError('Numerische Modellprüfung fehlgeschlagen')
        samples.extend((float(t),v.copy(),inputs.copy()) for t,v in zip(sol.t[:-1],sol.y.T[:-1]))
        y=sol.y[:,-1].copy()
    apply(float(duration));samples.append((float(duration),y,inputs.copy()))
    return samples,inputs


def run(body,method='DOP853'):
    return run_events(body,fixture_events(body.scenario),method)

def run_events(body,events,method='DOP853'):
    # Internal research adapter only. Public fixture API still exposes fixed cases.
    if not body.synthetic or (body.workspace_id is None)!=(body.revision is None):
        raise ValueError('Nur künstliche Daten; Szenario und Revision gemeinsam angeben')
    oral=oral_run(OralRequest(synthetic=True,duration=float(body.duration),events=events))
    times=[p['hour'] for p in oral['points']]
    samples,inputs=integrate(events,body.duration,times,method)
    points=[];max_error=0.;max_oral=0.;max_mass=0.
    if len(samples)!=len(times):raise ValueError('Ausgaberaster inkonsistent')
    for (t,state,cumulative),check in zip(samples,oral['points']):
        if t!=check['hour']:raise ValueError('Zeitzuordnung inkonsistent')
        err=balances(state,cumulative);max_error=max(max_error,*map(abs,err.values()))
        mass=combined_mass_balance(state,cumulative);max_mass=max(max_mass,abs(mass))
        f4,f3=free_amounts(state);oral_integrated={}
        for drug,indices in [('t4',(9,10,26,24)),('t3',(11,12,27,25))]:
            vals={key:float(state[i]*MOLAR_MASS[drug]) for i,key in zip(indices,('pill','gut','absorbed','loss'))}
            for key,v in vals.items():max_oral=max(max_oral,abs(v-check[drug][key]))
            oral_integrated[drug]=vals|{'input':float(cumulative[drug]*MOLAR_MASS[drug]),'balance_error':float(sum(vals.values())-cumulative[drug]*MOLAR_MASS[drug])}
        points.append({'hour':t,'states':dict(zip(NAMES,map(float,state[:19]))),'ledger_umol':dict(zip(LEDGER,map(float,state[19:]))),'cumulative_input_umol':cumulative,
                       'balance_error_umol':{k:float(v) for k,v in err.items()},'combined_active_hormone_mass_error_ug':float(mass),
                       'conversion_mass_difference_ug':float((MOLAR_MASS['t4']-MOLAR_MASS['t3'])*state[21]),
                       'tsh_model_output_mIU_L':float(state[6]*PARAMETERS['TSH_output_factor']/TSH_VOLUME_L),
                       'total_t4_model_ug_L':float(state[0]*MOLAR_MASS['t4']/PLASMA_L),'total_t3_model_ug_L':float(state[3]*MOLAR_MASS['t3']/PLASMA_L),
                       'free_t4_model_pmol_L':float(f4/PLASMA_L*1e6),'free_t3_model_pmol_L':float(f3/PLASMA_L*1e6),'oral':oral_integrated})
    if max_error>1e-8 or max_oral>1e-7 or max_mass>1e-5:raise ValueError('Bilanz- oder Aufnahmevergleich fehlgeschlagen')
    return {'model':MODEL,'synthetic':True,'clinical_ready':False,'forecast':None,'assumptions':body.model_dump(),'source':SOURCE,'source_blob':BLOB,'sources':list(SOURCES),
            'source_tree':'f654a3d16f930723a19c2c48a4e40b4a18c31522','source_utilities_blob':'89f5849e3791c5b56203b49e0526c8a304930d85',
            'model_configuration':{'parameters':dict(PARAMETERS),'oral_rates_per_hour':dict(RATES),'molar_mass_g_per_mol':dict(MOLAR_MASS),'dial':[1.,.88,1.,.88],'scale_Vp':False,'solver':method,'rtol':RTOL,'atol':ATOL,'max_step_h':MAX_STEP,'output_step_h':.25,'event_semantics':'right_continuous'},
            'events':[e.model_dump() for e in events],'inputs_free_hormone_umol':inputs,'initial_states':dict(zip(NAMES,INITIAL)),
            'units':{'physical_hormone_states':'µmol','control_states':'original model scale, not physical T4/T3 pools','hour':'h','oral':'artificial free-hormone-equivalent µg'},
            'diagnostics':{'max_balance_error_umol':float(max_error),'max_oral_difference_ug':float(max_oral),'max_combined_active_hormone_mass_error_ug':float(max_mass),'solver':method},'points':points,
            'limitations':['Unskalierte THYROSIM-Rekonstruktion, nicht p-THYROSIM 2022/2026','Originalinitialwerte sind nicht als stationär nachgewiesen','Virtuelle Regelzustände nicht Teil der molaren Hormonbilanz','Aktive Hormonmasse mit gerundeten Modell-Molmassen; keine vollständige Iod-/Stoffwechselbilanz','Keine Originalsoftware- oder klinische Validierung','Keine individuellen Daten, Salz-/Base-Umrechnung oder Optimierer-Dosiskopplung','SimThyr separat; keine doppelte systemische Elimination']}


def router(path):
    r=APIRouter(prefix='/api/v1/research')
    @r.post('/systemic-fixture')
    def calculate(body:Request):
        if not body.synthetic or (body.workspace_id is None)!=(body.revision is None):
            raise HTTPException(422,'Nur künstliche Daten; Szenario und Revision gemeinsam angeben')
        if body.workspace_id is not None:
            with connection(path) as db:
                workspace(db,body.workspace_id)
                if body.revision is not None:revision(db,body.workspace_id,body.revision)
        try:return run(body)
        except (ValueError,OverflowError) as e:raise HTTPException(422,str(e)) from e
    @r.post('/systemic-runs',status_code=201)
    def save(body:Request):
        result=calculate(body);rid=str(uuid4())
        with connection(path) as db:
            db.execute('INSERT INTO research_run VALUES (?,?,?,?)',(rid,MODEL,json.dumps({'result':result},allow_nan=False),now()))
        return {'id':rid,'clinical_ready':False}
    @r.get('/systemic-runs/{sid}/{rev}')
    def listing(sid:str,rev:int):
        with connection(path) as db:
            workspace(db,sid);revision(db,sid,rev)
            return [dict(x) for x in db.execute("SELECT id,created_at FROM research_run WHERE model=? AND json_extract(payload,'$.result.assumptions.workspace_id')=? AND json_extract(payload,'$.result.assumptions.revision')=? ORDER BY created_at,id",(MODEL,sid,rev))]
    return r
