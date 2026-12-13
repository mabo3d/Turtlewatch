"""AP108: product-specific, rounded database equivalence audit; no clinical release."""
import json
from uuid import uuid4
from fractions import Fraction
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, StrictBool, Field
from turtlewatch.db import connection
from turtlewatch.simulator import workspace, revision
from turtlewatch.health import now
from turtlewatch.systemic import Request as SystemicRequest, run_events, MOLAR_MASS
from turtlewatch.absorption import Event

# ABDATA values displayed by aponet in mg, converted to µg without adding precision.
# Rounded source equivalents are not exact stoichiometric data or bioavailability.
EVIDENCE={
 'henning50':{'nominal_ug':50,'equivalent_ug':49,'ingredient':'t4','chemical_form':'Levothyroxin-Natrium','source':'https://www.aponet.de/service/arzneimitteldatenbank/arzneimittel/anwendungsdetails/zusammensetzung/3305900011','manufacturer':'https://www.patienteninfo-service.de/a-z-liste/l/l-thyroxin-henningR-50'},
 'henning100':{'nominal_ug':100,'equivalent_ug':97,'ingredient':'t4','chemical_form':'Levothyroxin-Natrium','source':'https://www.aponet.de/service/arzneimitteldatenbank/arzneimittel/anwendungsdetails/zusammensetzung/3304580011','manufacturer':'https://www.patienteninfo-service.de/a-z-liste/l/l-thyroxin-henningR-100'},
 'thybon20':{'nominal_ug':20,'equivalent_ug':19,'ingredient':'t3','chemical_form':'Liothyroninhydrochlorid','source':'https://www.aponet.de/arzneimittel/arzneimitteldatenbank/arzneimittel/anwendungsdetails/zusammensetzung/3338385011/thybon%2B20','manufacturer':'https://www.patienteninfo-service.de/a-z-liste/t/thybon-20-henning/'}
}
# 1:1 salt-to-hormone stoichiometry; nominal salt mass, not bioavailability.
CHEMISTRY={
 't4':{'salt_molar_mass':'798.85','free_molar_mass':'776.87','basis':'Nominales wasserfreies Levothyroxin-Natrium-Äquivalent','salt_source':'https://doi.org/10.31003/USPNF_M45000_07_01','free_source':'https://pubchem.ncbi.nlm.nih.gov/compound/5819'},
 't3':{'salt_molar_mass':'687.43','free_molar_mass':'650.97','basis':'Nominales Liothyronin-Monohydrochlorid','salt_source':'https://pubchem.ncbi.nlm.nih.gov/compound/71283','free_source':'https://pubchem.ncbi.nlm.nih.gov/compound/5920'}
}
PLAN_MODEL='thyrosim-unscaled-plan-research/1'


def matched_chemical_evidence(pid, product):
    """Existing product-specific evidence applies only to the same identity.

    This is a chemical provenance check, not a medical or bioequivalence check.
    The product row must contain the ingredient's chemical form.
    """
    ev=EVIDENCE.get(pid)
    if ev is None or product is None:
        return None
    if (product['strength']!=ev['nominal_ug'] or product['ingredient_id']!=ev['ingredient']
            or product['chemical_form']!=ev['chemical_form'] or product['unit']!='µg'):
        return None
    return ev

