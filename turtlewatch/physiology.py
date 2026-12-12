"""Independent research reconstruction of two SPINA equilibrium balances.
Not SimThyr, not a closed HPT axis. See docs/Physiologie_AP102.md.
"""
from scipy.integrate import solve_ivp
from pydantic import BaseModel, ConfigDict, StrictBool
from fastapi import APIRouter, HTTPException
import numpy as np

SOURCE = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4899439/'
MODEL = 'spina-clamped-tsh-balance-v1'
# Dietrich et al. 2016, Table 1, SI concentration units (mol/L).
A4, B4, DT = .1, 1.1e-6, 2.75
A3, B3, KM = .026, 8e-6, 500e-9
F4 = 1 + 2e10*300e-9 + 2e8*4.5e-6
F3 = 1 + 2e9*300e-9
SECONDS_PER_DAY = 86400
# Fixed artificial fixture, not clinical targets or population parameters.
TSH, FT4, FT3 = 2., 15e-12, 4e-12
GT = B4*(DT+TSH)*F4*FT4/(A4*TSH)
GD = B3*(KM+FT4)*F3*FT3/(A3*FT4)

def rhs(t, state, fraction):
    q4,q3 = state # total concentrations, pmol/L; time days
    free4 = q4/F4*1e-12
    return SECONDS_PER_DAY*np.array([
        A4*GT*fraction*TSH/(DT+TSH)*1e12-B4*q4,
        A3*GD*free4/(KM+free4)*1e12-B3*q3])

class ResearchRequest(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True)
    synthetic: StrictBool
    scenario: str = 'equilibrium'

def run(scenario):
    fractions={'equilibrium':1.,'half_capacity':.5}
    if scenario not in fractions: raise ValueError('Unbekanntes festes Testszenario')
    fraction=fractions[scenario]
    times=np.arange(0.,61.)
    initial=[FT4*1e12*F4,FT3*1e12*F3]
    sol=solve_ivp(lambda t,y:rhs(t,y,fraction),(0.,60.),initial,t_eval=times,method='DOP853',rtol=1e-12,atol=1e-10)
    if not sol.success or not np.isfinite(sol.y).all() or (sol.y<0).any(): raise RuntimeError('Integration fehlgeschlagen')
    return {'model':MODEL,'source':SOURCE,'synthetic':True,'clinical_ready':False,'forecast':None,'scenario':scenario,'assumptions':['TSH konstant; keine Rückkopplung','GT/GD aus künstlichem Gleichgewicht abgeleitet','Konstante Proteinbindung','Keine exogene Medikation, kein vollständiger Stoffmengenhaushalt','ODE-Rekonstruktion aus Gleichgewichtsbilanzen, nicht SimThyr'], 'units':{'day':'d','ft4':'pmol/L','ft3':'pmol/L','tsh_clamped':'mIU/L'},'points':[{'day':float(t),'ft4':float(y4/F4),'ft3':float(y3/F3),'tsh_clamped':TSH} for t,y4,y3 in zip(sol.t,*sol.y)]}

def router():
    r=APIRouter(prefix='/api/v1/research')
    @r.post('/physiology-fixture')
    def fixture(body:ResearchRequest):
        if not body.synthetic: raise HTTPException(422,'Nur künstliche Testdaten')
        try: return run(body.scenario)
        except ValueError as exc: raise HTTPException(422,str(exc)) from exc
    return r
