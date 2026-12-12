import json
from pathlib import Path
import pytest
from turtlewatch.personalized_reference import run
from turtlewatch.validation import coverage


def test_configurable_solver():
    a=run('female',.5)
    b=run('female',.5,rtol=2e-11,atol=2e-13,max_step=.25)
    assert a['computed_endpoint']==pytest.approx(b['computed_endpoint'],abs=1e-5)
    assert b['max_balance_error_umol']<1e-9
    assert b['solver_configuration']['max_step_h']==.25
    with pytest.raises(ValueError):run('female',.5,simulation_h=25)


def test_coverage_reproducibility():
    a=coverage([109]);b=coverage([109])
    assert a==b
    assert a['coverage'][0]['total']==1
    assert a['forecast'] is None and not a['clinical_ready']


def test_recorded_diagnostics():
    root=Path(__file__).resolve().parents[1]/'docs'
    a=json.loads((root/'Solververgleich_AP109.json').read_text())
    assert len(a)==9 and max(abs(r['solver_shift_tsh']) for r in a)<1e-4
    b=json.loads((root/'Langzeit_AP109.json').read_text())
    assert len(b)==6 and max(r['max_balance_error_umol'] for r in b)<1e-7