def audit(payload,variant,catalog):
    opt=payload.get('optimizer') or {};result=payload.get('result') or {};variants=result.get('variants',[])
    if type(variant) is not int or variant<0 or opt.get('synthetic') is not True or result.get('hypothetical') is not False or result.get('status')!='mathematical_only' or variant>=len(variants):raise ValueError('Keine bestätigte mathematische Testvariante')
    choices=opt['choices'];ids=[c['product_id'] for c in choices]
    if len(set(ids))!=len(ids) or result['products']!=ids:raise ValueError('Inkonsistente Produktreihenfolge')
    evidence=[]
    for c in choices:
        pid=c['product_id'];p=catalog.get(pid);e=matched_chemical_evidence(pid,p);d=c['denominator']
        if not e or opt['ingredient_id']!=e['ingredient'] or d not in (1,2) or p['split_denominator']%d:raise ValueError('Produktidentität oder Teilbarkeit nicht belegt')
        if d>1 and p['source']['status']!='manufacturer_supported':raise ValueError('Teilbarkeit nicht bestätigt')
        chem=CHEMISTRY[e['ingredient']];free=Fraction(e['nominal_ug'])*Fraction(chem['free_molar_mass'])/Fraction(chem['salt_molar_mass'])
        if abs(free-e['equivalent_ug'])>Fraction(1,2):raise ValueError('Chemische Äquivalenz widerspricht gerundeter Quelle')
        evidence.append(e|chem|{'product_id':pid,'denominator':d,'clinical_review':False,'calculated_free_ug_per_tablet':float(free),'checked_on':'2026-12-12','precision':'Gerundete ABDATA-Angabe dient nur der Plausibilitätskontrolle; chemische Modellrechnung aus nominaler Salzmasse'})
    rows=[];days=variants[variant]['days']
    if len(days)!=7:raise ValueError('Wochenplan inkonsistent')
    for i,day in enumerate(days):
        parts=day['parts']
        if len(parts)!=len(evidence) or any(type(n) is not int or n<0 for n in parts):raise ValueError('Ungültige Teilstücke')
        nom=sum((Fraction(n*e['nominal_ug'],e['denominator']) for n,e in zip(parts,evidence)),Fraction())
        eq=sum((Fraction(n*e['equivalent_ug'],e['denominator']) for n,e in zip(parts,evidence)),Fraction())
        if nom!=Fraction(day['nominal']):raise ValueError('Nominale Summen inkonsistent')
        chem=CHEMISTRY[opt['ingredient_id']];moles=nom/Fraction(chem['salt_molar_mass']);free=moles*Fraction(chem['free_molar_mass'])
        rows.append({'day':i,'hour':i*24,'parts':parts,'nominal_ug':float(nom),'rounded_equivalent_ug':float(eq),'chemical_free_ug':float(free),'molar_input_umol':float(moles),'model_event_ug':float(moles*Fraction(str(MOLAR_MASS[opt['ingredient_id']])))})
    if sum(Fraction(str(r['nominal_ug'])) for r in rows)!=Fraction(variants[variant]['weekly']):raise ValueError('Wochensumme inkonsistent')
    return {'synthetic':True,'clinical_ready':False,'forecast':None,'systemic_coupling_ready':False,'clinical_coupling_ready':False,'synthetic_adapter_available':True,'ingredient':opt['ingredient_id'],'products':evidence,'days':rows,'nominal_weekly_ug':sum(r['nominal_ug'] for r in rows),'rounded_equivalent_weekly_ug':sum(r['rounded_equivalent_ug'] for r in rows),'chemical_free_weekly_ug':sum(r['chemical_free_ug'] for r in rows),'molar_weekly_umol':sum(r['molar_input_umol'] for r in rows),'limitations':['Nur rechnerische Quellenprüfung, kein Therapieplan','Chemische Äquivalenz ist keine Bioäquivalenz oder individuelle Resorption','Nominales Salzäquivalent, tatsächlicher Tablettengehalt und Wassergehalt nicht gemessen','Systemische Zufuhr nur in getrenntem ausdrücklich bestätigtem Testlauf','Technische Tagesgrenzen, keine realen Einnahmezeiten']}


def optimizer_model_inputs(db, sid, rev, variant, *, require_current=False):
    """Capture the isolated mathematical reference run's actual inputs.

    Optimizer stock is explicitly fictional, not the medication registry's
    inventory. This endpoint does not model registry intake or interactions.
    """
    from turtlewatch.planning import screening_snapshot
    w=workspace(db,sid)
    current=revision(db,sid)['revision']==rev
    if require_current and not current:
        raise HTTPException(409,'Szenariorevision geändert – neu laden')
    payload=revision(db,sid,rev)['payload']
    catalog={p['id']:dict(p)|{'source':json.loads(p['source'])} for p in db.execute('SELECT p.*,i.chemical_form FROM product p JOIN ingredient i ON i.id=p.ingredient_id')}
    evidence=audit(payload,variant,catalog)|{'context':{'workspace_id':sid,'revision':rev,'variant':variant}}
    # Use the same versioned rule identity as the planning adapter. A change
    # requires a fresh explicit request, even for an isolated reference run.
    snapshot=screening_snapshot(db,w['baseline_id'])
    signature=(json.dumps(payload,sort_keys=True),tuple((p['product_id'],json.dumps(catalog[p['product_id']],sort_keys=True)) for p in evidence['products']),snapshot.rule_identity)
    return evidence, current, signature


class Request(BaseModel):
    model_config=ConfigDict(extra='forbid',strict=True)
    synthetic:StrictBool
    variant:int=Field(ge=0,le=2)

