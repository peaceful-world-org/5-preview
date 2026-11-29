// Isolated guest derivative only. All source modules pinned by the preview commit.
import {readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {applyPracticeIntros} from './scripts/focus-intro-overlay.mjs';
import {applyGuidedExtension} from './scripts/focus-guided-extension-overlay.mjs';
import {applyRuEditorialR2,RU_EDITORIAL_R2_VERSION} from './scripts/focus-ru-editorial-r2.mjs';
import {applyFocusCompletionServices} from './scripts/focus-completion-services.mjs';
import {applyDoneLayoutReview} from './scripts/focus-done-layout-review.mjs';
import {accountEntryCSS,patchFocusHomeLayout,focusHomeLayoutCSS} from './scripts/web-account-entry.mjs';
const stage=dirname(fileURLToPath(import.meta.url));
const target='december-ru-rc-20261129-2e9c815';
const sourceHead='2e9c81507ebf061e242ab8af8d8e719f0940bc75';
const pin='e69f48874b5e016c3e04d830f8f45d594dcbd456';
const sourceDir='progress-v2-owner-pilot-20261125/';
if(process.env.GITHUB_REPOSITORY!=='peaceful-world-org/5-preview')throw Error('preview repository required');
const dest=resolve(target);
if(existsSync(dest)){const names=readdirSync(dest);if(names.length!==1||names[0]!=='.build-placeholder')throw Error('Do not overwrite a review generation');execFileSync('rm',['-rf',dest]);}
const get=p=>readFileSync(join(stage,p),'utf8');
const strict=(s,a,b,n=1)=>{if(typeof s!=='string'||s.split(a).length!==n+1)throw Error('Guest anchor drift: '+a.slice(0,120));return s.split(a).join(b)};
const sha=b=>createHash('sha256').update(b).digest('hex');
const appLocales=JSON.parse(get('locales/index.json')).locales;
const rootStub="const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_reviewonly';\nconst SUPABASE_URL = 'https://iugzwpsjtciyetlomkjo.supabase.co';";
let ai=get('ai-guide.js');
const sourceText=path=>get('web-vnext/'+path);
const edit=(file,changes)=>{if(file!=='ai-guide.js')throw Error('unexpected prep file');for(const [marker,replacement] of changes){const pattern=typeof marker==='string'?new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'g'):new RegExp(marker.source,marker.flags.replace('g','')+'g');if([...ai.matchAll(pattern)].length!==1)throw Error('AI prep anchor');ai=ai.replace(pattern,replacement)}};
new Function('edit','sourceText',get('scripts/prepare-web-vnext.mjs'))(edit,sourceText);
let builder=get('scripts/prepare-focus-production-pwa.mjs');
builder=strict(builder,"patchFocusAccountEntry(patchReleaseAccount(String(qa('account-panel.mjs'))))","String(qa('account-panel.mjs'))");
const deps={applyPracticeIntros,applyGuidedExtension,applyRuEditorialR2,RU_EDITORIAL_R2_VERSION,applyFocusCompletionServices,accountEntryCSS,patchFocusHomeLayout,focusHomeLayoutCSS,patchFocusAuthRoute:s=>s,readFileSync:p=>{if(!p.endsWith('web-vnext/practice-intros-ru.js'))throw Error('Unexpected assembly read');return get('web-vnext/practice-intros-ru.js')},join};
const prepare=new Function(...Object.keys(deps),builder+'\nreturn prepareReleaseAssets;')(...Object.values(deps));
const guestModules=new Set(['ledger-contract.mjs','local-ledger.mjs','legacy-import.mjs','legacy-gate.mjs','tracking-policy.mjs','tracking-panel.mjs','progress-export.mjs','progress-copy.mjs','account-removal.mjs','account-runtime.mjs']);
const preview=p=>{if(p==='progress-v2/vendor-supabase.js')return '// Excluded SDK.';const b=execFileSync('git',['show',pin+':'+sourceDir+p],{maxBuffer:20*1024*1024});return /\.(png|mp3)$/.test(p)?b:b.toString('utf8')};
const qa=p=>p==='account-panel.mjs'?get('guest-account-panel.mjs'):guestModules.has(p)?get('qa/progress-v2/'+p):'// Excluded from guest derivative.\n';
const files=prepare(preview,qa,rootStub,appLocales,{googleEnabled:false,completionServices:{feedback:get('feedback.js'),aiGuide:ai,ruConfig:appLocales.ru}});
applyDoneLayoutReview(files);
for(const p of ['vendor-supabase.js','account-config.js','remote-ledger.mjs','sync-coordinator.mjs','preview-account.mjs','existing-auth-sdk.mjs','production-entry.mjs','google-flow.mjs','root-google-handoff.mjs','web-auth-route.mjs','ru-google-page.mjs','ru-email-handoff.mjs'])files.delete('progress-v2/'+p);
const patch=(p,a,b,n=1)=>files.set(p,strict(files.get(p),a,b,n));
let html=files.get('index.html');
html=strict(html,'id="pwReviewBanner"','id="pwOriginalPilotBanner"');
html=strict(html,'  <script src="progress-v2/vendor-supabase.js"></script>\n  <script src="progress-v2/account-config.js"></script>\n','');
html=strict(html,"script-src 'self' 'unsafe-inline' https://unpkg.com/@elevenlabs/convai-widget-embed;","script-src 'self' 'unsafe-inline';");
html=strict(html,"connect-src 'self' https://iugzwpsjtciyetlomkjo.supabase.co https://api.elevenlabs.io wss://api.elevenlabs.io;","connect-src 'self';");
html=strict(html,'href="/?lang=ru"','href="./?lang=ru"');
html=html.replaceAll('href="/privacy.html"','href="./privacy.html"');
html=strict(html,'        <h2 id="pwModeChoose"','        <div id="pwFocusAccountEntry" class="pw-web-account-entry"><h2 style="margin:0;font-size:1rem">Тестовый RC · R3</h2><p id="pwReviewBanner" role="note">Тестовая версия · отдельная локальная история</p><p style="font-size:.82rem">Аккаунт, отправка отзывов и внешний AI отключены. Не вводи личные данные.</p></div>\n        <h2 id="pwModeChoose"');
html=html.replace(/^\s*<meta name="(?:apple-)?mobile-web-app-capable"[^>]*>\s*$/gm,'').replace(/^\s*<link rel="manifest"[^>]*>\s*$/gm,'');
html=strict(html,'<title>','<title>RC · ');
html=strict(html,'id="researchOptin" type="checkbox"','id="researchOptin" type="checkbox" disabled');
html=strict(html,'<label class="research-optin">','<label class="research-optin" hidden>');
html=strict(html,'<p class="feedback-consent-copy" data-i18n="feedback.optin.note">','<p class="feedback-consent-copy" data-i18n="feedback.optin.note" hidden>');
html=strict(html,'id="feedbackEmail"','id="feedbackEmail" disabled');
files.set('index.html',html);
patch('progress-v2/preview-runtime.mjs',"import {assertFocusEntry} from './production-entry.mjs';\n",'');
patch('progress-v2/preview-runtime.mjs','  await assertFocusEntry();\n','');
files.set('progress-v2/preview-runtime.mjs',files.get('progress-v2/preview-runtime.mjs').replaceAll('pw-progress-v2-production','pw-december-ru-rc-2e9c815'));
patch('review-storage.js','pw-focus-production-v2:','pw-december-ru-rc-2e9c815:');
const ru=JSON.parse(files.get('locales/ru.json'));
Object.assign(ru,{'pilot.banner':'Тестовый RC · R3','feedback.submit':'Проверить отправку','feedback.success.title':'Тест пройден.','feedback.success.body':'Форма обработана локально. Отзыв и аудио не отправлены.','feedback.privacy.short':'Это изолированный тест. Текст и голос не отправляются, не сохраняются на сервере и удаляются после тестового подтверждения. Не вводи личные данные.','feedback.submitting.button':'Проверяем…','feedback.optin':'Тестовый режим: email отключён','feedback.optin.note':'Email не используется.'});
files.set('locales/ru.json',JSON.stringify(ru,null,2)+'\n');
const reg=JSON.parse(files.get('locales/index.json'));reg.locales.ru.privacy='./privacy.html';reg.locales.ru.ai={agentId:'agent_review_local_only'};files.set('locales/index.json',JSON.stringify(reg,null,2)+'\n');
const step=files.get('step-number.js');const menuStart=step.indexOf('  function availableLocales() {'),menuEnd=step.indexOf('  function syncLabels()',menuStart);if(menuStart<0||menuEnd<=menuStart)throw Error('language menu boundaries');
files.set('step-number.js',(step.slice(0,menuStart)+"  function availableLocales() { return [['ru',{label:'Русский',released:true}]]; }\n\n"+step.slice(menuEnd)).replace('Focus RU · открытая бета','Focus RU · тестовый RC 2e9c815').replace("if(code!=='ru'){closeLanguagePanel();location.assign('/?lang='+encodeURIComponent(code));return;}","if(code!=='ru'){closeLanguagePanel();return;}"));
let feedback=files.get('feedback.js');
const constStart=feedback.indexOf('  const SUPABASE_URL'),constEnd=feedback.indexOf('\n',feedback.indexOf('  const ENDPOINT',constStart));if(constStart<0||constEnd<=constStart)throw Error('feedback constant boundaries');
feedback=feedback.slice(0,constStart)+'  // Guest review: no network or endpoint credentials.'+feedback.slice(constEnd);
const fetchStart=feedback.indexOf('      const response = await fetch(ENDPOINT, {'),fetchEnd=feedback.indexOf('\n      });',fetchStart);if(fetchStart<0||fetchEnd<=fetchStart)throw Error('feedback fetch boundaries');
feedback=feedback.slice(0,fetchStart)+"      const response = new Response(JSON.stringify({ok:true}),{status:200,headers:{'Content-Type':'application/json'}});"+feedback.slice(fetchEnd+'\n      });'.length);
if(/SUPABASE_|fetch\(ENDPOINT/.test(feedback))throw Error('feedback credentials not fully removed');
files.set('feedback.js',feedback);
patch('ai-guide.js','https://unpkg.com/@elevenlabs/convai-widget-embed','./review-ai-widget.js');
patch('ai-guide.js','AI-проводник работает на платформе ElevenLabs. Если ты начнёшь разговор, ElevenLabs будет обрабатывать текст твоих сообщений и голос, если ты включишь микрофон.','В рабочей версии проводник использует ElevenLabs. Здесь проверяется только экран согласия: внешний AI не подключается, текст и голос не отправляются.');
files.set('review-ai-widget.js',"'use strict';\nif(!customElements.get('elevenlabs-convai'))customElements.define('elevenlabs-convai',class extends HTMLElement{connectedCallback(){this.setAttribute('role','status');this.style.cssText='position:fixed;bottom:16px;left:16px;right:16px;max-width:380px;margin:auto;z-index:10000;background:var(--card,#f9f8f4);color:var(--ink,#222);border:1px solid var(--line,#888);border-radius:16px;padding:16px;box-shadow:0 6px 24px #0003';const p=document.createElement('p');p.textContent='Тест AI: согласие получено. ElevenLabs не подключён; внешних запросов нет.';const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent='Закрыть';b.onclick=()=>this.remove();this.replaceChildren(p,b)}});\n");
files.set('privacy.html','<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Конфиденциальность тестового RC</title><h1>Изолированный тестовый RC</h1><p>Это гостевой предпросмотр. История и настройки сохраняются в отдельном пространстве этого браузера. Вход, облачная синхронизация, внешние AI и отправка отзывов отключены. Голос записывается только по явному разрешению и не отправляется. Не вводи личные данные. Тестовый RC не является установленной рабочей PWA.</p><p><a href="./?lang=ru">Вернуться к RC</a></p></html>\n');
files.delete('delete-data.html');
// Retain the ledger's local journal helpers only. The disposable remote
// deletion transport is unused and must not enter the guest browser build.
const removal=files.get('progress-v2/account-removal.mjs'),remoteStart=removal.indexOf('function data(result)');
if(remoteStart<0||!removal.includes('export function createDeletionTransport('))throw Error('Deletion module anchor changed');
files.set('progress-v2/account-removal.mjs',removal.slice(0,remoteStart));
for(const [path,value] of files){if(Buffer.isBuffer(value)||path==='review-storage.js')continue;if(/\.(?:m?js|html)$/.test(path))files.set(path,String(value).replace(/(?:window\.|globalThis\.)?\blocalStorage\b/g,'window.PW_REVIEW_STORAGE').replace(/(?:window\.|globalThis\.)?\bsessionStorage\b/g,'window.PW_REVIEW_SESSION'));}
const forbidden=/supabase\.co|sb_publishable_|sb_secret_|eyJ[A-Za-z0-9_-]{20,}\.|https:\/\/unpkg\.com|wss:\/\/api\.elevenlabs|https:\/\/api\.elevenlabs/i;
for(const [path,value] of files){
 if(Buffer.isBuffer(value))continue;
 if(forbidden.test(value))throw Error('Live credential/host in '+path);
 if(path!=='review-storage.js'&&/\.(?:m?js|html)$/.test(path)&&/\b(?:localStorage|sessionStorage)\b/.test(value))throw Error('Unscoped storage '+path);
}
const assets=Object.fromEntries([...files].sort(([a],[b])=>a.localeCompare(b)).map(([p,v])=>[p,sha(v)]));
const meta={kind:'isolated guest-only RC derivative',source_head:sourceHead,pinned_preview:pin,reference_qa:46286811750,reference_generation:'6d8a4598bd9e12a55d63e9177028148fda4052c9265ce4524215f7d1947d0727',editorial:'focus-ru-r3-20261129',layout_review:'done-restoration-v2',namespace:'pw-december-ru-rc-2e9c815:',database:'pw-december-ru-rc-2e9c815',cloud:false,oauth:false,feedback:'local simulation',ai:'local consent stub',service_worker:false,guided_extension:false,assets,generation:sha(JSON.stringify(assets))};
files.set('review-meta.json',JSON.stringify(meta,null,2)+'\n');
for(const [path,value] of files){const out=join(dest,path);mkdirSync(dirname(out),{recursive:true});writeFileSync(out,value,{flag:'wx'});if(/\.(?:m?js)$/.test(path))execFileSync(process.execPath,['--check',out]);if(path!=='review-meta.json'&&sha(readFileSync(out))!==assets[path])throw Error('digest mismatch '+path)}
const output=files.get('index.html');
for(const m of output.matchAll(/(?:src|href)="([^"]+\.(?:js|mjs|css|png|mp3|svg))(?:\?[^"]*)?"/g)){const path=m[1].replace(/^\.\//,'');if(!path.startsWith('http')&&!files.has(path))throw Error('Missing local asset '+path)}
console.log('Guest-only preview assembled: '+JSON.stringify({generation:meta.generation,assets:Object.keys(assets).length,sourceHead,cloud:false,feedback:meta.feedback,ai:meta.ai,worker:false}));
