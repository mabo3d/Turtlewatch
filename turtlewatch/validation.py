"""AP109: reproducible numerical diagnostics, never clinical validation."""
import numpy as np
from scipy.optimize import least_squares
from scipy.stats import binomtest
from turtlewatch.personalized_reference import run, REFERENCE, configuration, initial_state, rhs
from turtlewatch.calibration import trajectory, outputs
from turtlewatch.systemic import INITIAL


def solver_audit():
    rows=[]
    for case, grid in REFERENCE.items():
        for rtf in grid:
            base=run(case,rtf)
            if base['matches_rounding']: continue
            tight=run(case,rtf,rtol=2e-11,atol=2e-13,max_step=.25)
            rows.append(dict(case=case,rtf=rtf,reference=base['stored_notebook_endpoint'],baseline=base['computed_endpoint'],tight=tight['computed_endpoint'],tight_matches=tight['matches_rounding'],solver_shift_tsh=tight['computed_endpoint'][-1]-base['computed_endpoint'][-1],last_day_scaled_state_difference=tight['last_day_scaled_state_difference']))
    return rows


def coverage(seeds=range(109,117)):
    """Fixed synthetic lognormal experiment; pointwise Wald intervals, conditional on interior fit."""
    truth=np.array([.8,.7]); initial=INITIAL+(0.,)*9; times=np.arange(0.,49.,6.); n=6; sigma=.02
    exact=np.log(outputs(trajectory(initial,truth,times,method='Radau')))
    rows=[]
    for seed in seeds:
        rng=np.random.default_rng(seed); obs=exact+rng.normal(0,sigma,exact.shape)
        def residual(f):return ((np.log(outputs(trajectory(initial,f,times[:n],method='LSODA')))-obs[:n])/sigma).ravel()
        fit=least_squares(residual,[.75,.75],bounds=(.5,1.),diff_step=1e-4,ftol=1e-8,xtol=1e-8,gtol=1e-7)
        sv=np.linalg.svd(fit.jac,compute_uv=False)
        valid=bool(fit.success and sv[-1]>sv[0]*1e-8 and np.all(fit.x>.5001) and np.all(fit.x<.9999))
        row={'seed':int(seed),'estimate':fit.x.tolist(),'condition':float(sv[0]/sv[-1]) if sv[-1]>0 else None,'interval_available':valid,'covered':None}
        if valid:
            cov=np.linalg.inv(fit.jac.T@fit.jac); se=np.sqrt(np.diag(cov)); lo=fit.x-1.95996398454*se; hi=fit.x+1.95996398454*se
            row.update(intervals=np.column_stack([lo,hi]).tolist(),covered=((lo<=truth)&(truth<=hi)).tolist())
        rows.append(row)
    valid=[r for r in rows if r['interval_available']]; counts=[]
    for i in range(2):
        k=sum(r['covered'][i] for r in valid); ci=binomtest(k,len(valid)).proportion_ci() if valid else None
        counts.append({'covered':k,'available':len(valid),'total':len(rows),'exact_binomial_95': [ci.low,ci.high] if ci else None})
    return {'synthetic':True,'clinical_ready':False,'forecast':None,'truth':truth.tolist(),'log_sigma':sigma,'rows':rows,'coverage':counts,'global_identifiability_proven':False,'limitations':'Small conditional Monte Carlo sample; one optimizer start; no clinical coverage or structural proof.'}
