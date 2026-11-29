const PREVIEW_SHA='e69f48874b5e016c3e04d830f8f45d594dcbd456';
const PRODUCTION_ENDPOINT='https://iugzwpsjtciyetlomkjo.supabase.co';
const SOURCE_DIR='progress-v2-owner-pilot-20261125/';
const QA='qa/progress-v2/';
const GOOGLE_MARK_PATH='qa/progress-v2/brand/google-signin-g.svg';
// Exact unmodified asset from Google's FirebaseUI Web repository.
const GOOGLE_MARK_GIT_BLOB='c0669b38ff8d0b21fd6a0edbc1d2fddbe576d60f';
function verifyGoogleMark(mark){
  const bytes=Buffer.isBuffer(mark)?mark:Buffer.from(mark);
  const blob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  check(blob===GOOGLE_MARK_GIT_BLOB,'Google mark does not match the pinned upstream blob');
  return bytes;
}
const root='.';
const baseAssets=[
  'index.html','app.js','apple-touch-icon-v4.png','boundary-tone.mp3','brand.css','completion-polish.css',
  'copy-rotation.js','feedback.css','five-mark.svg','free-practice.js','i18n.js','icon.svg','install.css',
  'integrated.css','locales/index.json','locales/ru.json','metta-focus.js','minute-end-select.mp3','peaceful-world-logo.png',
  'pilot-data.js','pilot-v2.css','pilot-v2.js','practice-modes.css','practice-modes.js','review-storage.js',
  'sound-v1.js','step-number.css','step-number.js','styles.css','ui-click-tone.mp3',
  'web-vnext/copy.js','web-vnext/roadmap.json','web-vnext/world.css','web-vnext/world.js',
  'progress-v2/my-progress-view.mjs','progress-v2/my-progress.mjs','progress-v2/my-progress.css','progress-v2/vendor-supabase.js'
];
const core=['ledger-contract.mjs','local-ledger.mjs','legacy-import.mjs','legacy-gate.mjs','account-removal.mjs',
  'remote-ledger.mjs','sync-coordinator.mjs','preview-account.mjs','tracking-policy.mjs','tracking-panel.mjs',
  'progress-export.mjs','progress-copy.mjs','existing-auth-sdk.mjs','production-entry.mjs',
  'google-flow.mjs','root-google-handoff.mjs','web-auth-route.mjs','ru-google-page.mjs','ru-email-handoff.mjs'];
const INPUT_FILES=Object.freeze({preview:baseAssets,qa:[...core,'account-runtime.mjs','account-panel.mjs']});
function check(ok,message){if(!ok)throw Error(message);}
function replace(s,a,b,n=1){check(s.split(a).length===n+1,'Release anchor changed: '+a.slice(0,100));return s.split(a).join(b);}
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');

