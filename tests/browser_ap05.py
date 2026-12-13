"""Real Chromium smoke tests; temporary synthetic database only."""
import os, subprocess, sys, tempfile, time, urllib.request, shutil
from playwright.sync_api import sync_playwright, expect
with tempfile.TemporaryDirectory() as tmp:
    env={**os.environ,'TURTLEWATCH_DB':tmp+'/test.sqlite3'}
    p=subprocess.Popen([sys.executable,'-m','uvicorn','turtlewatch.main:app','--host','127.0.0.1','--port','18764'],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        url='http://127.0.0.1:18764'
        for i in range(100):
            try:
                urllib.request.urlopen(url,timeout=.2).close();break
            except OSError:time.sleep(.1)
        else: raise RuntimeError('Server unavailable')
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
            page=browser.new_page(viewport={'width':390,'height':844}); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(url)
            status=page.request.get(url+'/api/v1/status')
            schema=page.request.get(url+'/api/v1/schema')
            assert status.ok and schema.ok
            version=status.json()['version']
            assert version and schema.json()['info']['version']==version
            expect(page.locator('#version')).to_have_text('Version '+version)
            page.locator('[data-page=settings]').click();page.locator('#level').select_option('3');page.locator('#save').click();expect(page.locator('#message')).to_have_text('Einstellungen gespeichert.');page.reload();page.locator('[data-page=settings]').click();expect(page.locator('#level')).to_have_value('3');print('PASS settings persistence')
            page.locator('[data-page=records]').click();page.locator('#create').click();expect(page.locator('#scope-info')).to_contain_text('Bereich:');page.locator('#sample').click();expect(page.locator('#events')).to_contain_text('2.50 TEST-U');page.locator('summary').first.click();expect(page.locator('#events')).to_contain_text('TEST-UI');print('PASS record, lab, reference, provenance')
            page.locator('[data-page=simulations]').click();page.locator('#create').click();expect(page.locator('#events article')).to_have_count(1);page.locator('#sample').click();expect(page.locator('#events article')).to_have_count(2);page.locator('[data-page=records]').click();expect(page.locator('#events article')).to_have_count(1);print('PASS scenario isolation')
            page.locator('[data-page=controls]').click();page.locator('#demo-value-number').fill('7.3');page.locator('#demo-value-number').press('Tab');expect(page.locator('#demo-value-range')).to_have_value('7.5');expect(page.locator('#derived')).to_have_text('Abhängige Anzeige: 15');page.locator('#demo-value-lock').check();expect(page.locator('#demo-value-number')).to_be_disabled();page.locator('#demo-value-lock').uncheck();page.get_by_role('button',name='Zurücksetzen').click();expect(page.locator('#demo-value-number')).to_have_value('5');print('PASS synchronized control, lock, reset')
            page.locator('[data-page=medications]').click();expect(page.locator('#med-product option')).not_to_have_count(0)
            page.locator('#med-ingredient').select_option('t4');page.locator('#med-product').select_option('henning50');page.locator('#med-units').fill('2');page.locator('#med-entry-state').select_option('stock_add');page.locator('#med-at').fill('2026-01-01T10:00');page.locator('#med-save-entry').click();expect(page.locator('#med-result')).to_contain_text('L-Thyroxin Henning 50: 2')
            page.locator('#med-units').fill('0.5');page.locator('#med-add-part').click();page.locator('#med-product').select_option('henning100');page.locator('#med-add-part').click();page.locator('#med-start').fill('2026-01-01');page.locator('#med-times').fill('08:00');page.locator('#med-save-plan').click();expect(page.locator('#med-result')).to_contain_text('L-Thyroxin Henning 100: 0.5');print('PASS medication dropdowns, combined plan and stock')
            for width in [320,390,1280]:
                page.set_viewport_size({'width':width,'height':800})
                for name in ['overview','records','simulations','settings','controls','medications']:
                    page.locator(f'[data-page={name}]').click();assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),(width,name)
            assert not errors,errors;print('PASS responsive widths and no uncaught JS errors');browser.close()
    finally:p.terminate();p.wait(timeout=10)
