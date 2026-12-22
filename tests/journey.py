import datetime,os,json,pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME','/tmp/chromium'),args=['--no-sandbox','--disable-gpu','--no-zygote','--single-process','--disable-dev-shm-usage'])
 c=b.new_context(viewport={'width':1280,'height':900})
 a=c.new_page(); a.set_default_timeout(3500);errors=[];a.on('pageerror',lambda e:errors.append(str(e)))
 a.goto('http://127.0.0.1:8013/one-more/')
 def btn(n):return a.get_by_role('button',name=n,exact=True)
 def click(n):btn(n).click()
 def fill(n,s):a.get_by_label(n,exact=True).fill(s)
 def fit():assert a.evaluate('document.documentElement.scrollWidth <= innerWidth'),a.inner_text('body')[:200]
 a.screenshot(path='today2.png')
 click('Mood 3');click('Energy 1');click('Motivation 2')
 a.get_by_label('Start with minimums').check()
 a.locator('.block summary').first.click();fill('Morning objective','Learn TVM');fill('Morning review and next step','Check answers')
 a.locator('.start').first.click()
 assert btn('Log minimum · 10 min').is_visible()
 fill('Actual focus (min)','8');fill('Output (exercises)','3')
 a.locator('dialog summary').click();a.locator('dialog [name=minutes]').fill('4');click('Log distraction');click('Log minimum · 10 min')
 click('Journal');fill('What triggered a strong reaction?','Hard problem');fill('What belief held you back?','Too complex');fill('What else could be true?','I can practise')
 fill('My next step','Ask for feedback');a.get_by_label('I took a step today').check();fill('What went well?','Practice');fill('First action tomorrow','Revisit')
 click('Weekly');fill('What should stay?','Morning study');fill('Next week’s priority','Study cash flows')
 click('People');fill('Person or group','Study group');fill('What did you do?','Shared notes');a.get_by_label('Kind').select_option('Service');fill('Follow up on (optional)','2032-12-31');click('Save interaction');click('Finish follow-up with Study group')
 click('Progress');assert '8m' in a.inner_text('.trends');assert '3 exercises' in a.inner_text('.trends');assert '4 minutes lost' in a.inner_text('.trends')
 a.get_by_role('combobox',name='Period').select_option('0');assert a.locator('.heat button').count()==datetime.date.today().day;a.get_by_role('combobox',name='Period').select_option('84');a.get_by_role('combobox',name='Activity').select_option('1');assert '0 minutes lost' in a.inner_text('.trends')
 a.get_by_role('combobox',name='Activity').select_option('0');a.locator('.heat button').last.click();fit()
 click('Settings');a.get_by_label('Theme').select_option('Forest');assert a.locator('body').get_attribute('data-theme')=='Forest'
 a.get_by_label('Theme').select_option('Midnight');a.get_by_label('Compact layout').check();a.get_by_label('Reduce motion').check()
 with a.expect_download() as dl:a.click('#export')
 data=json.loads(pathlib.Path(dl.value.path()).read_text())
 assert next(iter(data['journal'].values()))['people'][0]['done']
 assert next(iter(data['reviews'].values()))['keep']=='Morning study'
 a.on('dialog',lambda d:d.accept())
 bad={**data,'theme':'bogus'}
 def upload(x):a.set_input_files('#restore',{'name':'test.json','mimeType':'application/json','buffer':json.dumps(x).encode()})
 upload(bad);a.wait_for_timeout(200);assert a.locator('dialog').is_visible()
 a.get_by_label('Theme').select_option('Sunrise')
 with a.expect_navigation():upload(data)
 assert a.locator('body').get_attribute('data-theme')=='Midnight'
 a.evaluate('navigator.serviceWorker.ready');c.set_offline(True);a.reload()
 assert btn('Energy 1').get_attribute('aria-pressed')=='true'
 for width in [375,768,1024]:
  a.set_viewport_size({'width':width,'height':860})
  for page in ['Today','Routines','Purpose','Progress','Journal']:
   click(page);fit()
   if width==375 and page in ['Today','Progress','Journal']:a.screenshot(path=page+'2.png')
 assert a.get_by_label('My next step').input_value()=='Ask for feedback'
 assert not errors,errors
 print('PASS: mood, minimums, mini-days, distractions, output, journal, weekly, service, filters, themes, invalid import, offline restore and widths')
