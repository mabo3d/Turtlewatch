"""Browser acceptance, synthetic isolated database."""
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
   browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox']);page=browser.new_page(viewport={'width':390,'height':844});page.goto(url)
   page.locator('[data-page=records]').click();page.locator('#create').click();expect(page.locator('#scope-info')).to_contain_text('Bereich:')
   page.locator('#sim-toggle').check();expect(page.locator('#sim-baseline option')).to_have_count(1);page.locator('#sim-create').click();expect(page.locator('#sim-revision')).to_contain_text('Revision 0')
   page.locator('#st-panel summary').click();page.locator('#st-calc').click();expect(page.locator('#st-values')).to_contain_text('TSH');expect(page.locator('#st-chart polyline')).to_have_count(3)
   page.locator('#st-play').click();page.wait_for_timeout(500);page.locator('#st-pause').click();page.locator('#st-stop').click();expect(page.locator('#st-values')).to_contain_text('Modellzeit 0.00')
   page.locator('#st-save').click();expect(page.locator('#st-saved option')).to_have_count(1);page.locator('#st-load').click();expect(page.locator('#st-values')).to_contain_text('TSH');page.locator('#sim-toggle').uncheck();expect(page.locator('#sim-edit')).to_be_hidden()
   browser.close();print('PASS AP104 browser')
 finally:p.terminate();p.wait(timeout=10)
