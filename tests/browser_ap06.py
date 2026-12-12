"""Real browser test with a temporary synthetic database."""
import os, subprocess, sys, tempfile, time, urllib.request, shutil
from playwright.sync_api import sync_playwright, expect
with tempfile.TemporaryDirectory() as tmp:
    p=subprocess.Popen([sys.executable,'-m','uvicorn','turtlewatch.main:app','--host','127.0.0.1','--port','18764'],env={**os.environ,'TURTLEWATCH_DB':tmp+'/test.sqlite3'},stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        url='http://127.0.0.1:18764'
        for _ in range(100):
            try: urllib.request.urlopen(url,timeout=.2).close();break
            except OSError:time.sleep(.1)
        else: raise RuntimeError('Server unavailable')
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox']);page=browser.new_page(viewport={'width':390,'height':844});page.goto(url)
            page.locator('[data-page=optimizer]').click();expect(page.locator('#opt-products fieldset')).to_have_count(2)
            page.locator('#opt-dose-number').fill('175');page.locator('#opt-dose-number').press('Tab');expect(page.locator('#opt-result')).to_contain_text('Woche 175')
            page.locator('#opt-ingredient').select_option('t3');expect(page.locator('#opt-products fieldset')).to_have_count(1)
            page.locator('#opt-hyp').check();page.locator('#opt-products select').select_option('4');expect(page.locator('#opt-result')).to_contain_text('hypothetisch')
            for width in [320,390,1280]:
                page.set_viewport_size({'width':width,'height':800});assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            browser.close();print('PASS optimizer browser')
    finally:p.terminate();p.wait(timeout=10)
