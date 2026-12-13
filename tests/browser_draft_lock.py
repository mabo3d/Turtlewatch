"""Real same-origin two-tab test of the browser draft lock; artificial data only.
Run from the repository root with Playwright and a supported Chromium installed.
"""
import os
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.request

from playwright.sync_api import sync_playwright

with tempfile.TemporaryDirectory() as tmp:
    env = {**os.environ, 'TURTLEWATCH_DB': tmp + '/test.sqlite3'}
    p = subprocess.Popen(
        [sys.executable, '-m', 'uvicorn', 'turtlewatch.main:app', '--host', '127.0.0.1', '--port', '18766'],
        env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    try:
        url = 'http://127.0.0.1:18766'
        for _ in range(100):
            try:
                urllib.request.urlopen(url, timeout=.2).close()
                break
            except OSError:
                time.sleep(.1)
        else:
            raise RuntimeError('Server unavailable')
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=['--no-sandbox'])
            try:
                context = browser.new_context()
                a, b = context.new_page(), context.new_page()
                for page in (a, b):
                    page.goto(url)
                    assert page.evaluate('isSecureContext && !!navigator.locks'), 'Web Locks unavailable'
                    page.evaluate("async () => { window.twBackup = (await import('/static/draft_backup.js')).draftBackup; }")
                # Hold the production lock, then queue two conflicting first writes.
                a.evaluate("""async () => {
                  window.held = false;
                  window.hold = navigator.locks.request('turtlewatch:test-draft:v1:write', {mode:'exclusive'}, () => new Promise(resolve => {window.release = resolve; window.held = true;}));
                }""")
                a.wait_for_function('window.held === true')
                a.evaluate("""() => {window.pending = twBackup.save('planning',{id:'TEST-BROWSER-LOCK',revision:4},{x:1}).then(()=>({ok:true}),e=>({ok:false,error:e.message}));}""")
                b.evaluate("""() => {window.pending = twBackup.save('planning',{id:'TEST-BROWSER-LOCK',revision:4},{x:2}).then(()=>({ok:true}),e=>({ok:false,error:e.message}));}""")
                # Wait until both requests actually queue before releasing the lock.
                a.wait_for_function("async () => (await navigator.locks.query()).pending.filter(x=>x.name==='turtlewatch:test-draft:v1:write').length===2")
                a.evaluate('() => {window.release();}')
                results = [page.evaluate('() => window.pending') for page in (a, b)]
                assert sum(r['ok'] for r in results) == 1, results
                winner, loser = (a, b) if results[0]['ok'] else (b, a)
                stored = winner.evaluate("() => twBackup.read('planning','TEST-BROWSER-LOCK')")
                assert stored['data']['x'] == (1 if winner == a else 2), stored
                loser.evaluate("() => twBackup.restore('planning',{id:'TEST-BROWSER-LOCK',revision:4})")
                loser.evaluate("() => twBackup.save('planning',{id:'TEST-BROWSER-LOCK',revision:4},{x:3})")
                winner.evaluate("() => twBackup.discardOwned('planning','TEST-BROWSER-LOCK')")
                assert winner.evaluate("() => twBackup.read('planning','TEST-BROWSER-LOCK').data.x") == 3
                loser.evaluate("() => twBackup.discardOwned('planning','TEST-BROWSER-LOCK')")
                assert winner.evaluate("() => twBackup.read('planning','TEST-BROWSER-LOCK')") is None
                print('PASS: actual same-origin Web Locks, competing first writes, stale ownership cleanup, explicit recovery')
            finally:
                browser.close()
    finally:
        p.terminate()
        p.wait(timeout=10)
