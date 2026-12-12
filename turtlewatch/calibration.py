"""Synthetic physiological identification, not clinical calibration."""
import numpy as np
from scipy.integrate import solve_ivp
from scipy.optimize import least_squares
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, StrictBool
from typing import Literal
from turtlewatch.systemic import INITIAL, rhs, NAMES, free_amounts, PARAMETERS


def trajectory(initial, factors, hours, method='DOP853'):
    times=np.asarray(hours,dtype=float)
    sol=solve_ivp(lambda t,y:rhs(t,y,factors),(0,float(times[-1])),np.asarray(initial),t_eval=times,method=method,rtol=2e-10,atol=2e-12,max_step=.05)
    if not sol.success or len(sol.t)!=len(times) or not np.isfinite(sol.y).all() or sol.y.min() < -1e-10:
        raise ValueError('Integration fehlgeschlagen')
    return sol.y.T


def periodic(max_days=180, tolerance=1e-7):
    y=np.array(INITIAL+(0.,)*9); scale=np.maximum(abs(y[:19]),1e-6)
    for day in range(1,max_days+1):
        y[19:]=0
        end=trajectory(y,(1.,1.),[24.])[-1]
        error=float(np.max(abs(end[:19]-y[:19])/scale))
        y=end.copy()
        if error<=tolerance:break
    y[19:]=0
    return {'days':day,'converged':error<=tolerance,'scaled_error':error,'tolerance':tolerance,'states':dict(zip(NAMES,map(float,y[:19]))),'clinical_ready':False,'forecast':None,'synthetic':True}


def outputs(states):
    return np.array([[y[6]*PARAMETERS['TSH_output_factor']/PARAMETERS['VTSH'],*(np.array(free_amounts(y))/PARAMETERS['Vp']*1e6)] for y in states])


def calibrate():
    # Fixed artificial truth, not a medical parameter recommendation.
    truth=np.array([.8,.7]); initial=np.array(INITIAL+(0.,)*9)
    times=np.arange(0.,49.,6.); train=times[:6]; holdout=times[6:]
    observed=outputs(trajectory(initial,truth,times,method='Radau'))
    scale=np.maximum(np.abs(observed[0]),1e-6)
    def residual(f):return ((outputs(trajectory(initial,f,train))-observed[:len(train)])/scale).ravel()
    fit=least_squares(residual,[.9,.9],bounds=(.5,1.),diff_step=1e-4,xtol=1e-9,ftol=1e-9,gtol=1e-11)
    if not fit.success:raise ValueError('Kalibrierung fehlgeschlagen')
    singular=np.linalg.svd(fit.jac,compute_uv=False);rank=int(np.sum(singular>singular[0]*1e-8));cond=float(singular[0]/singular[-1]) if singular[-1]>0 else None
    predicted=outputs(trajectory(initial,fit.x,times))[len(train):]
    return {'synthetic':True,'clinical_ready':False,'forecast':None,'model':'thyrosim-unscaled-flux-research/1-calibration','truth':truth.tolist(),'estimated':fit.x.tolist(),'train_hours':train.tolist(),'holdout_hours':holdout.tolist(),'holdout_max_abs_error':float(np.max(abs(predicted-observed[len(train):]))),'sensitivity_scaled':fit.jac.tolist(),'singular_values':singular.tolist(),'local_rank':rank,'condition':cond,'uncertainty':None,'limitations':['Künstliche noisefreie Modellreferenz; keine klinischen Referenzdaten','Lokale Identifizierbarkeit, keine globale Garantie','Keine statistisch begründete Messfehlerverteilung; keine Konfidenzintervalle','Sekretionsfaktoren sind hypothetisch, keine gemessene Restfunktion']}

class Request(BaseModel):
    model_config=ConfigDict(extra='forbid',strict=True)
    synthetic:StrictBool
    task:Literal['periodic','calibration']

def router():
    r=APIRouter(prefix='/api/v1/research')
    @r.post('/physiological-calibration')
    def calculate(body:Request):
        if not body.synthetic:raise HTTPException(422,'Nur künstliche Forschungsdaten')
        try:return periodic() if body.task=='periodic' else calibrate()
        except (ValueError,OverflowError) as e:raise HTTPException(422,str(e)) from e
    return r
