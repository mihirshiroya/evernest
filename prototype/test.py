"""Smoke-test the standalone file, including gallery and linked states."""

from playwright.sync_api import sync_playwright
import shutil

def test_app(browser):
    p = browser.new_page(viewport={"width":1320,"height":940})
    p.set_default_timeout(3000)
    errors = []
    p.on('pageerror',lambda error: errors.append(str(error)))
    p.goto('http://127.0.0.1:4173/')
    p.evaluate('document.fonts.ready')
    def click(action,target=None):
        p.locator(f'#phone [data-action="{action}"]').first.click()
        if target:
            p.wait_for_function("name=>current.name===name",arg=target,timeout=2500)
    assert p.locator('#library .menuitem').count()==52
    p.locator('#galleryToggle').click()
    assert p.locator('.thumb').count()==52
    p.locator('.thumb').nth(1).click()
    click('Track','Track')
    click('set:day:2')
    click('set:range:Day')
    assert '5,127' in p.locator('.dayTotal').inner_text()
    click('Mind','Mind')
    click('rotate:1')
    assert p.locator('.carousel .moon').count()==1
    p.locator('#library [data-action="Daily plan"]').click()
    p.wait_for_function("current.name==='Daily plan'")
    click('set:goal:Sleep')
    click('Today','Today')
    assert p.get_by_text('Wind down',exact=True).last.is_visible()
    click('task:1','Activity player')
    click('timer')
    click('finish','Activity complete')
    click('Mind','Mind')
    click('set:mood:1')
    click('mood','Support')
    p.locator('#search input').fill('medicine log')
    p.locator('#library .menuitem').click()
    click('Medicines','Medicines')
    click('taken')
    click('Medicine log','Medicine log')
    assert p.locator('#scroll').get_by_text('Taken').count()==3
    for w,h in [(1320,940),(375,812),(320,670)]:
        p.set_viewport_size({'width':w,'height':h})
        failures=p.evaluate("""()=>{const result=[];for(const item of screens){
        current=item;render();let el=document.querySelector('#scroll');
        if(el.scrollWidth>el.clientWidth+1||!el.querySelector('h1,h2'))result.push(item.name);
        for(const svg of el.querySelectorAll('use'))if(!document.querySelector(svg.getAttribute('href')))result.push(svg.getAttribute('href'))
        }return result}""")
        assert not failures, failures
    p.locator('#menu').click()
    p.locator('[data-action="Expert review"].menuitem').click()
    click('publish','Published')
    assert not errors, errors
    print('52 screens at three sizes and interaction checks passed')
    p.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=shutil.which('chromium'))
        test_app(b)
        b.close()
