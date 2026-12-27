"""Run with Python Playwright + Chrome. Pass --live to verify the deployed site."""
import subprocess, os, sys, threading, http.server
from playwright.sync_api import sync_playwright

live = '--live' in sys.argv
origin = 'https://solomon-deal.org' if live else 'http://127.0.0.1:18790'
url = origin + ('/parallel-talk-world/' if live else '/')
server = None
if not live:
    class Handler(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*args): pass
        def __init__(self,*args,**kwargs):
            super().__init__(*args, directory='public',**kwargs)
    httpd=http.server.ThreadingHTTPServer(('127.0.0.1',18790),Handler)
    threading.Thread(target=httpd.serve_forever,daemon=True).start()
    server = subprocess.Popen(['node','server/world.mjs'],env=dict(os.environ,PORT='18791',WORLD_ORIGIN=origin))
try:
    with sync_playwright() as p:
        native='--fake-device' in sys.argv
        args=['--disable-background-timer-throttling']
        if native:
            args.extend(['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
        browser=p.chromium.launch(channel='chrome',args=args)
        errors=[]
        other=browser
        if '--firefox' in sys.argv:
            other=p.firefox.launch(executable_path=os.environ.get('TEST_FIREFOX'))
        def guest(name):
            ctx=(browser if name=='Test-A' else other).new_context()
            page=ctx.new_page()
            page.add_init_script("""
              const create=AudioContext.prototype.createDynamicsCompressor;
              AudioContext.prototype.createDynamicsCompressor=function(){
                const limiter=create.call(this);
                window.meter=this.createAnalyser();
                limiter.connect(meter);
                return limiter;
              };
              window.level=()=>{
                const data=new Float32Array(meter.fftSize);
                meter.getFloatTimeDomainData(data);
                return Math.max(...data);
              };
            """)
            if not native or name=='Test-B':
                page.add_init_script("""
              navigator.mediaDevices.getUserMedia=async()=>{
                const ctx=new AudioContext();
                const tone=ctx.createOscillator(), volume=ctx.createGain();
                volume.gain.value=.075;
                const out=ctx.createMediaStreamDestination();
                tone.connect(volume).connect(out);
                tone.start();
                await ctx.resume();
                return out.stream;
              };
            """)
            page.add_init_script("""window.WebSocket=class extends WebSocket {
              constructor(...args){super(...args);window.testSocket=this;
              }
            }""")
            page.on('pageerror',lambda e: (errors.append(str(e)), print(e)))
            page.set_default_timeout(8500)
            page.goto(url+'?online=1')
            page.click('#enter-btn')
            page.click('.studio canvas')
            page.click('.accept')
            page.fill('#onb-name-input',name)
            page.click('[data-action=submit]')
            page.wait_for_selector('#enter-overlay',state='hidden')
            page.wait_for_function("document.querySelector('#world-status').textContent.startsWith('Онлайн')")
            return page
        first=guest('Test-A')
        second=guest('Test-B')
        def sees(page,name):
            peer=page.locator('.fy-avatar.is-remote').filter(has_text=name)
            peer.wait_for(state='visible')
            peer.locator('img').first.wait_for(state='attached')
            return peer
        remote=sees(first,'Test-B')
        sees(second,'Test-A')
        print('Street: both portraits visible')
        second.bring_to_front()
        old=remote.evaluate('(el)=>el.style.left')
        second.keyboard.down('d')
        second.wait_for_timeout(600)
        second.keyboard.up('d')
        second.wait_for_timeout(300)
        assert remote.evaluate('(el)=>el.style.left')!=old
        second.click('[data-rail-room=gym]')
        remote.wait_for(state='detached')
        first.click('[data-rail-room=gym]')
        sees(second,'Test-A')
        sees(first,'Test-B')
        print('Movement and gym OK')
        def voice(sender,listener):
            sender.click('#mic-btn')
            sender.wait_for_selector('#mic-btn[aria-pressed=true]')
            listener.wait_for_function('level() > .001')
            print('Received peak:',listener.evaluate('level()'))
            sender.click('#mic-btn')
            listener.wait_for_timeout(600)
            assert listener.evaluate('level()') < .0001
        voice(first,second)
        voice(second,first)
        first.click('#mic-options')
        first.click('#mic-test')
        first.wait_for_selector('#mic-preview:not([hidden])')
        if native:
            assert first.locator('#mic-input option').count()>1
            first.select_option('#mic-input',index=1)
        assert second.evaluate('level()')<.0001
        first.click('#mic-close')
        first.click('#mic-btn')
        second.wait_for_function('level() > .001')
        first.click('#mic-options')
        first.wait_for_function("document.querySelector('#mic-report').textContent.includes('Отримувачів: 1')")
        first.click('#mic-close')
        second.click('[data-rail-room=library]')
        second.wait_for_timeout(950)
        assert second.evaluate('level()') < .0001
        second.click('[data-rail-room=gym]')
        second.wait_for_function('level() > .001')
        first.click('#mic-btn')
        print('Bidirectional voice, mute, room isolation and return OK')
        second.evaluate("testSocket.close()")
        remote.wait_for(state='detached')
        sees(first,'Test-B')
        second.reload()
        second.click('#quick-reenter-btn')
        second.wait_for_timeout(600)
        second.click('[data-rail-room=gym]')
        sees(first,'Test-B')
        sees(second,'Test-A')
        second.close()
        remote.wait_for(state='detached')
        print('Reload, return and disconnect OK')
        assert not errors,errors
        browser.close()
finally:
    if server:
        server.terminate()
        server.wait()
