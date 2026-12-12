"""AP108: synthetic uncertainty experiment on the existing physiological model."""
import json
from uuid import uuid4
import numpy as np
from scipy.optimize import least_squares
from scipy.stats import chi2, norm
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, StrictBool, Field
from turtlewatch.calibration import trajectory, outputs
from turtlewatch.systemic import INITIAL, PARAMETERS
from turtlewatch.db import connection
from turtlewatch.simulator import workspace, revision
from turtlewatch.health import now

MODEL='thyrosim-unscaled-calibration/2'

def noisy_fit():
    # Explicit artificial lognormal observation law, NOT clinical assay noise.
    truth=np.array([.8,.7]); initial=INITIAL+(0.,)*9
    times=np.arange(0.,49.,6.); n=6; sigma=.02; seed=108
    exact=outputs(trajectory(initial,truth,times,method='Radau'))
    observed=exact*np.exp(np.random.default_rng(seed).normal(0,sigma,exact.shape))
    def predict(f, t): return outputs(trajectory(initial,f,t))
    def residual(f): return ((np.log(predict(f,times[:n]))-np.log(observed[:n]))/sigma).ravel()
    starts=[[.55,.55],[.55,.95],[.95,.55],[.95,.95],[.75,.75]]
    fits=[least_squares(residual,s,bounds=(.5,1.),diff_step=1e-4,ftol=1e-8,xtol=1e-8,gtol=1e-7) for s in starts]
    if not all(f.success for f in fits): raise ValueError('Mehrstart-Kalibrierung fehlgeschlagen')
    fit=min(fits,key=lambda f:f.cost); j=fit.jac; sv=np.linalg.svd(j,compute_uv=False)
    rank=int(np.sum(sv>sv[0]*1e-8)); cond=float(sv[0]/sv[-1]) if sv[-1]>0 else None
    interior=bool(np.all(fit.x>.5001)&np.all(fit.x<.9999))
    cov=np.linalg.inv(j.T@j) if rank==2 and cond<1e6 and interior else None
    estimate=predict(fit.x,times)
    # Local delta method in log output coordinates; known synthetic sigma.
    delta=1e-4
    g=np.stack([(np.log(predict(fit.x+np.eye(2)[i]*delta,times))-np.log(predict(fit.x-np.eye(2)[i]*delta,times)))/(2*delta) for i in range(2)],axis=-1) if cov is not None else None
    # Investigate the bounded 2-D domain using an independently integrated coarse grid.
    # This is not a proof of structural/global identifiability.
    axis=np.linspace(.5,1.,11); grid=[]
    best_chi=float(2*fit.cost)
    for r4 in axis:
        for r3 in axis:
            pred=outputs(trajectory(initial,(r4,r3),times[:n],method='LSODA'))
            score=float(np.sum(((np.log(pred)-np.log(observed[:n]))/sigma)**2))
            grid.append({'r4':float(r4),'r3':float(r3),'chi_square':score})
    grid_best=min(grid,key=lambda r:r['chi_square'])
    independent=outputs(trajectory(initial,fit.x,times[:n],method='Radau'))
    independent_chi=float(np.sum(((np.log(independent)-np.log(observed[:n]))/sigma)**2))
    joint_cutoff=float(chi2.ppf(.95,2)); accepted=[g for g in grid if g['chi_square']-best_chi<=joint_cutoff]
    search={'bounds':[.5,1.],'grid_axis':axis.tolist(),'grid':grid,'grid_best':grid_best,'independent_chi_square':independent_chi,'joint_lr_threshold':joint_cutoff,'grid_joint_region':accepted,'multistart_max_distance':float(max(np.linalg.norm(f.x-fit.x) for f in fits)),'global_identifiability_proven':False,'label':'Exploratives 11×11-Raster; lokale asymptotische LR-Grenze, keine Abdeckungsgarantie'}
    uncertainty=None
    if cov is not None:
        se=np.sqrt(np.diag(cov)); logse=np.sqrt(np.maximum(0,np.einsum('...i,ij,...j->...',g,cov,g)))
        prediction_sd=np.sqrt(logse**2+sigma**2); quantile=float(norm.ppf(.975))
        uncertainty={'method':'local Gaussian delta method on log scale, known synthetic log-noise; pointwise nominal 95%, not coverage validated','covariance':cov.tolist(),'parameter_intervals':np.column_stack([fit.x-quantile*se,fit.x+quantile*se]).tolist(),'latent_response_lower':(estimate*np.exp(-quantile*logse)).tolist(),'latent_response_upper':(estimate*np.exp(quantile*logse)).tolist(),'prediction_lower':(estimate*np.exp(-quantile*prediction_sd)).tolist(),'prediction_upper':(estimate*np.exp(quantile*prediction_sd)).tolist()}
    return {'model':MODEL,'synthetic':True,'clinical_ready':False,'forecast':None,'truth':truth.tolist(),'estimated':fit.x.tolist(),'hours':times.tolist(),'train_count':n,'observed':observed.tolist(),'estimate':estimate.tolist(),'analytes':['TSH (mIU/L)','fT4 (pmol/L)','fT3 (pmol/L)'],'noise':{'seed':seed,'log_sd':sigma,'distribution':'independent Gaussian on log scale, synthetic only'},'starts':[{'start':s,'estimate':f.x.tolist(),'chi_square':float(2*f.cost)} for s,f in zip(starts,fits)],'local_rank':rank,'condition':cond,'sensitivity':j.tolist(),'singular_values':sv.tolist(),'chi_square':float(2*fit.cost),'dof':int(j.shape[0]-2),'approx_gof_p_value':float(chi2.sf(best_chi,j.shape[0]-2)),'misfit_warning':bool(chi2.sf(best_chi,j.shape[0]-2)<.05),'holdout_rmse_log':float(np.sqrt(np.mean((np.log(estimate[n:])-np.log(observed[n:]))**2))),'uncertainty':uncertainty,'domain_search':search,'solver_configuration':{'fit':'DOP853','synthetic_reference':'Radau','grid':'LSODA','rtol':2e-10,'atol':2e-12,'max_step_h':.05},'model_parameters':dict(PARAMETERS),'initial_states':list(INITIAL),'limitations':['Fünf Startpunkte und 121 Rasterpunkte sind kein globaler Identifizierbarkeitsnachweis','Synthetische Messfehler, keine klinische Unsicherheitskalibrierung','Keine Patientendaten oder Therapieempfehlung']}

