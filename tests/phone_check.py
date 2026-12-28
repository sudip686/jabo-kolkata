"""Phone-sized checks in Chrome: speed on a slowed processor, tap targets, offline use.

    pip install playwright && playwright install chromium
    python3 -m http.server 8124 --directory docs &
    python3 tests/phone_check.py
"""
import asyncio
from playwright.async_api import async_playwright
U='http://127.0.0.1:8124/'
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for name in('Pixel 7','Galaxy S9+','iPhone 13'):
      d=dict(p.devices[name]);d.pop('default_browser_type',None)
      c=await b.new_context(**d,geolocation={'latitude':22.4990,'longitude':88.3710},permissions=['geolocation'])
      for u in('https://tiles.openfreemap.org/**','https://fonts.g*/**','https://routing*/**'):await c.route(u,lambda r:r.abort())
      g=await c.new_page();er=[];g.on('pageerror',lambda e:er.append(str(e)));s=await c.new_cdp_session(g);await s.send('Emulation.setCPUThrottlingRate',{'rate':6})
      await g.goto(U,wait_until='domcontentloaded');await g.wait_for_selector('.opt',timeout=60000);t=await g.evaluate('performance.now()')
      small=await g.evaluate("""()=>[...document.querySelectorAll('button,a,select,input,summary')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&(r.height<40||r.width<40)&&!e.closest('footer')&&!e.closest('#osm')}).map(e=>(e.innerText||e.id).slice(0,18)+' '+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height)).slice(0,8)""")
      wide=await g.evaluate('document.documentElement.scrollWidth-innerWidth')
      # finger drag on map: frame times
      bx=await g.locator('#map').bounding_box();await g.evaluate("""()=>{window.f=[];let l=performance.now();const k=t=>{f.push(t-l);l=t;f.length<400&&requestAnimationFrame(k)};requestAnimationFrame(k)}""")
      x,y=bx['x']+bx['width']/2,bx['y']+bx['height']/2;T=lambda ty,px:s.send('Input.dispatchTouchEvent',{'type':ty,'touchPoints':[] if ty=='touchEnd' else [{'x':px,'y':y}]})
      await T('touchStart',x)
      for i in range(25):await T('touchMove',x-i*4);await g.wait_for_timeout(16)
      await T('touchEnd',x);fr=sorted(await g.evaluate('f.slice(2)'))
      plan=await g.evaluate("""()=>{const t=performance.now();document.getElementById('swap').click();return performance.now()-t}""")
      off='-'
      if name!='iPhone 13':
        await g.evaluate('navigator.serviceWorker.ready.then(()=>1)');await g.wait_for_timeout(4000);await c.set_offline(True);await g.reload(wait_until='domcontentloaded');await g.wait_for_selector('.opt',timeout=60000)
        await g.fill('#from','Behala');await g.press('#from','Enter');await g.fill('#to','Howrah');await g.press('#to','Enter');await g.wait_for_timeout(600);off=(await g.inner_text('.dur'))
      print(name,'| first answer',round(t),'ms | drag frame median',round(fr[len(fr)//2]),'p95',round(fr[int(len(fr)*.95)]),'ms | replan',round(plan),'ms | overflow',wide,'| offline Behala>Howrah:',off,'| errors',er,'| small targets',small);await c.close()
    await b.close()
asyncio.run(main())
