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
    page.locator('#pwModeBack').click()
    page.locator('#home.active').wait_for()
    assert page.evaluate("()=>window.PW_PROGRESS_PREVIEW.totals.practices")==1
    assert page.evaluate("()=>Object.keys(localStorage).every(k=>k.startsWith('pw-december-ru-rc-2e9c815:'))")
    assert not outside,outside
    assert not errors,errors
    context.close()
    browser.close()
print('PASS guest preview: RU catalog, Free, isolated ledger, feedback simulation, AI consent, no external requests.')
