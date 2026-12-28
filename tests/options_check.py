"""Sorting, service notices, free-travel notes and spoken alerts.

    python3 -m http.server 8124 --directory docs &
    python3 tests/options_check.py
"""
import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    d=dict(p.devices['Pixel 7']);d.pop('default_browser_type',None)
    c=await b.new_context(**d,geolocation={'latitude':22.4720,'longitude':88.3980,'accuracy':20},permissions=['geolocation'])
    for u in('https://tiles.openfreemap.org/**','https://fonts.g*/**','https://routing*/**'):await c.route(u,lambda r:r.abort())
    await c.add_init_script("window.__sp=[];speechSynthesis.speak=u=>__sp.push(u.lang+': '+u.text)")
    g=await c.new_page();g.on('pageerror',lambda e:print('ERR',e));await g.goto('http://127.0.0.1:8124/',wait_until='domcontentloaded');await g.wait_for_selector('.opt')
    async def trip(a,z):
      await g.fill('#from',a);await g.press('#from','Enter');await g.fill('#to',z);await g.press('#to','Enter');await g.wait_for_timeout(400)
    await trip('Tollygunge','Barasat')
    for k in('best','fast','few','walk','cheap'):
      await g.click(f'[data-sort={k}]');await g.wait_for_timeout(150);t=await g.locator('.opt').evaluate_all("e=>e.map(x=>x.querySelector('.dur').innerText+' '+x.querySelector('.fare').innerText+' ['+x.querySelector('.tag').innerText.split(' · ').slice(1).join(',')+']')");print(k,'|',' ; '.join(t))
    await g.click('[data-sort=best]');await trip('Howrah','Behala');print('women note:','free' in (await g.inner_text('#out')).lower());await g.screenshot(path='/tmp/p14.png',full_page=True)
    await g.select_option('#when','at');await g.select_option('#day','1');await g.fill('#time','07:35');await trip('Kavi Subhash','Beleghata');x=await g.inner_text('#out');i=x.find('Orange');print('orange at 7:35:',x[:60].replace('\n',' '),'...',[l for l in x.split('\n') if 'Shorter' in l][:1])
    await g.select_option('#when','now');await trip('Garia','Howrah');await g.click('[data-x=start]');await g.wait_for_timeout(500);await g.click('[data-go=voice]');await g.wait_for_timeout(300);print('voice',await g.evaluate('__sp'));await g.screenshot(path='/tmp/p14b.png')
    await b.close()
asyncio.run(main())
