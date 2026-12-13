"""Bounded exact integer search for synthetic mathematical scenarios, never prescribing."""
from itertools import product
from fractions import Fraction
from math import ceil
from typing import Annotated, Literal
import json
from fastapi import APIRouter, HTTPException
from pydantic import Field, StrictBool, model_validator
from turtlewatch.health import Strict
from turtlewatch.db import connection

class Choice(Strict):
    product_id: str
    denominator: Literal[1,2,4]
    whole_stock: Annotated[int,Field(strict=True,ge=0,le=1000)] = 0
    loose_stock: Annotated[int,Field(strict=True,ge=0,le=1000)] = 0
class Request(Strict):
    synthetic: StrictBool
    ingredient_id: str
    choices: Annotated[list[Choice],Field(min_length=1,max_length=3)]
    target: Annotated[str,Field(pattern=r'^\d{1,5}(\.\d{1,3})?$')]
    period: Literal['day','week'] = 'week'
    hypothetical: StrictBool = False
    allow_zero_days: StrictBool = False
    enforce_stock: StrictBool = False
    max_parts_per_day: Annotated[int,Field(strict=True,ge=1,le=6)] = 4
    weights: Annotated[list[Annotated[int,Field(strict=True,ge=0,le=10)]],Field(min_length=6,max_length=6)] = [1,1,1,1,1,1]

    @model_validator(mode="after")
    def test_only(self):
        if not self.synthetic: raise ValueError("Nur Testdaten")
        return self

