"""Synthetic nonlinear identification benchmark; not a physiological model."""
import numpy as np
from scipy.optimize import least_squares
from scipy.stats import t as student_t
from typing import Annotated
from pydantic import Field, StrictBool
from fastapi import APIRouter, HTTPException
from turtlewatch.timeline import Strict

MODEL='synthetic-exponential-identification/1'
class Observation(Strict):
    time: float=Field(ge=0,le=20)
    value: float=Field(ge=-100,le=100)
class Request(Strict):
    synthetic: StrictBool
    train: Annotated[list[Observation],Field(min_length=5,max_length=200)]
    holdout: Annotated[list[Observation],Field(min_length=2,max_length=200)]

def prediction(p,x):
    a,b,k=p
    return a+b*np.exp(-k*x)

def sensitivity(p,x):
    a,b,k=p; e=np.exp(-k*x)
    return np.column_stack((np.ones_like(x),e,-b*x*e))

def fit(req):
    if not req.synthetic: raise ValueError('Nur synthetische Daten')
    times=[q.time for q in req.train+req.holdout]
    if any(b<=a for a,b in zip(times,times[1:])): raise ValueError('Strikt chronologisch getrennte Daten erforderlich')
    x=np.array([q.time for q in req.train]); y=np.array([q.value for q in req.train]); z=np.array([q.time for q in req.holdout]); observed=np.array([q.value for q in req.holdout])
    lower=np.array([-200.,-200.,0.001]); upper=np.array([200.,200.,10.])
    fits=[least_squares(lambda p:prediction(p,x)-y,[y[-1],y[0]-y[-1],k],jac=lambda p:sensitivity(p,x),bounds=(lower,upper),max_nfev=1000,ftol=1e-12,xtol=1e-12,gtol=1e-12) for k in (.02,.2,1.,5.)]
    valid=[r for r in fits if r.success and np.isfinite(r.cost)]
    if not valid: raise ValueError('Keine konvergierte Anpassung')
    r=min(valid,key=lambda q:q.cost); p=r.x; J=sensitivity(p,x); _,s,vt=np.linalg.svd(J,full_matrices=False)
    rank=int(np.sum(s>s[0]*1e-8)); condition=float(s[0]/s[-1]) if s[-1]>0 else None
    if rank<3 or abs(p[1])<1e-7: raise ValueError('Parameter nicht ausreichend identifizierbar')
    sigma2=float(2*r.cost/(len(x)-3)); boundary=bool(np.any(r.active_mask) or np.any(np.minimum(p-lower,upper-p)<1e-6)); cov=None; intervals=None
    estimates=prediction(p,z)
    if not boundary and condition is not None and condition<1e6:
        cov=(vt.T*(sigma2/s**2))@vt
        G=sensitivity(p,z); se=np.sqrt(np.maximum(0,np.einsum('ij,jk,ik->i',G,cov,G)+sigma2)); q=student_t.ppf(.975,len(x)-3)
        intervals=[[float(v-q*w),float(v+q*w)] for v,w in zip(estimates,se)]
    return {'model':MODEL,'clinical_ready':False,'forecast':None,'unit':'dimensionless','parameters':dict(zip(['offset','amplitude','rate'],map(float,p))),'identifiability':{'rank':rank,'singular_values':s.tolist(),'condition':condition,'boundary':boundary,'local_only':True},'sensitivity':J.tolist(),'covariance':None if cov is None else cov.tolist(),'holdout_rmse':float(np.sqrt(np.mean((observed-estimates)**2))),'holdout':[{'time':float(t),'observed':float(o),'estimate':float(v),'approximate_prediction_interval':None if intervals is None else intervals[i],'extrapolation':True} for i,(t,o,v) in enumerate(zip(z,observed,estimates))],'assumptions':{'bounds':[lower.tolist(),upper.tolist()],'starts':[.02,.2,1.,5.],'interval':'local linearization, IID Gaussian residuals; nominal 95%, not validated coverage'},'label':'Dimensionsloser synthetischer Benchmark; keine physiologischen Parameter oder Blutwertprognosen'}

def router():
    r=APIRouter(prefix='/api/v1/research')
    @r.post('/nonlinear-benchmark')
    def benchmark(body:Request):
        try:return fit(body)
        except (ValueError,np.linalg.LinAlgError) as e:raise HTTPException(422,str(e)) from e
    return r
