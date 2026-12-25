"""Optional smoke test: Python Playwright with Chrome installed."""
import threading
import http.server
from functools import partial
from playwright.sync_api import sync_playwright

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

server = http.server.ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory='public'))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
    browser=p.chromium.launch(channel='chrome')
    page=browser.new_page()
    page.set_default_timeout(3500)
    errors=[]
    page.on('pageerror',lambda e: (errors.append(str(e)),print(str(e))))
    page.route('https://agent.example/**',lambda r:r.fulfill(json=r.request.post_data_json['example'],headers={'Access-Control-Allow-Origin':'*'}))
    page.goto(f'http://127.0.0.1:{server.server_port}/?bots=0')
    click=page.click
    click('#enter-btn')
    click('dialog summary')
    page.fill('dialog details input:first-of-type','test')
    page.fill('dialog input[type=url]','https://agent.example/create')
    click('dialog details button')
    page.wait_for_function("document.querySelector('output').textContent.startsWith('Готово')")
    click('dialog summary')
    click('.studio canvas')
    click('.accept')
    page.fill('#onb-name-input','Test')
    click('[data-action=submit]')
    page.wait_for_selector('#enter-overlay',state='hidden')
    for room in ['gym','library','physics','street']:
        click('[data-rail-room='+room+']')
        page.wait_for_timeout(900)
        click('#activity-btn')
        print(room,page.inner_text('dialog strong'))
        if room=='library':
            click('button[aria-label=e2]')
            click('button[aria-label=e4]')
            page.wait_for_timeout(600)
            assert page.inner_text('[aria-label=e4]')
        elif room=='physics':
            for i in range(6):
                click('dialog section button:first-of-type')
                if i<5:
                    click('dialog section button:last-child')
            assert 'Результат' in page.inner_text('dialog')
        else:
            click('dialog section button')
            page.wait_for_timeout(300)
        click('dialog header button')
    page.reload()
    page.wait_for_selector('#returning-avatar-preview img')
    click('#enter-btn')
    page.wait_for_timeout(250)
    assert page.eval_on_selector('.studio canvas',"(c)=>c.getContext('2d').getImageData(100,100,1,1).data[0]===218")
    assert not errors, errors
    browser.close()
server.shutdown()