function patchReleaseHtml(s){
  s=replace(s,'  <script src="pilot-callback.js"></script>\n','');
  s=replace(s,'https://infxxghlchechanqkjwx.supabase.co',PRODUCTION_ENDPOINT);
  s=replace(s,'  <script src="pilot-data-en.js?v=ru-en-v3"></script>\n','');
  s=replace(s,'class="pilot-mode" aria-label=','class="pilot-mode" hidden style="display:none!important" aria-label=');
  s=replace(s,'Персональный пилот · отдельный тестовый аккаунт','Новые практики · открытая бета');
  // No classic shortcut on Focus Home: languages use the corner menu and the
  // account card opens the stable RU account page.
  s=replace(s,'        <button id="startBtn"','        <div id="pwFocusAccessNotice" hidden><p id="pwFocusAccessMessage" role="status"></p><a id="pwFocusAccessRetry" href="/?lang=ru" style="display:inline-flex;align-items:center;min-height:44px">Повторить запуск</a></div>\n        <button id="startBtn"');
  s=replace(s,"const demo=new URLSearchParams(location.search).get('mode')!=='practice';","const demo=false;");
  const busyLine="          const busy=String(error?.message||'').includes('Another preview tab');";
  s=replace(s,busyLine,"          const reason=error?.pwFocusStartupCode||(String(error?.message||'').includes('Another preview tab')?'other-windows':'local-history');");
  const errorLine=s.split('\n').find(line=>line.includes('const updateError=()=>')&&line.includes('pilot.progress.busy'));
  check(errorLine,'Missing startup error handler');
  const messages={
    'other-windows':'Открыто ещё одно окно приложения. Закрой его и повтори запуск.',
    'worker-not-ready':'Не удалось завершить запуск приложения. Повтори попытку.',
    'worker-incomplete':'Не удалось загрузить обновление. Повтори запуск.',
    'worker-unavailable':'Этот браузер не поддерживает необходимые функции приложения.',
    'route-invalid':'Открой приложение с главной страницы.',
    'local-history':'Не удалось открыть историю. Повтори запуск.'
  };
  s=replace(s,errorLine,"          const updateError=()=>{const notice=document.getElementById('pwFocusAccessNotice');notice.dataset.reason=reason;const message=("+JSON.stringify(messages)+")[reason]||'Не удалось открыть историю. Повтори запуск.';document.getElementById('pwFocusAccessMessage').textContent=message;s.textContent=message;};");
  s=replace(s,"          console.warn('[5 preview] Local progress initialization failed:',error);","          document.getElementById('pwV2PreviewPanel').hidden=true;document.getElementById('pwFocusAccessNotice').hidden=false;console.warn('[5] Progress startup failed:',reason);");
  // Early-access route has no separate account creation, AI widget, or
  // feedback submission. Keep the stable public version one tap away.
  s=replace(s,'id="feedbackBtn" type="button"','id="feedbackBtn" hidden style="display:none!important" type="button"');
  s=replace(s,'href="privacy.en.html"','href="/privacy.html"',2);
  return s;
}
function patchReleaseRuntime(s){
  s=replace(s,"import { openLocalLedger } from './local-ledger.mjs';","import { openLocalLedger } from './local-ledger.mjs';\nimport { FOCUS_MODES } from './ledger-contract.mjs';\nimport {assertFocusEntry} from './production-entry.mjs';");
  s=replace(s,'export async function startPreview() {','export async function startPreview() {\n  await assertFocusEntry();');
  s=replace(s,"navigator.locks.request('pw-progress-v2-runtime-preview'","navigator.locks.request('pw-progress-v2-production'");
  s=replace(s,"name: 'pw-progress-v2-runtime-preview'","name: 'pw-progress-v2-production'");
  s=replace(s,'createTrackingPolicy({storage:localStorage})','createTrackingPolicy({storage:window.PW_REVIEW_STORAGE})');
  // IMPORTANT: legacy capture reads the real v1 keys, not the preview namespace.
  check(s.includes('createLegacyGate({storage:localStorage,ledger'),'Missing v1 capture');
  s=replace(s,'const zero={guided_practices:0','const zero={...Object.fromEntries(FOCUS_MODES.flatMap(m=>[[m+"_seconds",0],[m+"_practices",0]])),guided_practices:0');
  // An unverified account (offline cold start, invalid session) may still
  // practise, but nothing is recorded: the account partition stays locked and
  // no session is written to the guest partition on its behalf.
  s=replace(s,'const allowed=()=>{if(timerStarting','const allowed=()=>{if(!panel)throw Error("Account verification unavailable");if(timerStarting');
  s=replace(s,'  const effective=gate.policy(policy);','  const gated=gate.policy(policy),effective=Object.freeze({plan:()=>!panel||panel.state().unavailable||panel.state().transitioning?Object.freeze({record:false,day:null}):gated.plan()});');
  s=replace(s,'get recordingEnabled(){return policy.state().record&&!gate.reason();}','get recordingEnabled(){return policy.state().record&&!gate.reason()&&!!panel&&!panel.state().unavailable;}');
  return s;
}
function patchReleaseAccount(s){
  s=replace(s,"import { createPreviewAccount } from './preview-account.mjs';\nimport { createGoogleFlow } from './google-flow.mjs';","import {createExistingProductionAccount} from './preview-account.mjs';\nimport {createExistingAuthSDK} from './existing-auth-sdk.mjs';\nimport {assertFocusEntry,focusPilotAllowed} from './production-entry.mjs';");
  const start=s.indexOf('  if(!cfg)return null;'),end=s.indexOf("  const panel=document.createElement('details');",start);
  check(start>0&&end>start,'Account initialization changed');
  s=s.slice(0,start)+"  if(!cfg)throw Error('Missing release configuration');\n  await assertFocusEntry();\n  const sdk=createExistingAuthSDK({sdk:globalThis.supabase,...cfg,oldWriterStopped:true});\n"+s.slice(end);
  const oldAccount=s.split('\n').find(l=>l.includes('const account=createPreviewAccount('));
  check(oldAccount,'Account adapter changed');
  s=replace(s,oldAccount,"  const account=createExistingProductionAccount({ledger,auth:sdk.auth,...cfg,allowGuest:true,authorize:identity=>focusPilotAllowed({...cfg,...identity}),onChange:()=>render(),onError:notice,onReload:()=>location.replace('/?lang=ru')});");
  s=replace(s,"el('pwV2Google').hidden=cfg.googleEnabled!==true;","el('pwV2Google').hidden=true;");
  s=replace(s,"el('pwV2LoginFields').hidden=!!(s.signedIn||s.pendingEmail||s.unavailable);","el('pwV2LoginFields').hidden=true;");
  s=replace(s,"el('pwV2CodeFields').hidden=!!(s.signedIn||!s.pendingEmail||s.unavailable);","el('pwV2CodeFields').hidden=true;");
  s=replace(s,"el('pwV2Removal').hidden=!productProgress()||!(s.signedIn||s.deletionPending);","el('pwV2Removal').hidden=true;");
  s=replace(s,"el('pwV2SignOut').hidden=s.deletionPending;","el('pwV2SignOut').hidden=!s.signedIn||s.deletionPending;");
  s=replace(s,"  el('pwV2Google').onclick=()=>action(async()=>{await google.begin();googleNavigating=true;render();},'Google sign-in unavailable. You can still use email.',{transition:true});","  el('pwV2Google').onclick=null;");
  const from=s.indexOf('  const callbackResult=await google.finish(location.href);'),to=s.indexOf('  ready=true;',from);
  check(from>0&&to>from,'Account startup changed');
  s=s.slice(0,from)+"  await account.start();\n  // Offline cold start or rejected session: Focus stays usable without recording;\n  // the verified account partition remains locked until verification succeeds.\n  if(account.state().unavailable&&!account.state().deletionPending)window.addEventListener('online',()=>{if(account.state().unavailable&&canSwitch())location.reload();});\n"+s.slice(to);
  return s;
}
function patchRootProgress(s,generation,entrySource){
  check(/^[a-f0-9]{64}$/.test(generation),'Invalid generation');
  check(s.includes("const AUTH_STORAGE_KEY = 'pw-progress-auth-v1';"),'Existing auth storage key changed');
  const launcher=rootLauncher(generation,entrySource);
  s=replace(s,'  homeRestoreWrap.appendChild(homeRestoreBtn);','  homeRestoreWrap.appendChild(homeRestoreBtn);'+launcher);
  s=replace(s,'    homeRestoreBtn.hidden = false;','    homeRestoreBtn.hidden = false;\n    void updateFocusLaunch();');
  s=replace(s,"    // Preserve the local-first promise:","    if(shouldAutoOpenFocus({loc:location,locale:localeCode()})){attachFocusStartup();await launchFocus(true);return;}\n\n    // Preserve the local-first promise:");
  return s;
}

