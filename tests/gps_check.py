"""Rides a whole metro trip with simulated GPS: permission, stop countdown, change, arrival, wrong turn.

    python3 -m http.server 8124 --directory docs &
    python3 tests/gps_check.py
"""
import asyncio,json
from playwright.async_api import async_playwright
N=json.load(open('docs/network.json'));U='http://127.0.0.1:8124/'
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    d=dict(p.devices['Pixel 7']);d.pop('default_browser_type',None)
    async def ctx(perm):
      c=await b.new_context(**d,geolocation={'latitude':22.4640,'longitude':88.3790,'accuracy':20},permissions=['geolocation'] if perm else [])
      for u in('https://tiles.openfreemap.org/**','https://fonts.g*/**','https://routing*/**'):await c.route(u,lambda r:r.abort())
      await c.add_init_script("window.__b=[];const _q=navigator.permissions.query.bind(navigator.permissions);navigator.permissions.query=async d=>{const r=await _q(d);return d.name==='geolocation'&&r.state==='denied'?{state:'prompt'}:r};navigator.vibrate=p=>{__b.push(p);return true}")
      g=await c.new_page();g.on('pageerror',lambda e:print('ERR',e));await g.goto(U,wait_until='domcontentloaded');await g.wait_for_selector('.opt');await g.wait_for_timeout(500);return c,g
    c,g=await ctx(False);print('first visit card:',(await g.inner_text('#gps')).replace('\n',' | '));await g.screenshot(path='/tmp/g1.png')
    await c.grant_permissions(['geolocation']);await g.click('[data-g=yes]');await g.wait_for_timeout(900);print('allowed:',await g.input_value('#from'),'card hidden',await g.is_hidden('#gps'))
    await g.fill('#to','Salt Lake Sector V');await g.press('#to','Enter');await g.wait_for_timeout(400);print((await g.inner_text('.steps')).replace('\n',' ')[:260]);await g.click('[data-x=start]');await g.wait_for_timeout(700)
    seen=[]
    async def at(la,lo,w=350):
      await c.set_geolocation({'latitude':la,'longitude':lo,'accuracy':15});await g.wait_for_timeout(w);t=(await g.inner_text('#guide')).replace('\n',' | ')
      if not seen or seen[-1]!=t:seen.append(t);print('  ',t)
    R=[i for i,r in enumerate(N['routes']) if r[0].startswith(('Blue','Green'))]
    def leg(a,b):
      for p_ in N['pats']:
        if p_[0] in R:
          n=[N['stops'][x][0] for x in p_[1]]
          if a in n and b in n and n.index(a)<n.index(b):return [N['stops'][x] for x in p_[1][n.index(a):n.index(b)+1]]
    for a,b_ in(('Kavi Nazrul','Esplanade'),('Esplanade','Salt Lake Sector V')):
      L=leg(a,b_)
      for x,y in zip(L,L[1:]+[None]):
        await at(x[1],x[2])
        if y:await at((x[1]+y[1])/2,(x[2]+y[2])/2)
        if x[0]=='Rabindra Sadan':await g.wait_for_timeout(900);await g.screenshot(path='/tmp/g2.png')
        if y is L[-1]:await g.screenshot(path='/tmp/g3.png')
    print('buzzed',await g.evaluate('__b.length'));await g.click('[data-go=end]');print('ended',await g.is_hidden('#guide'));await g.fill('#from','Garia');await g.press('#from','Enter');await g.fill('#to','Howrah');await g.press('#to','Enter');await g.wait_for_timeout(300);await g.click('[data-x=start]');await at(22.6540,88.4760,900);await g.click('[data-go=again]');await g.wait_for_timeout(900);print('replanned:',await g.input_value('#from'),'>',await g.input_value('#to'),(await g.inner_text('#guide')).replace(chr(10),' '));await c.close()
    c,g=await ctx(False);await g.click('[data-g=no]');await g.reload();await g.wait_for_selector('.opt');await g.wait_for_timeout(500);print('declined, not asked again:',await g.is_hidden('#gps'));await g.click('#loc');await g.wait_for_timeout(800);print('blocked:',(await g.inner_text('#pop')).replace('\n',' '))
    await b.close()
asyncio.run(main())
