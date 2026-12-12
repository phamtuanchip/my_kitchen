import os, http.server, pathlib, threading
from functools import partial
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parents[1]
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),partial(http.server.SimpleHTTPRequestHandler,directory=root/'assets'))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
def center(p, selector):
    q=p.locator(selector).bounding_box()
    return q['x']+q['width']/2,q['y']+q['height']/2
with sync_playwright() as w:
    b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
    c=b.new_context(viewport={'width':1280,'height':800},has_touch=True,device_scale_factor=1)
    p=c.new_page()
    errors=[]
    p.set_default_timeout(4500)
    p.on('pageerror',lambda err: errors.append(str(err)))
    p.goto(url)
    assert p.locator('#taste').is_disabled()
    assert p.locator('#music').get_attribute('aria-pressed')=='true'
    p.locator('#openbook').click()
    p.wait_for_function('!document.querySelector("#musictrack").paused')
    assert p.locator('.card.locked').count()==20
    p.locator('#closebook').click()
    p.get_by_role('button',name='Đồ ngọt').click()
    bowl,plate=center(p,'#bowl'),center(p,'#plate')
    touch=c.new_cdp_session(p)
    def gesture(a,b):
        for event,point in [('touchStart',a),('touchMove',((3*a[0]+b[0])/4,(3*a[1]+b[1])/4)),('touchMove',b),('touchEnd',None)]:
            touch.send('Input.dispatchTouchEvent',{'type':event,'touchPoints':[] if point is None else [{'x':point[0],'y':point[1]}]})
    gesture(bowl,plate)
    assert p.locator('#served .food').count()==1
    p.locator('#openbook').click()
    assert p.locator('#count').inner_text()=='0/20 món đã nếm'
    p.locator('#closebook').click()
    gesture(center(p,'#served .food'),center(p,'#cat'))
    assert p.locator('#served .food').count()==0
    p.locator('#openbook').click()
    print(p.locator('#count').inner_text(),p.locator('.card:not(.locked)').all_inner_texts())
    assert p.locator('#count').inner_text()=='1/20 món đã nếm' and 'Bánh flan' in p.locator('.card:not(.locked)').inner_text()
    p.locator('#closebook').click()
    p.locator('#audio').click()
    assert p.locator('#audio').get_attribute('aria-pressed')=='false'
    assert p.locator('#music').get_attribute('aria-pressed')=='true'
    p.locator('#music').click()
    assert p.locator('#music').get_attribute('aria-pressed')=='false'
    p.wait_for_function('document.querySelector("#musictrack").paused')
    p.reload()
    assert p.locator('#music').get_attribute('aria-pressed')=='false'
    assert p.locator('#audio').get_attribute('aria-pressed')=='false'
    p.locator('#openbook').click()
    assert p.locator('#count').inner_text()=='1/20 món đã nếm'
    p.locator('#closebook').click()
    for g in ['Trái cây','Đồ ngọt','Món mặn','Đồ uống']:
        p.get_by_role('button',name=g).click()
        assert p.get_by_role('button',name=g).get_attribute('aria-pressed')=='true'
        p.locator('#bowl').tap()
        assert p.locator('#served .food').count()==1
        p.locator('#taste').click()
    assert p.locator('#served .food').count()==0
    p.get_by_role('button',name='Trái cây').click()
    for i in range(6):p.locator('#bowl').tap()
    assert p.locator('#served .food').count()==5
    p.screenshot(path=str(root/'dist'/'Bep-May-Demo-Touch.png'))
    p.set_viewport_size({'width':800,'height':480})
    assert p.locator('footer').bounding_box()['y']+p.locator('footer').bounding_box()['height']<=480
    assert not errors, errors
    print('PASS: drag and drop with touch, feeding, four menus, 20 items, no early collectible, save persistence, mute persistence, plate capacity, tablet layouts 1280x800 and 800x480.')
    b.close()
server.shutdown()