/** Keep the same corner utility and menu; selectable app languages are not
 * identical to the locale packs supported by the new RU-only runtime. */
function patchLanguageSwitcher(source,locales,{focus=false}={}){
  const menu=Object.entries(locales).filter(([,config])=>config.released===true).map(([code,config])=>[code,{label:config.label||code,released:true}]);
  check(menu.length===8&&menu.some(([code])=>code==='ru'),'Expected eight released app languages');
  const status={
    ru:['Новая версия','Предыдущая версия'],
    en:['New version','Previous version'],
    uk:['Нова версія','Попередня версія'],
    es:['Nueva versión','Versión anterior'],
    'pt-br':['Nova versão','Versão anterior'],
    'pt-pt':['Nova versão','Versão anterior'],
    fr:['Nouvelle version','Version précédente'],
    id:['Versi baru','Versi sebelumnya']
  };
  let out=source;
  if(focus){
    const start=out.indexOf('  function availableLocales() {'),end=out.indexOf('  function syncLabels()',start);
    check(start>=0&&end>start,'Missing language menu');
    out=out.slice(0,start)+'  function availableLocales() { return '+JSON.stringify(menu)+'; }\n\n'+out.slice(end);
  }
  out=replace(out,'function languageOption(label, selected, onClick) {','function languageOption(label, selected, onClick) {');
  out=replace(out,'    text.textContent = label;\n    const check = document.createElement(\'span\');',
    '    text.textContent = label.name;\n    button.dataset.pwLocale=label.code;\n    button.dataset.pwRelease=label.code===\'ru\'?\'new\':\'previous\';\n    const version=document.createElement(\'small\');\n    version.className=\'pw-language-release-status\';\n    version.style.cssText=\'display:block;margin-top:2px;font-size:.67rem;font-weight:500;color:var(--muted);\';\n    version.textContent=('+JSON.stringify(status)+')[window.PW_I18N.locale]?.[label.code===\'ru\'?0:1]||('+JSON.stringify(status.en)+')[label.code===\'ru\'?0:1];\n    text.appendChild(version);\n    const check = document.createElement(\'span\');');
  out=replace(out,'languageOption(config.label || code, code === window.PW_I18N.locale, async () => {',
    'languageOption({name:config.label||code,code}, code === window.PW_I18N.locale, async () => {');
  const open="        if (code === window.PW_I18N.locale) {";
  const route=focus
    ? "        if(window.PW_I18N.isLocked)return;\n        if(code!=='ru'){closeLanguagePanel();location.assign('/?lang='+encodeURIComponent(code));return;}\n        try{localStorage.setItem('pw-locale','ru');localStorage.setItem('pw-locale-source','explicit');}catch(_){}\n"
    : "        if(window.PW_I18N.isLocked)return;\n        if(code==='ru'){closeLanguagePanel();location.assign('/?lang=ru');return;}\n";
  out=replace(out,open,route+open);
  return out;
}