class CouplingRequest(Request):
    confirm_chemical_assumptions:StrictBool

def router(path):
    r=APIRouter(prefix='/api/v1/research')
    @r.post('/equivalence-audit/{sid}/{rev}')
    def calculate(sid:str,rev:int,b:Request):
        if not b.synthetic:raise HTTPException(422,'Nur künstliche Daten')
        with connection(path) as db:
            workspace(db,sid);payload=revision(db,sid,rev)['payload'];catalog={p['id']:dict(p)|{'source':json.loads(p['source'])} for p in db.execute('SELECT p.*,i.chemical_form FROM product p JOIN ingredient i ON i.id=p.ingredient_id')}
        try:return audit(payload,b.variant,catalog)|{'context':{'workspace_id':sid,'revision':rev,'variant':b.variant}}
        except (ValueError,KeyError,TypeError) as e:raise HTTPException(422,str(e)) from e
    @r.post('/equivalence-systemic-runs/{sid}/{rev}',status_code=201)
    def couple(sid:str,rev:int,b:CouplingRequest):
        if not b.confirm_chemical_assumptions:raise HTTPException(422,'Chemische Modellannahmen ausdrücklich bestätigen')
        if not b.synthetic: raise HTTPException(422,'Nur künstliche Daten')
        try:
            with connection(path) as db:
                db.execute('BEGIN')
                evidence,was_current,signature=optimizer_model_inputs(db,sid,rev,b.variant)
        except (ValueError,KeyError,TypeError) as e:
            raise HTTPException(422,str(e)) from e
        drug=evidence['ingredient'];events=[Event(hour=float(d['hour']),amount=d['model_event_ug'],ingredient=drug) for d in evidence['days'] if d['molar_input_umol']>0]
        # Fixed reference physiology, no health-record covariates, no optimization on predicted labs.
        try: result=run_events(SystemicRequest(synthetic=True,scenario='baseline',duration=168,workspace_id=sid,revision=rev),events)
        except (ValueError,OverflowError) as e:raise HTTPException(422,str(e)) from e
        if abs(result['inputs_free_hormone_umol'][drug]-evidence['molar_weekly_umol'])>1e-10:raise HTTPException(422,'Eingangsmenge nicht bilanziert')
        result['model']=PLAN_MODEL;result['assumptions']={'synthetic':True,'workspace_id':sid,'revision':rev,'variant':b.variant,'duration':168,'source_type':'saved_optimizer_chemical_test','confirm_chemical_assumptions':True};result['chemical_audit']=evidence
        result['limitations']=[v for v in result['limitations'] if 'Salz-/Base' not in v]+['Nur künstlicher Plan, feste unskalierte Referenzphysiologie; keine persönlichen Blutwertprognosen','1:1 Stoffmengenrechnung aus nominalen Salzstärken; keine produktspezifische PK oder Bioäquivalenz','Ereignis-µg verwenden die gerundete Modell-Molmasse; chemische Masse ist separat dokumentiert','Keine Änderung der Gesundheitsakte oder des Tablettenplans']
        rid=str(uuid4())
        with connection(path) as db:
            db.execute('BEGIN IMMEDIATE')
            try:
                _,_,latest_signature=optimizer_model_inputs(db,sid,rev,b.variant,require_current=was_current)
            except (ValueError,KeyError,TypeError,HTTPException) as e:
                if isinstance(e,HTTPException) and e.status_code not in (404,409,422): raise
                raise HTTPException(409,'Modellvoraussetzungen während Berechnung geändert – erneut prüfen') from e
            if latest_signature!=signature:
                raise HTTPException(409,'Modellvoraussetzungen während Berechnung geändert – erneut prüfen')
            db.execute('INSERT INTO research_run VALUES (?,?,?,?)',(rid,PLAN_MODEL,json.dumps({'result':result},allow_nan=False),now()))
        return {'id':rid,'result':result}
    @r.get('/equivalence-systemic-runs/{sid}/{rev}')
    def listing(sid:str,rev:int):
        with connection(path) as db:
            workspace(db,sid);revision(db,sid,rev)
            return [dict(x) for x in db.execute("SELECT id,created_at FROM research_run WHERE model=? AND json_extract(payload,'$.result.assumptions.workspace_id')=? AND json_extract(payload,'$.result.assumptions.revision')=? ORDER BY created_at,id",(PLAN_MODEL,sid,rev))]
    return r
