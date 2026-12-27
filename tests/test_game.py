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
    c=b.new_context(locale='vi-VN',viewport={'width':1280,'height':800},has_touch=True,device_scale_factor=1)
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
    def scoop_path(slot):
        grip,tip=center(p,'#spoon-grip'),center(p,'#spoon-tip')
        d=(grip[0]-tip[0],grip[1]-tip[1])
        item=center(p,'#foods [data-slot="'+str(slot)+'"]')
        return grip,(item[0]+d[0],max(40,item[1]+d[1]-90)),(item[0]+d[0],item[1]+d[1]),(plate[0]+d[0],plate[1]+d[1])
    def scoop_to_plate(slot=0):
        route(*scoop_path(slot))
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
    assert p.locator('#taste').inner_text()=='Mèo đang nhai…'
    assert p.locator('#mayvoice').evaluate('a=>a.paused')
    assert p.locator('#served .food').count()==0
    assert p.evaluate("['scoop','dropSoft','soft'].every(k=>window.fxEvents.includes(k))")
    started=p.evaluate('performance.now()')
    clip_count=p.evaluate('Object.values(window.BEP_VOICE).reduce((a,b)=>a+b.length,0)')
    assert clip_count==160
    profiles=p.evaluate('''() => {
      const fruit=Object.fromEntries(data[0].list.map(x=>[x[0],x[3]]));
      return [fruit.xoai,fruit.nho,fruit.dua,...["mango","grape","melon"].map(k=>BEP_FX.clips[k][0])];
    }''')
    assert profiles[:3]==['mango','grape','melon'] and len(set(profiles[3:]))==3
    p.wait_for_function('!!fxBuffer && fxBuffer.duration>10')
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
            assert p.locator('#taste').inner_text()=='Mèo đang uống…'
            assert p.locator('#cat .sip-straw').evaluate("s=>getComputedStyle(s).opacity")=='1'
        p.wait_for_function("!document.querySelector('#cat').classList.contains('chew') && !document.querySelector('#cat').classList.contains('sip')")
    assert p.locator('#served .food').count()==0
    p.get_by_role('button',name='Trái cây').click()
    for i in range(6):scoop_to_plate()
    assert p.locator('#served .food').count()==5
    p.screenshot(path=str(root/'dist'/'Bep-May-Demo-Touch.png'))
    changes=p.evaluate('''() => {
      const n=BEP_VOICE.nho.filter(c=>!c[3].includes("Mây")).length;
      let clips=Array.from({length:2*n+1},()=>pickVoice("nho")[3]);
      if(clips.some(s=>s.includes("Mây")))return false;
      return new Set(clips.slice(0,n)).size===n && new Set(clips.slice(n,2*n)).size===n
          && clips[n-1]!==clips[n] && clips[2*n-1]!==clips[2*n];
    }''')
    assert changes
    p.reload()
    p.get_by_role('button',name='Trái cây').click()
    for slot,name in [(1,'dau'),(3,'dua')]:
        points=scoop_path(slot)
        assert p.locator('#foods [data-slot="'+str(slot)+'"]').get_attribute('data-food-id')==name
        touch.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':points[0][0],'y':points[0][1]}]})
        p.evaluate('''() => {
          window.rectReads=0;
          const original=Element.prototype.getBoundingClientRect;
          Element.prototype.getBoundingClientRect=function(){window.rectReads++;return original.call(this)};
          window.restoreRects=()=>{Element.prototype.getBoundingClientRect=original};
        }''')
        for x,y in points[1:3]:
            touch.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y}]})
        p.wait_for_function('document.querySelector("#spoon .food")!=null')
        assert p.locator('#spoon .food').get_attribute('data-food-id')==name
        assert p.evaluate('window.rectReads')==0
        p.evaluate('window.restoreRects()')
        x,y=points[-1]
        touch.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y}]})
        touch.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    assert p.locator('#served [data-food-id]').evaluate_all('items=>items.map(x=>x.dataset.foodId)')==['dau','dua']
    assert p.locator('#foods .picked').count()==0
    # A second input cannot serve or open the book mid-drag, and cancelling clears the scoop.
    pts=scoop_path(0)
    touch.send('Input.dispatchTouchEvent', {'type':'touchStart','touchPoints':[{'x':pts[0][0],'y':pts[0][1]}]})
    p.evaluate("document.querySelector('#taste').click(); document.querySelector('#openbook').click()")
    assert p.locator('#served .food').count()==2
    assert not p.locator('#book').evaluate('d=>d.open')
    p.evaluate("window.dispatchEvent(new Event('blur'))")
    touch.send('Input.dispatchTouchEvent', {'type':'touchCancel','touchPoints':[]})
    assert p.locator('#spoon.dragging, #plate.ready, #foods .picked').count()==0

    # Four batches of five real pointer gestures, exercising distinct food coordinates.
    for group in ['Trái cây','Đồ ngọt','Món mặn','Đồ uống']:
        p.reload()
        p.get_by_role('button',name=group).click()
        for slot in [0,1,2,3,0]:
            expected=p.locator('#foods [data-slot="'+str(slot)+'"]').get_attribute('data-food-id')
            scoop_to_plate(slot)
            assert p.locator('#served .food').last.get_attribute('data-food-id')==expected
        assert p.locator('#served .food').count()==5
    p.reload()
    c.set_offline(True)
    p.locator('#suggest').tap()
    first=p.locator('#foods .suggested').first.get_attribute('data-food-id')
    assert p.locator('#hint').inner_text().startswith('Bạn mèo gợi ý ')
    assert p.locator('#served .food').count()==0
    p.locator('#suggest').tap()
    second=p.locator('#foods .suggested').first.get_attribute('data-food-id')
    assert first!=second
    p.locator('#suggest-pick').tap()
    assert p.locator('#served .food').get_attribute('data-food-id')==second
    assert p.locator('#taste').is_enabled() and p.locator('#cat.chew, #cat.sip').count()==0
    assert p.locator('#suggest-pick').is_hidden()
    p.locator('#suggest').tap()
    p.get_by_role('button',name='Trái cây').tap()
    assert p.locator('#suggest-pick').is_hidden() and p.locator('#foods .suggested').count()==0
    c.set_offline(False)
    p.locator('#openbook').tap()
    assert p.locator('#count').inner_text().endswith('/20 món đã nếm')
    p.locator('#book-favorites').tap()
    assert p.locator('#book-empty').is_visible() and p.locator('#entries .card').count()==0
    p.locator('#book-all').tap()
    p.get_by_role('button',name='Yêu thích: Bánh flan',exact=True).tap()
    assert p.get_by_role('button',name='Bỏ yêu thích: Bánh flan').get_attribute('aria-pressed')=='true'
    p.locator('#book-favorites').tap()
    assert p.locator('#entries .card').count()==1
    p.reload()
    c.set_offline(True)
    p.locator('#openbook').tap()
    assert p.locator('#book-favorites').get_attribute('aria-pressed')=='true'
    assert p.locator('#entries .card').count()==1
    p.get_by_role('button',name='Bỏ yêu thích: Bánh flan').tap()
    assert p.locator('#book-empty').is_visible()
    p.locator('#book-all').tap()
    assert p.locator('#entries .card').count()==20
    assert p.get_by_role('button',name='Yêu thích: Bánh flan',exact=True).is_visible()
    p.locator('#closebook').tap()
    c.set_offline(False)
    p.set_viewport_size({'width':800,'height':480})
    assert p.locator('footer').bounding_box()['y']+p.locator('footer').bounding_box()['height']<=480
    p.locator('#openbook').tap()
    p.get_by_role('button',name='Yêu thích: Bánh flan',exact=True).tap()
    p.locator('#closebook').tap()
    p.set_viewport_size({'width':1280,'height':800})
    p.goto(url)
    for control in ['audio','music','voice']:
        if p.locator('#'+control).get_attribute('aria-pressed')=='true':
            p.locator('#'+control).tap()
    if center(p,'#spoon-grip')[0]<center(p,'#spoon-tip')[0]:
        p.locator('#handed').tap()
    c.set_offline(True)
    def feed_path():
        grip,approach,item,_=scoop_path(0)
        tip=center(p,'#spoon-tip')
        mouth=center(p,'#cat .bite')
        return grip,approach,item,tuple(mouth[i]+grip[i]-tip[i] for i in range(2))
    def served():
        return p.locator('#served .food').evaluate_all('nodes=>nodes.map(n=>n.dataset.foodId)')
    for pal in ['cat','dog','bear']:
        p.locator('#friends').tap()
        choice=p.locator('#portraits [data-pal="'+pal+'"]')
        choice.tap()
        assert p.locator('#cat').get_attribute('data-pal')==pal
        for tab,action in [(0,'chew'),(3,'sip')]:
            p.locator('#categories button').nth(tab).tap()
            grip,approach,item,mouth=feed_path()
            print(pal,action,grip,approach,item,mouth,plate,flush=True)
            route(grip,approach,item,(650,120))
            assert not served() and not p.evaluate('!!tasting')
            route(grip,mouth)
            assert not p.evaluate('!!tasting')
            for event,point in [('touchStart',grip),('touchMove',approach),('touchMove',item),('touchMove',mouth)]:
                touch.send('Input.dispatchTouchEvent',{'type':event,'touchPoints':[dict(zip(('x','y'),point))]})
            p.wait_for_selector('#cat.inviting')
            touch.send('Input.dispatchTouchEvent',{'type':'touchCancel','touchPoints':[]})
            assert not p.evaluate('!!tasting || !!drag')
            scoop_to_plate()
            old=served()
            assert len(old)==1
            wanted=p.locator('#foods [data-slot="0"]').get_attribute('data-food-id')
            route(*feed_path())
            assert p.evaluate('tasting?.food[0]')==wanted and wanted
            assert p.locator('#cat.'+action).count()==1
            p.locator('#friends').tap()
            assert not p.locator('#chooser').is_visible()
            route(*feed_path())
            assert served()==old and p.evaluate('tasting.food[0]')==wanted
            p.wait_for_function('!tasting')
            gesture(center(p,'#served .food'),center(p,'#cat'))
            assert p.locator('#cat.'+action).count()==1 and not served()
            p.wait_for_function('!tasting')
    for _ in range(5):
        scoop_to_plate()
    old=served()
    assert len(old)==5
    route(*feed_path())
    assert p.evaluate('tasting.type')=='sip' and served()==old
    c.set_offline(False)
    p.reload()
    assert p.locator('#cat').get_attribute('data-pal')=='bear'
    assert p.evaluate("favorites.has('flan') && seen.has('flan') && seen.size>=3")
    for width,height in [(800,480),(1024,600),(1280,800)]:
        p.set_viewport_size(dict(width=width,height=height))
        p.locator('#friends').tap()
        assert p.evaluate('''[...document.querySelectorAll('header button,#portraits button,#chooser')].every(n=>{
            const r=n.getBoundingClientRect();
            return r.x>=0 && r.y>=0 && r.right<=innerWidth && r.bottom<=innerHeight && n.scrollWidth<=n.clientWidth+1;
        })''')
        p.locator('#chooser form button:not(#language)').tap()
    print('PASS: three friends, both routes, food and drink, cancellation, busy and full plate, persistence and layout')
    assert not errors, errors
    print('PASS: precise touch selects two different fruits, zero layout reads during drag, offline ASMR bank decoded; mango/grape/watermelon have separate impact textures, animated bite, scoop/drop cues, separate chewing and sipping animations, voice waits for chew, 160 voice lines, real audio playback, caption, voice mute persistence, no repeated lines within each round, grip-only drag with touch in both orientations, local hand preference, feeding, independent music mute, four menus, 20 items, no early collectible, save persistence, mute persistence, plate capacity, tablet layouts 1280x800 and 800x480.')
    b.close()
server.shutdown()
