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
    p.evaluate('''() => {
      const raw=audio; window.fxEvents=[];
      audio=(key)=>{ window.fxEvents.push(key); raw(key); };
    }''')
    assert p.locator('#taste').is_disabled()
    assert p.locator('#music').get_attribute('aria-pressed')=='true'
    p.locator('#openbook').click()
    p.wait_for_function('!document.querySelector("#musictrack").paused')
    assert p.locator('.card.locked').count()==20
    p.locator('#closebook').click()
    p.get_by_role('button',name='Đồ ngọt').click()
    bowl,plate=center(p,'#bowl'),center(p,'#plate')
    touch=c.new_cdp_session(p)
    def route(*points):
        for event,point in [('touchStart',points[0]),*[('touchMove',pt) for pt in points[1:]],('touchEnd',None)]:
            touch.send('Input.dispatchTouchEvent',{'type':event,'touchPoints':[] if point is None else [{'x':point[0],'y':point[1]}]})
    def gesture(a,b):
        route(a,((3*a[0]+b[0])/4,(3*a[1]+b[1])/4),b)
    def scoop_to_plate():
        grip,tip=center(p,'#spoon-grip'),center(p,'#spoon-tip')
        d=(grip[0]-tip[0],grip[1]-tip[1])
        route(grip,(bowl[0]+d[0],bowl[1]+d[1]),(plate[0]+d[0],plate[1]+d[1]))
    assert center(p,'#spoon-grip')[0]>center(p,'#spoon-tip')[0]
    p.locator('#bowl').tap()
    gesture(center(p,'#spoon-tip'),plate)
    assert p.locator('#served .food').count()==0
    scoop_to_plate()
    assert p.locator('#served .food').count()==1
    p.locator('#openbook').click()
    assert p.locator('#count').inner_text()=='0/20 món đã nếm'
    p.locator('#closebook').click()
    gesture(center(p,'#served .food'),center(p,'#cat'))
    assert p.locator('#cat').evaluate("c=>c.classList.contains('chew')")
    assert p.locator('#taste').inner_text()=='Mây đang nhai…'
    assert p.locator('#mayvoice').evaluate('a=>a.paused')
    assert p.locator('#served .food').count()==0
    assert p.evaluate("['scoop','dropSoft','soft'].every(k=>window.fxEvents.includes(k))")
    started=p.evaluate('performance.now()')
    clip_count=p.evaluate('Object.values(window.BEP_VOICE).reduce((a,b)=>a+b.length,0)')
    assert clip_count==160
    profiles=p.evaluate('''() => {
      const fruit=Object.fromEntries(data[0].list.map(x=>[x[0],x[3]]));
      return [fruit.xoai,fruit.nho,fruit.dua,FX.mango[0][2],FX.grape[0][2],FX.melon[0][2]];
    }''')
    assert profiles==['mango','grape','melon',670,3170,3940]
    assert p.locator('#taste-food').inner_text()=='🍮'
    p.wait_for_function('!document.querySelector("#mayvoice").paused')
    assert p.evaluate('performance.now()')-started>=1500
    assert p.locator('#voice-caption').inner_text() in p.evaluate('BEP_VOICE.flan.map(c=>c[3])')
    cursor=p.locator('#mayvoice').evaluate('a=>a.currentTime')
    p.wait_for_function('t=>document.querySelector("#mayvoice").currentTime>t+.12',arg=cursor)
    p.locator('#voice').click()
    assert p.locator('#mayvoice').evaluate('a=>a.paused')
    assert p.locator('#voice').get_attribute('aria-pressed')=='false'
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
    assert p.locator('#voice').get_attribute('aria-pressed')=='false'
    p.locator('#openbook').click()
    assert p.locator('#count').inner_text()=='1/20 món đã nếm'
    p.locator('#closebook').click()
    p.locator('#handed').click()
    assert p.locator('#handed').inner_text()=='Tay trái'
    assert center(p,'#spoon-grip')[0]<center(p,'#spoon-tip')[0]
    scoop_to_plate()
    assert p.locator('#served .food').count()==1
    p.locator('#taste').click()
    p.reload()
    assert p.locator('#handed').inner_text()=='Tay trái'
    for g in ['Trái cây','Đồ ngọt','Món mặn','Đồ uống']:
        p.get_by_role('button',name=g).click()
        assert p.get_by_role('button',name=g).get_attribute('aria-pressed')=='true'
        scoop_to_plate()
        assert p.locator('#served .food').count()==1
        if g=='Đồ uống':assert p.locator('#taste').inner_text()=='Uống thử'
        p.locator('#taste').click()
        if g=='Đồ uống':
            assert p.locator('#cat').evaluate("c=>c.classList.contains('sip') && !c.classList.contains('chew')")
            assert p.locator('#taste').inner_text()=='Mây đang uống…'
            assert p.locator('#cat .sip-straw').evaluate("s=>getComputedStyle(s).opacity")=='1'
        p.wait_for_function("!document.querySelector('#cat').classList.contains('chew') && !document.querySelector('#cat').classList.contains('sip')")
    assert p.locator('#served .food').count()==0
    p.get_by_role('button',name='Trái cây').click()
    for i in range(6):scoop_to_plate()
    assert p.locator('#served .food').count()==5
    p.screenshot(path=str(root/'dist'/'Bep-May-Demo-Touch.png'))
    changes=p.evaluate('''() => {
      let clips=Array.from({length:17},()=>pickVoice("nho")[3]);
      return new Set(clips.slice(0,8)).size===8 && new Set(clips.slice(8,16)).size===8
          && clips[7]!==clips[8] && clips[15]!==clips[16];
    }''')
    assert changes
    p.set_viewport_size({'width':800,'height':480})
    assert p.locator('footer').bounding_box()['y']+p.locator('footer').bounding_box()['height']<=480
    assert not errors, errors
    print('PASS: mango/grape/watermelon have separate impact textures, animated bite, scoop/drop cues, separate chewing and sipping animations, voice waits for chew, 160 voice lines, real audio playback, caption, voice mute persistence, no repeated lines within each round, grip-only drag with touch in both orientations, local hand preference, feeding, independent music mute, four menus, 20 items, no early collectible, save persistence, mute persistence, plate capacity, tablet layouts 1280x800 and 800x480.')
    b.close()
server.shutdown()
