"""AP-10.6 real Chromium acceptance, only temporary synthetic database."""
import os,subprocess,sys,tempfile,time,urllib.request,shutil
from playwright.sync_api import sync_playwright,expect
with tempfile.TemporaryDirectory() as tmp:
    p=subprocess.Popen([sys.executable,'-m','uvicorn','turtlewatch.main:app','--host','127.0.0.1','--port','18764'],env={**os.environ,'TURTLEWATCH_DB':tmp+'/test.sqlite3'},stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        url='http://127.0.0.1:18764'
        for _ in range(100):
            try:urllib.request.urlopen(url,timeout=.2).close();break
            except OSError:time.sleep(.1)
        else:raise RuntimeError('Server unavailable')
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
            page=browser.new_page(viewport={'width':390,'height':844});page.goto(url)
            page.locator('[data-page=records]').click();page.locator('#create').click();expect(page.locator('#scope-info')).to_contain_text('Bereich:')
            page.locator('#sim-toggle').check();expect(page.locator('#sim-baseline option')).to_have_count(1);page.locator('#sim-create').click();expect(page.locator('#sim-revision')).to_contain_text('Revision 0')
            page.locator('#sys-panel > summary').click();page.locator('#sys-case').select_option('unit_sequence');page.locator('#sys-duration').select_option('24');page.locator('#sys-calc').click();expect(page.locator('#sys-values')).to_contain_text('TSH');expect(page.locator('#sys-chart polyline')).to_have_count(5);expect(page.locator('#sys-distribution polyline')).to_have_count(6)
            page.locator('#pk-panel > summary').click();page.locator('#pk-calc').click();expect(page.locator('#pk-values')).to_contain_text('Modellzeit');page.locator('#sys-play').click();page.wait_for_timeout(500);page.locator('#sys-pause').click();expect(page.locator('#shared-clock-value')).to_contain_text('Gemeinsame Modellzeit');page.locator('#sys-stop').click();expect(page.locator('#pk-values')).to_contain_text('Modellzeit 0.00 h')
            page.locator('#sys-save').click();expect(page.locator('#sys-saved option')).to_have_count(1);page.locator('#sys-load').click();expect(page.locator('#sys-values')).to_contain_text('TSH');page.locator('#sim-toggle').uncheck();expect(page.locator('#sim-edit')).to_be_hidden()
            browser.close();print('PASS AP106 browser')
    finally:p.terminate();p.wait(timeout=10)
