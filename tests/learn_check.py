"""Near me, then a simulated slow bus ride that corrects the estimates.

    python3 -m http.server 8124 --directory docs &
    python3 tests/learn_check.py
"""
import asyncio,json
from playwright.async_api import async_playwright
N=json.load(open('docs/network.json'));U='http://127.0.0.1:8124/'
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    d=dict(p.devices['Pixel 7']);d.pop('default_browser_type',None)
    c=await b.new_context(**d,geolocation={'latitude':22.5168,'longitude':88.3655,'accuracy':20},permissions=['geolocation'])
    for u in('https://tiles.openfreemap.org/**','https://fonts.g*/**','https://routing*/**'):await c.route(u,lambda r:r.abort())
    await c.add_init_script("const _n=Date.now.bind(Date);window.__o=0;Date.now=()=>_n()+window.__o")
    g=await c.new_page();g.on('pageerror',lambda e:print('ERR',e));await g.goto(U,wait_until='domcontentloaded');await g.wait_for_selector('.opt')
    await g.click('#tabN');await g.wait_for_selector('.nr');await g.wait_for_timeout(900);print((await g.inner_text('#out'))[:420].replace('\n',' '));await g.screenshot(path='/tmp/n1.png')
    await g.click('#tabT');await g.click('#more summary')
    for m in 'mrfta':
      await g.click(f'[data-m={m}]')
    await g.fill('#from','Gariahat');await g.press('#from','Enter');await g.fill('#to','Moulali');await g.press('#to','Enter');await g.wait_for_timeout(400)
    t=await g.inner_text('.opt');print(t[:60].replace('\n',' '));pl=await g.get_attribute('.steps [data-r]','data-r');r=int(pl);print('route',N['routes'][r][0])
    A=lambda n:[i for i,s in enumerate(N['stops']) if s[0].startswith(n)]
    q=next(x for x in N['pats'] if x[0]==r and any(i in x[1] for i in A('Gariahat')) and any(i in x[1] for i in A('Moulali')) and min(x[1].index(i) for i in A('Gariahat') if i in x[1])<min(x[1].index(i) for i in A('Moulali') if i in x[1]))
    i0=min(q[1].index(i) for i in A('Gariahat') if i in q[1]);i1=min(q[1].index(i) for i in A('Moulali') if i in q[1]);print('est',q[2][i1]-q[2][i0],'stops',i1-i0)
    await g.click('[data-x=start]')
    for i in range(i0,i1+1):
      s=N['stops'][q[1][i]];await g.evaluate('__o+=%d'%(60000*(q[2][i]-q[2][max(i0,i-1)])*1.6));await c.set_geolocation({'latitude':s[1],'longitude':s[2]+.00001*i,'accuracy':15});await g.wait_for_timeout(300)
    print((await g.inner_text('#guide')).replace('\n',' '));await g.click('[data-go=end]');await g.wait_for_timeout(300);print((await g.inner_text('#pop')).replace('\n',' '));print(await g.evaluate("localStorage.getItem('jabo.rides')"));await g.screenshot(path='/tmp/n2.png')
    await g.evaluate('__o=0');await g.reload();await g.wait_for_selector('.opt');print('after learning:',(await g.inner_text('.opt'))[:50].replace('\n',' '))
    await b.close()
asyncio.run(main())
