# Actual browser gate against the isolated guest derivative, no external traffic.
import json, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright
target=sys.argv[1]
url='http://127.0.0.1:8765/'+target+'/?lang=ru'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
    context=browser.new_context(viewport={'width':390,'height':844},permissions=['microphone'],service_workers='block')
    outside=[]
    def route(r):
        if r.request.url.startswith('http://127.0.0.1:8765/'+target+'/'): r.continue_()
        else: outside.append(r.request.url.split('?')[0]); r.abort()
    context.route('**/*',route)
    page=context.new_page()
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(url)
    page.wait_for_function("()=>!!window.PW_PROGRESS_PREVIEW && window.PW_I18N?.locale==='ru'",timeout=20000)
    assert page.locator('#pwReviewBanner').is_visible()
    assert page.evaluate("()=>window.PW_PROGRESS_PREVIEW.accountState().signedIn") is False
    assert page.locator('#pwModeBaseStart').is_visible()
    assert page.locator('#pilotLibrary button[data-practice-id]').count()==10
    page.locator('#pwModeFreeStart').click()
    page.locator('#pwModeInfoStart').click()
    page.locator('#pwFreeTimerScreen.active').wait_for()
    page.locator('#pwFreePrimary').click()
    page.wait_for_function("()=>document.getElementById('pwFreePrimary').textContent==='Пауза'")
    page.wait_for_timeout(2300)
    page.locator('#pwFreePrimary').click()
    page.locator('#pwFreeFinish').click()
    page.locator('#done.active').wait_for()
    assert page.locator('#doneTitle').inner_text()=='Спасибо за это время.'
    assert page.evaluate("()=>window.PW_PROGRESS_PREVIEW.totals.practices")==1
    # Owner screenshot regression: test actual relative positions, not just visibility.
    # The old pilot placed the AI control across both columns and left Support alone.
    visual_dir=Path(__import__('os').environ['RUNNER_TEMP'])/'december-done-visual'
    visual_dir.mkdir(exist_ok=True)
    for width,height in [(320,640),(390,844),(1280,800)]:
        page.set_viewport_size({'width':width,'height':height})
        for theme in ['light','dark']:
            page.mouse.move(1,1)
            page.evaluate("theme=>document.documentElement.dataset.pwTheme=theme",theme)
            page.wait_for_function("()=>document.querySelector('[data-pw-ai-guide-trigger=\"done\"]')?.getBoundingClientRect().width>0")
            geom=page.evaluate("""()=>{
                const sels=['#feedbackBtn','[data-pw-ai-guide-trigger="done"]','#supportBtn','#shareBtn'];
                const rect=sel=>{const e=document.querySelector(sel),r=e.getBoundingClientRect(),s=getComputedStyle(e);
                    return {x:r.x,y:r.y,w:r.width,h:r.height,b:r.bottom,right:r.right,color:s.color,decoration:s.textDecorationLine,visible:!!(r.width&&r.height)}};
                return {buttons:sels.map(rect),map:rect('#pwWorldDoneOpen'),back:rect('#pwModeBack'),footer:rect('.pw-world-done-meta'),privacy:rect('.pw-world-done-meta [data-i18n-link="privacy"]'),expert:rect('#pwWorldExpertDone')};
            }""")
            a,b,c,d=geom['buttons']
            assert all(x['visible'] and x['h']>=43 and x['x']>=-1 and x['right']<=width+1 for x in [a,b,c,d]),geom
            assert abs(a['y']-b['y'])<=1 and abs(c['y']-d['y'])<=1 and c['y']>=max(a['b'],b['b'])-1,geom
            assert abs(a['x']-c['x'])<=1 and abs(b['x']-d['x'])<=1 and b['x']>=a['right']-1,geom
            assert max(x['w'] for x in [a,b,c,d])-min(x['w'] for x in [a,b,c,d])<=1,geom
            assert len(set(x['color'] for x in [a,b,c,d]))==1 and all(x['decoration']=='none' for x in [a,b,c,d]),geom
            assert geom['back']['b']<=geom['map']['y']+1 and geom['map']['b']<=min(a['y'],b['y'])+1,geom
            assert all(geom[k]['visible'] for k in ['map','footer','expert','privacy']) and geom['footer']['y']>=max(c['b'],d['b'])-1,geom
            page.evaluate("()=>{document.querySelector('#done').scrollTop=0;window.scrollTo(0,0)}")
            page.screenshot(path=str(visual_dir/f'done-free-{width}-{theme}.png'),animations='disabled')
    assert page.locator('#pwWorldDoneOpen').inner_text()=='Посмотреть карту развития'
    assert page.locator('#pwWorldExpertDone').get_attribute('href').startswith('mailto:hello@peaceful-world.org')
    assert page.locator('.pw-world-done-meta [data-i18n-link="privacy"]').get_attribute('href')=='./privacy.html'
    print('PASS completion layout: 2x2 geometry, map, footer, equal styles at 320/390/1280 in light/dark.')
    page.set_viewport_size({'width':390,'height':844})
    page.locator('#feedbackBtn').click()
    page.locator('#feedback.active').wait_for()
    page.locator('#feedbackText').fill('Синтетический тест без личных данных.')
    assert page.locator('#researchOptin').is_disabled()
    page.locator('#feedbackSubmit').click()
    page.locator('#feedbackSuccess').wait_for(state='visible')
    assert 'не отправлены' in page.locator('#feedbackSuccess').inner_text()
    page.locator('#feedbackSuccessBack').click()
    page.locator('#done.active').wait_for()
    assert page.locator('elevenlabs-convai').count()==0
    page.locator('[data-pw-ai-guide-trigger="done"]').click()
    page.locator('[data-pw-ai-consent-decline]').click()
    assert page.locator('elevenlabs-convai').count()==0
    page.locator('[data-pw-ai-guide-trigger="done"]').click()
    page.locator('[data-pw-ai-consent-accept]').click()
    page.locator('elevenlabs-convai').wait_for(state='visible')
    assert 'ElevenLabs не подключён' in page.locator('elevenlabs-convai').inner_text()
    page.locator('elevenlabs-convai button').click()
    page.locator('#pwWorldDoneOpen').click()
    page.locator('#home.active').wait_for()
    page.locator('#pwWorldDetails').wait_for(state='visible')
    assert page.locator('#pwWorldOpen').get_attribute('aria-expanded')=='true'
    assert page.evaluate("()=>window.PW_PROGRESS_PREVIEW.totals.practices")==1
    assert page.evaluate("()=>Object.keys(localStorage).every(k=>k.startsWith('pw-december-ru-rc-2e9c815:'))")
    assert not outside,outside
    assert not errors,errors
    context.close()
    browser.close()
print('PASS guest preview: RU catalog, Free, isolated ledger, feedback simulation, AI consent, no external requests.')
