"""Run after npm run build. Uses an isolated, disposable browser profile."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = sys.argv[1] if len(sys.argv)>1 else (ROOT/'dist/index.html').as_uri()
out = ROOT/'.checks'
out.mkdir(exist_ok=True)
widths = [(390,844),(1366,768),(360,740),(430,932)]
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(headless=True,executable_path=os.getenv('PLAYWRIGHT_EXE'))
    p = browser.new_page(reduced_motion="reduce")
    p.set_default_timeout(4000)
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.on("requestfailed",lambda r:errors.append((r.url,r.failure)))
    p.goto(URL,wait_until='networkidle')
    def btn(label):
        decoded()
        p.get_by_role('button',name=label,exact=True).click()
    def decoded():
        p.evaluate("Promise.all([...document.images].map(x=>x.decode()))")
    def capture(name):
        decoded()
        p.screenshot(path=out/(name+'.png'),full_page=True)
    btn('玩法说明')
    btn('知道了')
    btn('开启音效')
    btn('关闭音效')
    results=set()
    for route in range(4):
        w,h=widths[route]
        p.set_viewport_size(dict(width=w,height=h))
        for branch in range(4):
            if not results:
                btn('开始人生')
                p.get_by_role('slider',name='体质').press('End')
                assert '少年特长 · 体质' in p.locator('.caption').inner_text()
                btn('恢复均衡')
            else:
                btn('再来一生')
            btn('就这样出生')
            win=branch%2==0
            a=branch//2
            b=branch%2
            steps=[0,0,route,a,0 if win else 1,b]
            ages=[1,7,18,23,35,48]
            if win:
                steps.append(a)
                ages.append(72)
            for i,(age,choice) in enumerate(zip(ages,steps)):
                p.locator('.age b').get_by_text(str(age),exact=True).wait_for()
                decoded()
                if not results and age==18:
                    p.reload(wait_until='networkidle')
                    btn('继续人生')
                    btn('人生足迹')
                    assert p.locator('dialog section').count()==5
                    btn('关闭')
                    btn('回到首页')
                    btn('重新开局')
                    btn('保留进度')
                    btn('继续人生')
                if age in [18,35,72] and branch==0:
                    capture(f'{route}-{age}')
                if p.evaluate("document.documentElement.scrollWidth>innerWidth"):
                    errors.append(f'overflow on {w} {age}')
                ratio=p.locator('.stage').evaluate('(el)=>el.offsetHeight*el.offsetWidth/innerHeight/innerWidth')
                assert ratio>.55, (w,age,ratio)
                assert p.locator('.choice').last.bounding_box()['y']+p.locator('.choice').last.bounding_box()['height']<=h+1,(w,h,age)
                p.wait_for_timeout(235)
                p.locator('.choice').nth(choice).click()
                p.locator('.passage').wait_for()
                decoded()
                if not results and age==1:
                    p.locator('.flow button').first.click()
                    progress=p.locator('.meter i').get_attribute('style')
                    p.wait_for_timeout(330)
                    assert p.locator('.meter i').get_attribute('style')==progress
                    p.locator('.flow button').first.click()
                    p.locator('.age b').get_by_text('3',exact=True).wait_for(timeout=12000)
                    decoded()
                    p.reload(wait_until='networkidle')
                    btn('继续人生')
                    assert p.locator('.age b').inner_text()=='3'
                    btn('人生足迹')
                    assert p.locator('dialog section').count()==2
                    btn('关闭')
                if branch==0 and age==18:
                    capture(f'{route}-scene')
                if branch==0 and age==35:
                    p.locator('.flow button').nth(1).click()
                    p.locator('.age b').get_by_text('39',exact=True).wait_for()
                    decoded()
                p.locator('.jump').click()
            p.locator('.ending').wait_for()
            decoded()
            results.add(p.locator('.ending h2').inner_text())
            assert len(results)==route*4+branch+1
            assert ('九十二岁' in p.locator('.ending').inner_text())==win
            if branch==0:
                capture(f'{route}-finish')
            print(route,branch,len(steps),p.locator('.ending h2').inner_text(),flush=True)
    p.reload(wait_until='networkidle')
    btn('结局图鉴 16 / 16')
    decoded()
    assert p.locator('button.entry').count()==16
    p.locator('button.entry').first.click()
    assert p.locator('dialog section').count()==16
    btn('‹ 图鉴')
    btn('关闭')
    assert not errors, errors
    print('All 16 endings in the browser, save, resume, diary & collection OK')
    browser.close()
