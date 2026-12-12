"""Deterministic subset of SimThyr CLI, see docs/SimThyr_AP103.md and LICENSE-SimThyr.txt.
Copyright notices retained there. Not a clinical forecast or complete SimThyr port.
"""
from math import exp
from collections import deque
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, StrictBool
from typing import Literal

DT = 100.0  # original seconds
SOURCE = 'https://github.com/jwdietrich21/simthyr/tree/master/trunk/SimThyr%20CLI'
SOURCE_BLOB = '1a69f726eb248f1db14c9fd7358a364de4aeecb0'
TRH = 2500 * 2.76e-12
F4 = 1 + 2e10*3e-7 + 2e8*4.5e-6
F3 = 1 + 2e9*3e-7
FZ = 1 + 2e9*8e-6
GZ = 1.3e5/8.3e-4
K3 = 4.3e-15*GZ/FZ
LS = (500/.001)/(K3/(K3+1e-10))
INITIAL = (2., 4., 7e-5/776.87, 8200e-9/650.97, 130e-8/650.97)
# tuple: serum TSH, local TSH, total T4, central T3, peripheral T3.
# pg/mL = 1e-9 g/L; ng/dL = 1e-8 g/L; mcg/dL = 1e-5 g/L.
Z0 = INITIAL[3]/FZ
GH = .001*(47e-9+TRH)*(1+LS*Z0/(1e-10+Z0))*(1+100*(2.6e5/140)*.001/(50+(2.6e5/140)*.001))/TRH
GAINS = (.4/2.3e-4,2.6e5/140,.1/1.1e-6,GZ,.026/8e-6)
RATES = (2.3e-4,140.,1.1e-6,8.3e-4,8e-6)
DELAYS = (1,32,3,36,0) # truncation; source pt0 special n=1 behavior

class Delay:
    def __init__(self,n,initial):
        self.n=n
        self.q=deque([initial]*max(1,n))
    def step(self,x):
        if self.n==0: return x
        # original pt0 returns previous xt[n], then shifts and writes xt[1].
        y=self.q.popleft(); self.q.append(x); return y

def pt1(old, rate, target):
    f=exp(-DT*rate)
    return f*old+(1-f)*target

def run(scenario='standard'):
    if scenario not in ('standard','half_capacity'): raise ValueError('Unbekanntes Testszenario')
    gt=1.5e-12*2.25*(.5 if scenario=='half_capacity' else 1.)
    x=list(INITIAL); y=list(INITIAL)
    delays=[Delay(n,v) for n,v in zip(DELAYS,y)]
    points=[]
    for i in range(865): # original 24 h at 100 s, inclusive initial state
        tsh,local,q4,z,q3=y
        # Original SetBaseVariables assigns free values separately, before first update.
        ft4=1.3e-8/776.87 if i==0 else q4/F4
        ft3=3.2e-9/650.97 if i==0 else q3/F3
        points.append(dict(seconds=i*DT,tsh=tsh,ft4=ft4*1e12,ft3=ft3*1e12))
        free_z=z/FZ
        secretion=GH*TRH/((47e-9+TRH)*(1+LS*free_z/(1e-10+free_z))*(1+100*local/(50+local)))
        for j in (1,0):
            x[j]=pt1(x[j],RATES[j],GAINS[j]*secretion); y[j]=delays[j].step(x[j])
        x[2]=pt1(x[2],RATES[2],GAINS[2]*gt*y[0]/(2.75+y[0])); y[2]=delays[2].step(x[2])
        free4=y[2]/F4
        for j,gd,km in ((3,4.3e-15,1e-9),(4,2.8e-8,.5e-6)):
            x[j]=pt1(x[j],RATES[j],GAINS[j]*gd*free4/(km+free4)); y[j]=delays[j].step(x[j])
    return dict(model='simthyr-deterministic-subset-v1',source=SOURCE,source_blob=SOURCE_BLOB,synthetic=True,clinical_ready=False,forecast=None,scenario=scenario,units={'seconds':'s','tsh':'mIU/L','ft4':'pmol/L','ft3':'pmol/L'},assumptions=['Original-Standardwerte, previewflag=false, noiseflag=false, circadianflag=false','Konstantes TRH; keine Arzneimittelaufnahme','GT halbiert nur im hypothetischen Testszenario','Keine Ausführung des Pascal-Originals verifiziert'],points=points)

class Request(BaseModel):
    model_config=ConfigDict(extra='forbid',strict=True)
    synthetic: StrictBool
    scenario: Literal['standard','half_capacity']='standard'

def router():
    r=APIRouter(prefix='/api/v1/research')
    @r.post('/simthyr-fixture')
    def fixture(body:Request):
        if not body.synthetic: raise HTTPException(422,'Nur künstliche Testdaten')
        return run(body.scenario)
    return r