class Request(BaseModel):
    model_config=ConfigDict(extra='forbid',strict=True)
    synthetic:StrictBool
    workspace_id:str
    revision:int=Field(ge=0)

def router(path):
    r=APIRouter(prefix='/api/v1/research')
    def context(b):
        if not b.synthetic: raise HTTPException(422,'Nur künstliche Forschungsdaten')
        with connection(path) as db: workspace(db,b.workspace_id);revision(db,b.workspace_id,b.revision)
    @r.post('/calibration-runs',status_code=201)
    def save(b:Request):
        context(b)
        try: result=noisy_fit()
        except (ValueError,OverflowError) as e: raise HTTPException(422,str(e)) from e
        result['assumptions']=b.model_dump();rid=str(uuid4())
        with connection(path) as db: db.execute('INSERT INTO research_run VALUES (?,?,?,?)',(rid,MODEL,json.dumps({'result':result},allow_nan=False),now()))
        return {'id':rid,'result':result}
    @r.get('/calibration-runs/{sid}/{rev}')
    def listing(sid:str,rev:int):
        with connection(path) as db:
            workspace(db,sid);revision(db,sid,rev)
            return [dict(x) for x in db.execute("SELECT id,created_at FROM research_run WHERE model=? AND json_extract(payload,'$.result.assumptions.workspace_id')=? AND json_extract(payload,'$.result.assumptions.revision')=? ORDER BY created_at,id",(MODEL,sid,rev))]
    return r
