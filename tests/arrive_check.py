import asyncio
from playwright.async_api import async_playwright
U='http://127.0.0.1:8124/'
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    c=await b.new_context(viewport={'width':360,'height':800},is_mobile=True,has_touch=True,device_scale_factor=2,service_workers='block',accept_downloads=True,timezone_id='Asia/Kolkata')
    await c.route('https://**',lambda r:r.abort())
    g=await c.new_page(); g.on('pageerror',lambda e:print('ERR',e))
    await g.clock.install(time='2026-12-29T08:00:00+05:30')
    await g.goto(U+'#from=Garia@22.4660,88.3890&to=Salt Lake Sector V@22.5810,88.4290'); await g.wait_for_selector('.opt'); await g.clock.run_for(1500)
    q=lambda:g.evaluate("[...document.querySelectorAll('.opt')].map(o=>o.querySelector('.meta').innerText.replace(/\\n/g,' | '))")
    print('now',await q()); print('btn',(await g.inner_text('[data-x=start]')).replace('\n',' / ')); print('also',await g.evaluate("[...document.querySelectorAll('.also')].map(e=>e.innerText)"))
    await g.locator('.opt.on').screenshot(path='/tmp/by1.png')
    if await g.locator('.also button').count(): await g.locator('.also button').last.click(); print('swapped',await q())
    await g.clock.fast_forward(45*60000); print('45 min on',(await g.locator('.go').inner_text()).replace('\n',' / ')); await g.click('.go'); print('updated',(await q())[0],(await g.inner_text('.go')).replace('\n',' / '))
    await g.select_option('#when','by'); await g.clock.run_for(300); print('default',await g.input_value('#time'),await g.input_value('#day')); await g.fill('#time','10:00'); await g.clock.run_for(500); print('by 10',await q())
    await g.screenshot(path='/tmp/by2.png',full_page=True)
    async with g.expect_download() as d: await g.click('[data-x=cal]')
    f=await (await d.value).path(); print(open(f).read())
    await g.fill('#time','08:55'); await g.clock.run_for(500); print('too late:',(await g.inner_text('#out'))[:160].replace('\n',' '))
    await g.click('#lang'); await g.fill('#time','18:30'); await g.clock.run_for(800); print('bn',(await q())[:1]); await g.screenshot(path='/tmp/by3.png',full_page=True)
    print('overflow',await g.evaluate('document.documentElement.scrollWidth-innerWidth')); await b.close()
asyncio.run(main())
