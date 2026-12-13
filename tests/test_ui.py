from fastapi.testclient import TestClient
from turtlewatch.main import create_app, VERSION

def test_ui_assets(tmp_path):
    with TestClient(create_app(tmp_path/'synthetic.sqlite3')) as c:
        html=c.get('/').text
        for name in ['overview','records','simulations','settings','controls']:
            assert f'data-page="{name}"' in html
        assert 'Nur künstliche Testdaten' in html
        assert 'id="sim-reload"' in html
        assert 'id="sim-live-planning"' in html
        assert 'id="pl-live-simulator"' in html
        for control in ('sim-import-planning','sim-import-details','pl-import-simulator','pl-import-details'):
            assert f'id="{control}"' in html
        for control in ('sim-backup-status','sim-backup-load','sim-backup-discard','sim-backup-rebase','sim-rebase-conflicts','pl-backup-status','pl-backup-load','pl-backup-discard','pl-backup-rebase','pl-rebase-conflicts','pk-auto','tl-auto-events','pl-preview','pl-preview-auto','pl-model-status'):
            assert f'id="{control}"' in html
        for control in ('pl-review-panel','pl-review-decision','pl-review-source','pl-review-date','pl-review-reason','pl-review-save','pl-review-history'):
            assert f'id="{control}"' in html
        assert 'keine tatsächliche ärztliche bestätigung' in html.lower()
        for name in ['app.js','controls.js','state.js','style.css','draft_backup.js','draft_merge.js','model_dependencies.js','language.js']:
            assert c.get('/static/'+name).status_code==200
        assert c.get('/api/v1/status').json()['version'] == VERSION
        assert c.get('/api/v1/schema').json()['info']['version'] == VERSION


def test_global_language_bindings(tmp_path):
    import re
    with TestClient(create_app(tmp_path/'synthetic.sqlite3')) as c:
        html=c.get('/').text
        keys=re.findall(r'data-tw-explanation="([^"]+)"',html)
        assert len(keys)==len(set(keys))==17
        assert set(keys)=={'settings','overview','health','controls','medications','optimizer','knowledge','sandbox','research','planning','simthyr','systemic','absorption','timeline','calibration','reference','chemical'}
        assert 'id="pl-findings"' in html
        assert 'id="pl-import-medication-plans"' in html
        assert c.get('/static/language.js').status_code==200
        assert c.get('/api/v1/status').json()['clinical_ready'] is False
