import json
from pathlib import Path
from playwright.sync_api import sync_playwright
import os

root=Path(__file__).resolve().parents[1]
banks=root/'assets/voice'
vi=json.loads((banks/'clips.js').read_text('utf8').split('=',1)[1].strip().rstrip(';'))
en=json.loads((banks/'clips-en.js').read_text('utf8').split('=',1)[1].strip().rstrip(';'))
assert 'Mmm,' not in str(en)
assert en.keys()==vi.keys() and len(en)==20
for pack in [en,vi]:
    for food,lines in pack.items():
        assert len(lines)==len(set(t for n,s,d,t in lines))==8
        assert all(0<=n<4 and s>=0 and .3<d<6 and t for n,s,d,t in lines)
with sync_playwright() as w:
    b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
    c=b.new_context(locale='en-US',viewport={'width':780,'height':351},has_touch=True)
    c.set_offline(True)
    p=c.new_page()
    p.set_default_timeout(6000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto((root/'assets/index.html').as_uri())
    assert p.title()=='Little Kitchen Studio'
    for width,height in [(640,320),(780,351),(960,540),(1280,800)]:
        p.set_viewport_size({'width':width,'height':height})
        assert p.evaluate("""()=>[...document.querySelectorAll('header button,footer button')].every(e=>{
         const r=e.getBoundingClientRect();return r.left>=0 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1})""")
    for pal in ['cat','dog','bear']:
        p.locator('#friends').tap()
        p.locator('#portraits [data-pal="'+pal+'"]').tap()
        p.locator('#suggest').tap()
        p.locator('#suggest-pick').tap()
        p.locator('#taste').tap()
        p.wait_for_function("activeVoice && !voicePlayer.paused && voicePlayer.currentTime>0")
        assert '/en-' in p.locator('#mayvoice').get_attribute('src')
        p.wait_for_function('!activeVoice')
    # A throttled renderer must not let the next line leak into playback.
    p.evaluate('''() => {
      window.restoreFrame = window.requestAnimationFrame;
      window.requestAnimationFrame = () => 0;
      speakFood(window.BEP_VOICE_EN.xoai[1]);
    }''')
    p.wait_for_function('activeVoice && !voicePlayer.paused', polling=20)
    p.wait_for_function('!activeVoice && voicePlayer.paused', polling=20, timeout=2300)
    assert p.evaluate('voicePlayer.currentTime < window.BEP_VOICE_EN.xoai[2][1]')
    p.evaluate('() => {window.requestAnimationFrame = window.restoreFrame;}')
    p.locator('#friends').tap()
    p.locator('#language').tap()
    assert p.title()=='Bếp Mây'
    assert 'Giữ cán thìa' in p.locator('#hint').inner_text()
    p.locator('#suggest').tap()
    p.locator('#suggest-pick').tap()
    p.locator('#friends').tap()
    p.locator('#language').tap()
    assert 'plate' in p.locator('#hint').inner_text()
    assert p.locator('#taste').is_enabled()
    p.locator('#friends').tap()
    p.locator('#language').tap()
    assert 'đĩa' in p.locator('#hint').inner_text()
    p.reload()
    assert p.title()=='Bếp Mây'
    assert p.locator('#cat').get_attribute('data-pal')=='bear'
    p.locator('#suggest').tap()
    p.locator('#suggest-pick').tap()
    p.locator('#taste').tap()
    p.wait_for_function('activeVoice && !voicePlayer.paused')
    assert '/may-' in p.locator('#mayvoice').get_attribute('src')
    assert not errors, errors
    b.close()
print('PASS: 320 entries, offline EN and VI audio, 3 friends, 4 layouts and persistence')
