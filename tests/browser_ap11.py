"""Chromium smoke test for isolated artificial planning; no real records."""
import os, subprocess, sys, tempfile, time, urllib.request, shutil
from playwright.sync_api import sync_playwright, expect
with tempfile.TemporaryDirectory() as tmp:
    env={**os.environ,'TURTLEWATCH_DB':tmp+'/test.sqlite3'}
    p=subprocess.Popen([sys.executable,'-m','uvicorn','turtlewatch.main:app','--host','127.0.0.1','--port','18765'],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        url='http://127.0.0.1:18765'
        for i in range(100):
            try: urllib.request.urlopen(url,timeout=.2).close();break
            except OSError: time.sleep(.1)
        else: raise RuntimeError('Server unavailable')
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
            page=browser.new_page(viewport={'width':390,'height':844}); errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(url)
            status=page.request.get(url+'/api/v1/status')
            schema=page.request.get(url+'/api/v1/schema')
            assert status.ok and schema.ok
            version=status.json()['version']
            assert version and schema.json()['info']['version']==version
            expect(page.locator('#version')).to_have_text('Version '+version)
            r=page.request.post(url+'/api/v1/health/records',data={'synthetic':True,'label':'TEST-BROWSER'}).json()
            s=page.request.post(url+'/api/v1/health/simulations',data={'synthetic':True,'label':'TEST-BROWSER-SIM','baseline_id':r['id']}).json()
            page.locator('[data-page=planning]').click();expect(page.locator('#pl-scope')).to_have_value(s['id'])
            page.locator('#pl-product').select_option('henning50');page.locator('#pl-parts').fill('1');page.locator('#pl-at').fill('2026-12-14T08:00:00+01:00');page.locator('#pl-unlock').check();page.locator('#pl-add').click()
            page.locator('#pl-kind').select_option('coffee');page.locator('#pl-at').fill('2026-12-14T08:30:00+01:00');page.locator('#pl-add').click()
            page.locator('#pl-check').click();expect(page.locator('#pl-result')).to_contain_text('Leitlinienabstand')
            page.locator('#pl-times').fill('2026-12-14T07:00:00+01:00\n2026-12-14T08:00:00+01:00');page.locator('#pl-search').click();expect(page.locator('#pl-alternatives button')).to_have_count(1);page.locator('#pl-alternatives button').click();expect(page.locator('#pl-events')).to_contain_text('07:00:00')
            page.locator('#pl-save').click();expect(page.locator('#pl-result')).to_contain_text('"revision": 1');page.locator('#pl-history').click();expect(page.locator('#pl-versions button')).to_have_count(1)
            expect(page.locator('#pl-review-panel')).to_be_visible();page.locator('#pl-review-panel summary').click()
            page.locator('#pl-review-decision').select_option('rejected');page.locator('#pl-review-source').fill('TEST-browser-review');page.locator('#pl-review-date').fill('2026-12-14');page.locator('#pl-review-reason').fill('Künstlicher Browser-Test')
            page.locator('#pl-review-save').click();expect(page.locator('#pl-review-status')).to_contain_text('Abgelehnt (Test)');expect(page.locator('#pl-review-status')).to_contain_text('keine medizinische Freigabe')
            page.locator('#pl-review-history').click();expect(page.locator('#pl-review-history-results')).to_contain_text('Gespeichert in Revision 2')
            page.locator('#pl-history').click();expect(page.locator('#pl-versions button')).to_have_count(2)
            page.locator('#pl-new').click();page.locator('#pl-kind').select_option('medication');page.locator('#pl-at').fill('2026-12-14T08:00:00+01:00');page.locator('#pl-add').click();page.locator('#sim-toggle').check();page.locator('[data-page=planning]').click();page.locator('#pl-confirm').check();page.locator('#pl-model').click();expect(page.locator('#pl-result')).to_contain_text('max_balance_error_umol',timeout=20000)
            for width in [320,390,1280]:
                page.set_viewport_size({'width':width,'height':800});assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),width
            assert not errors,errors
            print('PASS planning evaluate, time alternatives, revision persistence, model run, viewport widths 320/390/1280, no uncaught JS errors')
            browser.close()
    finally: p.terminate();p.wait(timeout=10)