function prepareReleaseAssets(preview,qa,rootProgress,appLocales,{googleEnabled=false,googleMark=null,completionServices=null}={}){
  const files=new Map(baseAssets.map(path=>[path,preview(path)]));
  const get=path=>String(files.get(path));
  const set=(path,text)=>files.set(path,text);
  for(const name of core)set('progress-v2/'+name,qa(name));
  set('index.html',patchReleaseHtml(get('index.html')));
  if(googleMark!==null){
    files.set('google-signin-g.svg',verifyGoogleMark(googleMark));
  }
  check(!googleEnabled||files.has('google-signin-g.svg'),'Google sign-in requires the official mark');
  set('integrated.css',get('integrated.css')+accountEntryCSS+focusHomeLayoutCSS+(googleMark===null?'':'\n#home .pw-web-account-entry .pw-ru-google-entry::before{content:"";flex:0 0 18px;width:18px;height:18px;background:center/contain no-repeat url("google-signin-g.svg")}\n'));
  set('progress-v2/existing-auth-sdk.mjs',patchFocusAuthRoute(get('progress-v2/existing-auth-sdk.mjs')));
  set('app.js',replace(get('app.js'),"const IS_DEMO = new URLSearchParams(location.search).get('mode') !== 'practice';","const IS_DEMO = false;"));
  set('review-storage.js',replace(get('review-storage.js'),"const prefix='pw-focus-owner-pilot-20261125-v1:';","const prefix='pw-focus-production-v2:';"));
  let modes=replace(get('practice-modes.js'),'const focusEn = new Map(window.PW_FOCUS_PILOT_EN.map(p=>[p.id,p]));','const focusEn = focus;');
  modes=replace(modes,"const focusPack = (id,code=locale()) => (code==='en'?focusEn:focus).get(id);","const focusPack = id => focus.get(id);");
  set('practice-modes.js',modes);
  let pilot=replace(get('pilot-v2.js'),"(locale()==='en'?window.PW_FOCUS_PILOT_EN:window.PW_FOCUS_PILOT).map","window.PW_FOCUS_PILOT.map");
  pilot=replace(pilot,"document.title=locale()==='en'?'5 — Personal RU/EN pilot':'5 — Персональный пилот RU/EN';","document.title='5 — Мирная практика';");
  set('pilot-v2.js',pilot);
  applyPracticeIntros(files,readFileSync(join(root,'web-vnext/practice-intros-ru.js'),'utf8'));
  // Restore the owner-approved RU v4 presentation and editorial corpus only.
  // The extended-duration UI/writes remain gated; this release has no schema change.
  applyGuidedExtension(files,{enabled:false});
  check(!get('index.html').includes('id="extendMinuteBtn"'),'Extended writes must remain disabled');
  set('step-number.js',patchLanguageSwitcher(replace(get('step-number.js'),"window.PW_BUILD_VERSION = 'Integrated Pilot 1';","window.PW_BUILD_VERSION = 'Focus RU · открытая бета';"),appLocales,{focus:true}));
  const registry=JSON.parse(get('locales/index.json'));
  registry.locales={ru:registry.locales.ru};registry.default='ru';registry.legacyDefault='ru';
  registry.locales.ru.privacy=appLocales.ru.privacy;
  registry.locales.ru.privacyVersion=appLocales.ru.privacyVersion;
  set('locales/index.json',JSON.stringify(registry,null,2)+'\n');
  const ru=JSON.parse(get('locales/ru.json'));ru['pilot.banner']='Новые практики · открытая бета';set('locales/ru.json',JSON.stringify(ru,null,2)+'\n');
  const worldText=get('web-vnext/copy.js');
  const world=JSON.parse(worldText.slice(worldText.indexOf('=')+1).trim().replace(/;$/,''));
  world.ru.live='Русский язык';
  world.ru.langNote='Новые практики раннего доступа сейчас доступны на русском. Остальные языки доступны в обычной версии приложения.';
  world.ru.ideasNote='Это карта направлений развития, а не список доступных упражнений.';
  set('web-vnext/copy.js','window.PW_WEB_COPY = '+JSON.stringify(world)+';\n');
  const roadmap=JSON.parse(get('web-vnext/roadmap.json'));
  roadmap.available=roadmap.available.filter(item=>item.code==='ru');
  roadmap.counts.currentLocales=roadmap.counts.currentLanguages=1;
  set('web-vnext/roadmap.json',JSON.stringify(roadmap,null,2)+'\n');
  let view=replace(get('progress-v2/my-progress-view.mjs'),"  if(!prefs?.record)return empty('paused');","  if(!prefs||typeof prefs.record!=='boolean')return empty('unverified');");
  view=replace(view,'calendar:prefs.dates&&','calendar:prefs.record&&prefs.dates&&');set('progress-v2/my-progress-view.mjs',view);
  let history=replace(get('progress-v2/my-progress.mjs'),"brief.textContent=t(({synced:","brief.textContent=t(!prefs.record||prefs.recoveryBlocked?'Recording paused':({synced:");
  history=replace(history,"(locale==='en'?window.PW_FOCUS_PILOT_EN:window.PW_FOCUS_PILOT)?.find","window.PW_FOCUS_PILOT?.find");set('progress-v2/my-progress.mjs',patchFocusHomeLayout(history));
  // A transient pre-write start guard is distinct from a failed local commit.
  set('progress-v2/my-progress.css',replace(get('progress-v2/my-progress.css'),"#pwV2PreviewStatus[data-state=\"error\"],#pwV2LegacyRecovery","#pwV2PreviewStatus[data-state=\"error\"],#pwV2PreviewStatus[data-state=\"start-blocked\"],#pwV2LegacyRecovery"));
  // Both independent pilot visibility rules must permit the pre-write refusal.
  set('integrated.css',replace(get('integrated.css'),"#pwV2PreviewStatus[data-state=\"error\"],#pwV2LegacyRecovery","#pwV2PreviewStatus[data-state=\"error\"],#pwV2PreviewStatus[data-state=\"start-blocked\"],#pwV2LegacyRecovery"));
  set('progress-v2/preview-runtime.mjs',patchReleaseRuntime(String(qa('account-runtime.mjs'))));
  set('progress-v2/account-panel.mjs',patchFocusAccountEntry(patchReleaseAccount(String(qa('account-panel.mjs')))));
  const match=rootProgress.match(/const SUPABASE_PUBLISHABLE_KEY = '(sb_publishable_[A-Za-z0-9_-]+)';/);
  check(match&&rootProgress.includes("const SUPABASE_URL = '"+PRODUCTION_ENDPOINT+"';"),'Existing public configuration changed');
  set('progress-v2/account-config.js','globalThis.PW_V2_AUTH_CONFIG=Object.freeze('+JSON.stringify({endpoint:PRODUCTION_ENDPOINT,publishableKey:match[1],googleEnabled:googleEnabled===true})+');\n');
  const catalogText=get('pilot-data.js');const catalog=JSON.parse(catalogText.slice(catalogText.indexOf('[')).trim().replace(/;$/,''));
  check(catalog.length===9&&catalog.every((v,i)=>v.id==='F0'+(i+1)&&v.version==='focus-ru-v4-20261127'&&v.steps.length===5),'Approved RU v4 catalog changed');
  set('privacy.html','<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Данные и ранний доступ</title><h1>5 · Ранний доступ</h1><p>Можно тренироваться без аккаунта; тогда история хранится на устройстве. Для облачной синхронизации войди на странице «Мой аккаунт» по электронной почте (одноразовый код) или через Google. Используется существующий аккаунт и рабочий сервер. Прежние итоги сохраняются, а новые тренировки записываются отдельно: вид тренировки, длительность, завершение, необязательная дата и технический идентификатор записи. В «Моём прогрессе» можно отключить запись и скачать историю. Прежние итоги не получают вымышленных дат. При возврате к старой версии новые записи остаются сохранёнными, но не отображаются её счётчиком.</p><p>Вход, выход и удаление аккаунта — на странице <a href="/ru-account.html">«Мой аккаунт»</a>. <a href="/privacy.html">Действующая политика конфиденциальности</a>. <a href="/delete-data.html">Удаление данных</a>.</p><p><a href="./?mode=practice">Вернуться к тренировкам</a></p></html>\n');
  set('delete-data.html','<!doctype html><html lang="ru"><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=/delete-data.html"><a href="/delete-data.html">Удаление данных</a></html>\n');
  applyRuEditorialR2(files);
  if(completionServices)applyFocusCompletionServices(files,completionServices);
  check([...files.keys()].every(path=>!path.includes('check-email')&&!path.includes('pilot-callback')&&!path.endsWith('pilot-data-en.js')),'Unexpected test assets');
  for(const [path,bytes] of files)if(/\.(?:m?js|json|html)$/.test(path)&&path!=='progress-v2/vendor-supabase.js')check(!String(bytes).includes('https://infxxghlchechanqkjwx.supabase.co')&&!String(bytes).includes('https://preview-5.peaceful-world.org'),'Test host leaked into '+path);
  return files;
}

