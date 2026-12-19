"""Run with QA_BROWSER=<Chromium executable> QA_URL=http://127.0.0.1:8000 python tests/browser.py."""
import os,hashlib,json,io
from PIL import Image,ImageChops
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent
manifest=json.loads((root/'asset-fingerprints.json').read_text())
for asset,digest in manifest.items():assert hashlib.sha256((root/'assets'/asset).read_bytes()).hexdigest()==digest
url=os.environ.get('QA_URL','http://127.0.0.1:8000')
paths=('purl','sprig','nuzzle','pip','mallow')
with sync_playwright() as p:
 br=p.chromium.launch(executable_path=os.environ.get('QA_BROWSER'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h in ((390,844),(1440,900)):
  c=br.new_context(viewport={'width':w,'height':h},is_mobile=w<600,has_touch=w<600)
  c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else r.abort())
  page=c.new_page(); err=[]; page.on('pageerror',lambda e:err.append(str(e)))
  misses=[]; page.on('response',lambda r:misses.append(r.url) if r.status>=400 else None)
  page.goto(url+'/',wait_until='networkidle')
  assert page.get_by_role('button',name='Mallow — Wink').count()==1
  assert page.evaluate("document.documentElement.scrollWidth===innerWidth")
  for slug in paths:
   page.goto(f'{url}/demo/{slug}.html',wait_until='networkidle')
   actor=page.locator('.actor'); t=actor.locator('.target')
   assert actor.count()==1
   assert page.locator('svg image').count()>0
   assert page.locator('svg image').first.evaluate("(e)=>e.href.baseVal.startsWith(location.origin+'/assets/')")
   assert page.evaluate("document.documentElement.scrollWidth===innerWidth")
   box=t.bounding_box(); assert box and box['width']>=44 and box['height']>=44,(w,slug,box)
   # Pointer and keyboard activates a per-character animation and returns to rest.
   if w<600:t.tap(position={'x':box['width']/2,'y':box['height']/2})
   else:t.click(position={'x':box['width']/2,'y':box['height']/2})
   assert actor.get_attribute('data-playing') is not None,(w,slug)
   page.wait_for_function("!document.querySelector('#showcase > div').shadowRoot.querySelector('.actor').hasAttribute('data-playing')")
   actor.press('Enter');assert actor.get_attribute('data-playing') is not None
   page.wait_for_function("!document.querySelector('#showcase > div').shadowRoot.querySelector('.actor').hasAttribute('data-playing')")
   if w>=600:
    old=page.locator('.position').get_attribute('transform')
    x,y=box['x']+box['width']/2,box['y']+box['height']/2
    page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+25,y+12,steps=4);page.mouse.up()
    assert page.locator('.position').get_attribute('transform')!=old,(slug,old)
    page.get_by_role('button',name='Reset position').click()
    assert page.locator('.position').get_attribute('transform')=='translate(0 0) rotate(0)'
   if w>=600:
    visible=page.locator('#showcase')
    before=Image.open(io.BytesIO(visible.screenshot(animations='disabled'))).convert('RGB')
    range_hue=page.locator('#hue')
    range_hue.fill('120')
    after=Image.open(io.BytesIO(visible.screenshot(animations='disabled'))).convert('RGB')
    diff=ImageChops.difference(before,after)
    changed=sum(max(px)>20 for px in diff.getdata())
    assert changed>800,(slug,changed)
    assert page.locator('svg image').first.evaluate("(e)=>getComputedStyle(e).filter.includes('hue-rotate(120deg)')")
    assert page.locator('.pupil').first.evaluate("(e)=>getComputedStyle(e).filter")== 'none'
    page.get_by_role('button',name='Reset colours').click()
    assert range_hue.input_value()=='0'
    print(slug,'recoloured pixels',changed,flush=True)
   print(w,slug,'PASS',flush=True)
  assert not err and not misses,(err,misses)
  c.close()
 reduced=br.new_context(reduced_motion='reduce')
 p=reduced.new_page();p.goto(url+'/demo/pip.html',wait_until='networkidle'); actor=p.locator('.actor')
 actor.press('Enter')
 assert actor.get_attribute('data-playing') is None
 assert p.locator('.lid').first.evaluate("(e)=>getComputedStyle(e).animationName")=='none'
 print('Reduced motion PASS')
 reduced.close()
