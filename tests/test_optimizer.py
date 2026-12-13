import itertools
from fractions import Fraction
import pytest
from fastapi.testclient import TestClient
from turtlewatch.main import create_app
from turtlewatch.optimizer import Request, solve

@pytest.fixture
def client(tmp_path):
    with TestClient(create_app(tmp_path/'test.sqlite3')) as c: yield c

def body(**kw):
    return dict(synthetic=True,ingredient_id='t4',choices=[dict(product_id='henning50',denominator=2)],target='175',**kw)

def post(c,b): return c.post('/api/v1/optimizer/solve',json=b)

def test_exact(client):
    r=post(client,body()).json(); assert r['clinical_ready'] is False; assert r['variants'][0]['weekly']=='175'; assert all(d['nominal']=='25' for d in r['variants'][0]['days']); assert not r['medical_pause_rules']

def test_independent_brute_force(client):
    # Independently enumerate all 3^7 schedules with at most one part/day, two products.
    b=body(allow_zero_days=True,max_parts_per_day=1);b['choices'].append(dict(product_id='henning100',denominator=2)); b['target']='137'
    r=post(client,b).json(); scores=[]
    for days in itertools.product((0,25,50),repeat=7):
        n=days.count(25); m=days.count(50); opened=(n+1)//2+(m+1)//2
        score=sum(abs(Fraction(d)-Fraction(137,7)) for d in days)+opened+(n%2+m%2)+opened+days.count(0)+opened
        scores.append((abs(sum(days)-137),score))
    best=min(scores); v=r['variants'][0]; assert abs(Fraction(v['deviation']))==best[0]; assert float(best[1])==pytest.approx(v['secondary_score'])

def test_stock_and_loose(client):
    b=body(enforce_stock=True);b['choices'][0].update(whole_stock=3,loose_stock=1)
    v=post(client,b).json()['variants'][0]; i=v['inventory'][0]; assert i['whole_opened']==3 and i['loose_remaining']==0 and i['whole_shortage']==0

def test_no_solution(client):
    r=post(client,body(enforce_stock=True)).json(); assert r['status']=='infeasible' and r['variants']==[]

def test_zero(client):
    b=body();b['target']='0';v=post(client,b).json()['variants'][0];assert v['weekly']=='0' and v['relative_percent'] is None

def test_day_week(client):
    b=body(period='day');b['target']='25';assert post(client,b).json()['weekly_target']=='175'

def test_hypothetical(client):
    b=body();b['choices'][0]['denominator']=4;assert post(client,b).status_code==422;b['hypothetical']=True;r=post(client,b).json();assert r['hypothetical'] and not r['clinical_ready']

@pytest.mark.parametrize('change',[{'synthetic':False},{'ingredient_id':'t3'},{'target':'-1'},{'target':'NaN'},{'max_parts_per_day':0},{'weights':[1,1,1,1,1,99]}])
def test_invalid(client,change):
    b=body();b.update(change);assert post(client,b).status_code==422

def test_no_mutation(client):
    before=client.get('/api/v1/health/records').json();post(client,body());assert client.get('/api/v1/health/records').json()==before

def test_ui_asset(client):
    assert 'opt-ingredient' in client.get('/').text;assert client.get('/static/optimizer.js').status_code==200

def test_conditioned_solver_against_independent_enumeration():
    # Artificial constraint matrix, deliberately not a medication recommendation.
    catalog={'a':{'ingredient_id':'t4','unit':'µg','strength':10,'split_denominator':1,'source':{'status':'manufacturer_supported'}},'b':{'ingredient_id':'t4','unit':'µg','strength':20,'split_denominator':1,'source':{'status':'manufacturer_supported'}}}
    req=Request(synthetic=True,ingredient_id='t4',choices=[{'product_id':'a','denominator':1},{'product_id':'b','denominator':1}],target='100',max_parts_per_day=1,weights=[0]*6)
    penalties=((None,0),(0,1),(0,0),(1,0),(0,0),(0,None),(0,0))
    expected=[]
    for days in itertools.product((0,1),repeat=7):
        if any(penalties[i][j] is None for i,j in enumerate(days)):continue
        total=sum(10*(j+1) for j in days)
        expected.append((sum(penalties[i][j] for i,j in enumerate(days)),abs(total-100)))
    result=solve(req,catalog,day_penalties=penalties)
    v=result['variants'][0]
    actual=tuple(day['parts'].index(1) for day in v['days'])
    assert (sum(penalties[i][j] for i,j in enumerate(actual)),abs(Fraction(v['deviation'])))==min(expected)
    assert not result['clinical_ready']
    blocked=((None,None),)+penalties[1:]
    assert solve(req,catalog,day_penalties=blocked)['variants']==[]


def test_event_budget_before_shortlist_matches_independent_enumeration():
    catalog={key:{'ingredient_id':'t4','unit':'µg','strength':strength,'split_denominator':1,'source':{'status':'manufacturer_supported'}} for key,strength in [('a',10),('b',20)]}
    req=Request(synthetic=True,ingredient_id='t4',choices=[{'product_id':'a','denominator':1},{'product_id':'b','denominator':1}],target='150',max_parts_per_day=2,weights=[0]*6)
    options=[(1,0),(0,1),(2,0),(0,2),(1,1)]
    for budget in (6,7,8):
        expected=min((abs(sum(10*a+20*b for a,b in path)-150),path) for path in itertools.product(options,repeat=7) if sum(bool(a)+bool(b) for a,b in path)<=budget) if budget>=7 else None
        result=solve(req,catalog,max_events=budget)
        if expected is None:
            assert result['variants']==[]
        else:
            v=result['variants'][0]
            assert (abs(Fraction(v['deviation'])),tuple(tuple(d['parts']) for d in v['days']))==expected
            assert all(sum(bool(n) for d in v['days'] for n in d['parts'])<=budget for v in result['variants'])
        assert not result['clinical_ready']