def solve(req, catalog, *, day_penalties=None, variant_limit=3, max_events=None):
    """Existing integer DP; optional per-day/product feasibility and hint count.

    None excludes that product on that day. A nonnegative integer counts
    unresolved findings for one medication event, independent of piece count.
    max_events limits nonzero product/day rows before variant truncation.
    With no binding event limit the existing mathematical ranking is unchanged.
    """
    if type(variant_limit) is not int or not 1<=variant_limit<=8: raise ValueError("Ungültige Variantenanzahl")
    if max_events is not None and (type(max_events) is not int or max_events<0): raise ValueError("Ungültiges Ereignisbudget")
    if len({c.product_id for c in req.choices})!=len(req.choices): raise ValueError('Doppelte Präparate')
    cs=req.choices; strengths=[]; unsupported=False
    for c in cs:
        p=catalog.get(c.product_id)
        if not p or p['ingredient_id']!=req.ingredient_id or p['unit']!='µg': raise ValueError('Unpassendes Präparat')
        supported=p['split_denominator']%c.denominator==0 and (c.denominator==1 or p['source']['status']=='manufacturer_supported')
        if not supported and not req.hypothetical: raise ValueError('Teilbarkeit nicht bestätigt')
        unsupported |= not supported
        if c.denominator==1 and c.loose_stock: raise ValueError('Reststücke benötigen Teilungsfaktor')
        strengths.append(Fraction(p['strength'],c.denominator))
    target=Fraction(req.target)*(7 if req.period=='day' else 1); ideal=target/7
    n=len(cs); zero=(0,)*n; w=req.weights
    count_events=max_events is not None and max_events<7*min(n,req.max_parts_per_day)
    if day_penalties is None: day_penalties=((0,)*n,)*7
    if len(day_penalties)!=7 or any(len(row)!=n or any(v is not None and (type(v) is not int or v<0) for v in row) for row in day_penalties):
        raise ValueError('Ungültige kontextabhängige Nebenbedingungen')
    options=[]
    for q in product(range(req.max_parts_per_day+1),repeat=n):
        if sum(q)>req.max_parts_per_day or (not any(q) and not req.allow_zero_days and target!=0) or (target==0 and any(q)): continue
        dose=sum((a*b for a,b in zip(q,strengths)),Fraction(0))
        options.append((q,dose,abs(dose-ideal)))
    # DP retains the requested number of best distinct paths per aggregate consumption; daily deviation, pauses and actual split actions additive.
    # Counts are part of the DP state only when the event budget binds.
    # A lower-scoring path may otherwise crowd out a feasible path with
    # the same consumed quantities but fewer distinct product/day rows.
    states={(zero,0):[(0,Fraction(0),())]}; transitions=0
    for day in range(7):
        nxt={}
        for (total,event_count),paths in states.items():
            for q,dose,dev in options:
                if any(amount and penalty is None for amount,penalty in zip(q,day_penalties[day])): continue
                next_count=event_count+sum(bool(amount) for amount in q) if count_events else 0
                if count_events and next_count>max_events: continue
                unresolved=sum(penalty for amount,penalty in zip(q,day_penalties[day]) if amount)
                t=tuple(a+b for a,b in zip(total,q))
                if req.enforce_stock and any(v>c.whole_stock*c.denominator+c.loose_stock for v,c in zip(t,cs)): continue
                transitions+=1
                if transitions>450000: raise ValueError('Suchgrenze erreicht; weniger Stärken oder Teilstücke wählen. Kein Optimum behauptet.')
                bucket=nxt.setdefault((t,next_count),[])
                splits=0
                for used,amount,c in zip(total,q,cs):
                    k=c.denominator
                    loose=max(0,c.loose_stock-used) if used<=c.loose_stock else (-(used-c.loose_stock))%k
                    splits+=int(max(0,amount-loose)%k!=0)
                for unknown,score,path in paths:
                    item=(unknown+unresolved,score+w[0]*dev+w[4]*int(dose==0 and target!=0)+w[5]*splits,path+(q,))
                    if len(bucket)<variant_limit or item<bucket[-1]:
                        bucket.append(item);bucket.sort();del bucket[variant_limit:]
        states=nxt
    def inventory(t):
        result=[]
        for v,c in zip(t,cs):
            loose=min(v,c.loose_stock); remaining=v-loose; k=c.denominator
            opened=ceil(remaining/k); full=remaining//k; split=int(remaining%k!=0)
            # Count split tablets needed by actual daily partition separately below.
            result.append(dict(product_id=c.product_id,parts=v,whole_opened=opened,initial_loose_used=loose,loose_remaining=c.loose_stock-loose+opened*k-remaining,whole_remaining=max(0,c.whole_stock-opened),whole_shortage=max(0,opened-c.whole_stock),aggregate_split_lower_bound=split))
        return result
    ranked=[]
    for (t,_),paths in states.items():
        dose=sum((a*b for a,b in zip(t,strengths)),Fraction(0)); inv=inventory(t)
        for unknown,score,path in paths:
            extra=sum(w[1]*r['whole_opened']+w[2]*r['loose_remaining']+w[3]*r['whole_shortage'] for r in inv)
            ranked.append((unknown,abs(dose-target),score+extra,path,dose,inv))
    ranked.sort(key=lambda r:r[:4]); out=[]
    def s(x): return str(x.numerator) if x.denominator==1 else str(float(x))
    for unknown,err,score,path,dose,inv in ranked[:variant_limit]:
        physical=[]
        for j,(r,c) in enumerate(zip(inv,cs)):
            loose=c.loose_stock; whole=c.whole_stock; steps=[]; splits=0
            for day,q in enumerate(path):
                used=min(loose,q[j]); loose-=used; remaining=q[j]-used
                full,rem=divmod(remaining,c.denominator); cut=int(bool(rem)); needed=full+cut
                whole-=needed; loose+=cut*c.denominator-rem; splits+=cut
                steps.append(dict(day=day+1,loose_used=used,intact_used=full,split_tablets=cut,loose_after=loose,whole_balance=whole))
            physical.append(dict(r,split_tablets=splits,days=steps))
        out.append(dict(weekly=s(dose),daily_average=float(dose/7),deviation=s(dose-target),relative_percent=float((dose-target)/target*100) if target else None,secondary_score=float(score),days=[dict(parts=list(q),nominal=s(sum((a*b for a,b in zip(q,strengths)),Fraction(0)))) for q in path],inventory=physical))
    return dict(status='mathematical_only' if out else 'infeasible',clinical_ready=False,medical_pause_rules=False,hypothetical=req.hypothetical or unsupported,weekly_target=s(target),products=[c.product_id for c in cs],variants=out,assumptions='Reststücke nominal gleich, Wiederverwendung angenommen; Reststücke zuerst, danach ganze Tabletten und nötige Teilung; negative Tagesbestände sind rechnerische Fehlmengen. Haltbarkeit und medizinische Eignung nicht bewertet. Keine Übernahme in Medikationsplan.')

def router(path):
    r=APIRouter(prefix='/api/v1/optimizer')
    @r.post('/solve')
    def optimize(body:Request):
        with connection(path) as db:
            catalog={p['id']:dict(p)|{'source':json.loads(p['source'])} for p in db.execute('SELECT * FROM product')}
        try: return solve(body,catalog)
        except ValueError as e: raise HTTPException(422,str(e)) from e
    return r
