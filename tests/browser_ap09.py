"""Real browser test with isolated synthetic database."""
import os,subprocess,sys,tempfile,time,urllib.request,shutil
from playwright.sync_api import sync_playwright,expect
with tempfile.TemporaryDirectory() as tmp:
 p=subprocess.Popen([sys.executable,'-m','uvicorn','turtlewatch.main:app','--host','127.0.0.1','--port','18764'],env={**os.environ,'TURTLEWATCH_DB':tmp+'/test.sqlite3'},stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
 try:
  url='http://127.0.0.1:18764'
  for _ in range(100):
   try: urllib.request.urlopen(url,timeout=.2).close();break
   except OSError:time.sleep(.1)
  else:raise RuntimeError('Server unavailable')
  with sync_playwright() as pw:
   browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox']);page=browser.new_page(viewport={'width':390,'height':844});page.goto(url)
   page.locator('[data-page=records]').click();page.locator('#create').click();expect(page.locator('#scope-info')).to_contain_text('Bereich:');page.locator('#sample').click();expect(page.locator('#events')).to_contain_text('TEST-ANALYTE')
   page.locator('#sim-toggle').check();expect(page.locator('#sim-baseline option')).to_have_count(1);page.locator('#sim-create').click();expect(page.locator('#sim-labs')).to_contain_text('Original: 2.50');page.locator('#sim-labs input[type=number]').fill('3.5');page.locator('#sim-labs input[type=number]').press('Tab');page.locator('#sim-toggle').uncheck();expect(page.locator('#sim-edit')).to_be_hidden();page.locator('#sim-toggle').check();expect(page.locator('#sim-labs input[type=number]')).to_have_value('3.5');page.locator('#sim-ingredient').select_option('t4');page.locator('#sim-dose').fill('175');page.locator('#sim-dose').press('Tab');expect(page.locator('#sim-quantity')).to_contain_text('175');page.locator('#sim-period').select_option('day');expect(page.locator('#sim-dose')).to_have_value('25');page.locator('#sim-period').select_option('week');expect(page.locator('#sim-dose')).to_have_value('175');expect(page.locator('#sim-result')).to_contain_text('Woche 175');
   page.locator("#tl-panel summary").click();page.locator("#tl-calc").click();expect(page.locator("#tl-values")).to_contain_text("dimensionslos");page.locator("#tl-play").click();page.wait_for_timeout(500);page.locator("#tl-pause").click();page.locator("#tl-stop").click();expect(page.locator("#tl-values")).to_contain_text("Modellzeit 0.00");
   for width in [320,390,1280]:
    page.set_viewport_size({'width':width,'height':800});assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
   browser.close();print('PASS simulator browser')
 finally:p.terminate();p.wait(timeout=10)
