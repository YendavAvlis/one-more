"""Run from project root with path to v1.3 GitHub Pages archive."""
import os,sys,shutil,tempfile,zipfile,threading,functools
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
with tempfile.TemporaryDirectory() as root,sync_playwright() as pw:
 target=Path(root)/'one-more'
 with zipfile.ZipFile(sys.argv[1]) as old:old.extractall(target)
 # Simulate the previous deployment with an older Last-Modified timestamp.
 for f in target.rglob('*'):
  if f.is_file():os.utime(f,(1609459200,1609459200))
 server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(SimpleHTTPRequestHandler,directory=root))
 threading.Thread(target=server.serve_forever,daemon=True).start()
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME','/tmp/chromium'),args=['--no-sandbox','--disable-gpu','--no-zygote','--single-process','--disable-dev-shm-usage'])
 c=b.new_context();p=c.new_page()
 url=f'http://127.0.0.1:{server.server_port}/one-more/'
 p.goto(url);p.evaluate('navigator.serviceWorker.ready')
 assert not p.get_by_role('button',name='Journal',exact=True).count()
 p.get_by_label('Complete target Finance studies').click()
 p.get_by_label('Daily reflection').fill('Before upgrade')
 p.locator('.start').nth(1).click()
 p.get_by_role('button',name='Start timer').click()
 p.get_by_role('button',name='Pause').click()
 p.wait_for_timeout(200)
 shutil.copytree('dist',target,dirs_exist_ok=True)
 p.evaluate("""async()=>{const reg=await navigator.serviceWorker.ready;await reg.update();if(reg.installing)await new Promise((res,rej)=>{let w=reg.installing;w.onstatechange=()=>{if(w.state==='installed')res();if(w.state==='redundant')rej()}})}""")
 p.close();p=c.new_page();p.goto(url);p.get_by_role('button',name='Journal',exact=True).wait_for(timeout=6000)
 c.set_offline(True);p.reload()
 assert p.get_by_label('Daily reflection').input_value()=='Before upgrade'
 assert p.get_by_label('Undo Finance studies').is_visible()
 p.locator('.start').nth(1).click()
 assert p.get_by_role('button',name='Resume',exact=True).is_visible()
 print('PASS: v1.3 cache to v2.0, saved history, reflection, paused timer and offline reload')
 server.shutdown()
