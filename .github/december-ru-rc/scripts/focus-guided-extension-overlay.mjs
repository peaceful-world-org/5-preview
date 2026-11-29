// Candidate overlay from 1d2daf3cdbff630221634d5906e6b87765762cc4; preserve production runtime, language, exit dialog and progress namespace.
function replace(s,a,b,n=1){if(s.split(a).length!==n+1)throw Error('Minute overlay anchor changed: '+a.slice(0,110));return s.split(a).join(b);}
const extension="function extendCurrentMinute() {\n  if (!practice.classList.contains('active')||!interval||phase!=='practice'||transitionLock||v2GuidedSaving||document.hidden||exitDialog?.open||document.querySelector('dialog[open]')||Array.from(document.querySelectorAll('.pw-practice-hint-overlay')).some(e=>!e.hidden&&e.getClientRects().length>0))return false;\n  // Respect the existing suspension guard before re-anchoring the clock.\n  const originalStep=stepIndex;\n  if(!paused&&performance.now()-lastLoopAt>CONFIG.freezeGapMs)tick();\n  if(stepIndex!==originalStep||phase!=='practice'||transitionLock||!interval||v2GuidedSaving)return false;\n  const ms=left();\n  if(ms<=0)return false;\n  // Extend only the current active-work interval. Never resume a paused timer,\n  // count paused/preparation time, ring a bell, or start a new practice.\n  const increment=60000;\n  if(!Number.isSafeInteger(durationMs+increment))return false;\n  remainingMs=ms+increment;\n  durationMs+=increment;\n  startedAt=performance.now();\n  lastObservedRemainingMs=remainingMs;\n  lastLoopAt=startedAt;\n  lastTick=Math.max(0,Math.ceil(remainingMs/1000)-1);\n  renderTimer();\n  announce(i18nText('practice.sr.minute.added','Добавлена одна минута.'));\n  return true;\n}\n";
const styles="/* Same compact timer footer; one secondary time-extension control. */\n#practice .pw-timer-actions{display:flex;align-items:center;justify-content:center;gap:8px;width:min(100%,290px);margin-top:10px}\n#practice .pw-timer-actions .secondary{min-height:44px;margin:0;padding:0 14px}\n#practice .pw-timer-actions .pause-btn{flex:1;min-width:0}\n#practice .pw-extend-minute{flex:0 0 auto;min-width:82px;font-size:.87rem;white-space:nowrap;font-variant-numeric:tabular-nums}\n#practice .pw-extend-minute:disabled{opacity:.38;cursor:default}\n#practice .pw-extend-minute:focus-visible{outline:2px solid var(--accent-text);outline-offset:2px}\n#practice .timer-shell.extended .timer{font-size:clamp(1.75rem,6vw,2.05rem);letter-spacing:-.045em;max-width:100%;white-space:nowrap}\n#practice .timer-shell.extended .timer-caption{letter-spacing:.06em}\n@media(orientation:landscape) and (max-height:520px){#practice .pw-timer-actions{margin-top:4px}}\n\n/* Quiet, legible number and unmistakable primary start action in both themes. */\nhtml[data-pw-theme=\"dark\"] #pwModeInfoStart{background:#e4e9e2;color:#202522}\nhtml[data-pw-theme=\"dark\"] #pwModeInfoStart:hover{background:#f0f3ee}\n#practice .step-number{color:rgba(67,83,71,.65)}\nhtml[data-pw-theme=\"dark\"] #practice .step-number{color:rgba(156,177,156,.56)}\n@media(prefers-contrast:more){\n  #practice .step-number{color:#596d5c}\n  html[data-pw-theme=\"dark\"] #practice .step-number{color:#b5c8b6}\n}\n\n/* Keep the primary action and skip preference visible, with only the educational body scrolling. */\n#pwModeInfoDialog{overflow:hidden;max-height:88dvh}\n#pwModeInfoDialog .practice-info-surface{padding:0;gap:0;max-height:calc(88dvh - 2px);overflow:hidden;background:inherit}\n#pwModeInfoDialog .practice-info-heading{flex:0 0 auto;margin:0;padding:16px 22px 10px}\n#pwModeInfoDialog .pw-intro-scroll{min-height:0;flex:1 1 auto;overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:16px;padding:4px 22px 16px}\n#pwModeInfoDialog .pw-intro-footer{flex:0 0 auto;display:flex;flex-direction:column;gap:10px;padding:12px 22px max(16px,env(safe-area-inset-bottom));border-top:1px solid var(--line);background:inherit}\n#pwModeInfoDialog .pw-intro-footer .pw-intro-preference{border:0;padding:0}\n#practice .timer-shell.is-practice:not(.ending):not(.paused):not(.phase-change) .timer-center{opacity:.72}\n#practice .timer-shell.paused:not(.phase-change) .timer-center{opacity:.82}\n#practice .timer-caption{color:var(--ink);font-size:.68rem;opacity:1}\n@media(max-height:500px){\n #pwModeInfoDialog .practice-info-heading{padding:8px 14px}\n #pwModeInfoDialog .pw-intro-scroll{padding:4px 14px 10px}\n #pwModeInfoDialog .pw-intro-footer{padding:8px 14px;gap:6px}\n}\n";
const actions="        <div class=\"pw-timer-actions\">\n          <button id=\"pauseBtn\" type=\"button\" class=\"secondary pause-btn\" data-i18n=\"practice.pause\">Пауза</button>\n          <button id=\"extendMinuteBtn\" type=\"button\" class=\"secondary pw-extend-minute\" data-i18n=\"practice.extend\" data-i18n-aria-label=\"practice.extend.aria\" aria-label=\"Добавить одну минуту к текущему шагу\" disabled>+1 мин</button>\n        </div>\n";
// One RU editorial corpus for both reader-first and feature-on builds.
const revisedTitles=Object.freeze({"F01":"Вспомни хорошее","F02":"Вспомни трудность","F07":"Вспомни ситуацию","F08":"Вспомни поступок","F09":"Вспомни разногласие"});
const extensionAdvice="Если хочешь уделить текущему шагу больше времени, нажми «+1 мин». Можно добавлять минуты повторно.";
function applyRuEditorial(files){
  const get=p=>String(files.get(p)),set=(p,s)=>files.set(p,s);
  const neutral=s=>s.replace(/В течение минуты (спокойно|побудь|мысленно|поищи)/g,(_,word)=>word[0].toUpperCase()+word.slice(1));
  set('app.js',neutral(get('app.js')));
  set('copy-rotation.js',neutral(get('copy-rotation.js')));
  let html=get('index.html');
  html=replace(html,'Используй эту минуту, чтобы удерживать внимание','Используй это время, чтобы удерживать внимание');
  set('index.html',html);
  const ru=JSON.parse(get('locales/ru.json'));
  for(const key of ['practice.step1.guide','practice.step2.guide','practice.step3.guide','practice.step4.guide'])ru[key]=neutral(ru[key]);
  Object.assign(ru,{
    'practice.extend':'+1 мин',
    'practice.extend.aria':'Добавить одну минуту к текущему шагу',
    'practice.sr.minute.added':'Добавлена одна минута.',
    'practice.minsec':'МИН:СЕК',
    'practice.extend.instructions':extensionAdvice,
    'home.howto.p2':'Используй это время, чтобы удерживать внимание, думать, вспоминать или представлять. Не нужно искать правильный ответ.'
  });
  set('locales/ru.json',JSON.stringify(ru,null,2)+'\n');
  const source=get('pilot-data.js'),offset=source.indexOf('['),catalog=JSON.parse(source.slice(offset).trim().replace(/;$/,''));
  if(catalog.length!==9||!catalog.every((v,i)=>v.id==='F0'+(i+1)&&v.version==='focus-ru-en-v3-20261125'&&v.steps.length===5))throw Error('Pinned RU catalog changed');
  for(const entry of catalog){
    if(revisedTitles[entry.id]){
      if(entry.steps[1].title!=='Вспомни')throw Error('Unexpected step title '+entry.id);
      entry.steps[1].title=revisedTitles[entry.id];
    }
    entry.version='focus-ru-v4-20261127';
  }
  set('pilot-data.js',source.slice(0,offset)+JSON.stringify(catalog,null,2)+';\n');
  set('practice-modes.js',replace(get('practice-modes.js'),'На каждом шаге — 5 секунд подготовки и минута для предложенной умственной работы.','На каждом шаге сначала 5 секунд подготовки, затем минута для упражнения.'));
}
export function applyGuidedExtension(files,{enabled=false}={}){
  const get=p=>String(files.get(p)),set=(p,s)=>files.set(p,s);
  let html=get('index.html');
  html=replace(html,'      <p id="pwModeInfoBody"','      <div class="pw-intro-scroll">\n      <p id="pwModeInfoBody"');
  html=replace(html,'      <label class="pw-intro-preference">','      </div>\n      <div class="pw-intro-footer">\n      <label class="pw-intro-preference">');
  const dialogStart=html.indexOf('<dialog id="pwModeInfoDialog"');
  const dialogEnd=html.indexOf('</dialog>',dialogStart);
  if(dialogStart<0||dialogEnd<dialogStart)throw Error('Intro dialog missing');
  const closeAt=html.lastIndexOf('    </div>',dialogEnd);
  if(closeAt<dialogStart)throw Error('Intro surface end missing');
  html=html.slice(0,closeAt)+'      </div>\n'+html.slice(closeAt);
  set('index.html',html);
  set('practice-modes.js',replace(get('practice-modes.js'),'dialog.scrollTop=0;','dialog.scrollTop=0;dialog.querySelector(".pw-intro-scroll").scrollTop=0;'));
  set('integrated.css',get('integrated.css')+'\n'+styles);
  applyRuEditorial(files);
  if(!enabled)return;
  let app=get('app.js');
  app=replace(app,'let remainingMs = 0;','let remainingMs = 0;\nlet completedActiveSeconds = 0;');
  app=replace(app,"const pauseBtn = $('pauseBtn');","const pauseBtn = $('pauseBtn');\nconst extendBtn = $('extendMinuteBtn');");
  app=replace(app,"function renderTimer() {\n  const ms = left();","function renderTimer() {\n  const ms = left();\n  if(extendBtn)extendBtn.disabled=phase!=='practice'||!interval||transitionLock||ms<=0||v2GuidedSaving;");
  app=replace(app,"timerShell.classList.remove('is-practice', 'ending');","timerShell.classList.remove('is-practice', 'ending','extended');");
  app=replace(app,"  timer.textContent = String(seconds);\n  timerCaption.textContent = i18nText('practice.seconds', 'СЕКУНД');","  const extended=durationMs>PRACTICE*1000;\n  timerShell.classList.toggle('extended',extended);\n  timer.textContent=extended?Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):String(seconds);\n  timerCaption.textContent=extended?i18nText('practice.minsec','МИН:СЕК'):i18nText('practice.seconds','СЕКУНД');");
  app=replace(app,'function updatePhaseVisual() {',extension+'function updatePhaseVisual() {');
  app=replace(app,"  transitionLock = true;\n  practiceContent.classList.remove('entering');","  transitionLock = true;\n  if(extendBtn)extendBtn.disabled=true;\n  practiceContent.classList.remove('entering');");
  app=replace(app,"function startMinute() {\n  transitionLock = true;","function startMinute() {\n  transitionLock = true;\n  if(extendBtn)extendBtn.disabled=true;");
  app=replace(app,"      timerShell.classList.remove('phase-change');\n      transitionLock = false;","      timerShell.classList.remove('phase-change');\n      transitionLock = false;\n      renderTimer();");
  app=replace(app,"  interval = null;\n  clearPending();","  interval = null;\n  if(extendBtn)extendBtn.disabled=true;\n  clearPending();");
  app=replace(app,"    stepIndex = 0;\n    show(practice);","    stepIndex = 0;\n    completedActiveSeconds=0;\n    window.PW_LAST_COMPLETION=null;\n    show(practice);");
  app=replace(app,"    if (stepIndex < STEPS.length - 1) {","    completedActiveSeconds+=durationMs/1000;\n    if(extendBtn)extendBtn.disabled=true;\n    if (stepIndex < STEPS.length - 1) {");
  app=replace(app,"await (await window.PW_PROGRESS_PREVIEW_READY).finishGuided();","await (await window.PW_PROGRESS_PREVIEW_READY).finishGuided(completedActiveSeconds);");
  app=replace(app,"window.PW_COPY_ROTATION?.completeSession?.();","window.PW_COPY_ROTATION?.completeSession?.(completedActiveSeconds);");
  app=replace(app,"pauseBtn.addEventListener('click', pausePractice);","pauseBtn.addEventListener('click', pausePractice);\nextendBtn?.addEventListener('click',extendCurrentMinute);");
  set('app.js',app);
  html=replace(get('index.html'),'        <button id="pauseBtn" type="button" class="secondary pause-btn" data-i18n="practice.pause">Пауза</button>\n',actions);
  html=replace(html,'src="app.js?v=integrated4"','src="app.js?v=guided-extension-1"');
  html=replace(html,'href="integrated.css?v=intro-buttons-2"','href="integrated.css?v=guided-extension-1"');
  html=replace(html,'src="practice-modes.js?v=intro-buttons-2"','src="practice-modes.js?v=guided-extension-1"');
  html=replace(html,'            <p data-i18n="home.howto.p3">','            <p data-i18n="practice.extend.instructions">'+extensionAdvice+'</p>\n            <p data-i18n="home.howto.p3">');
  set('index.html',html);
  // Same dictionary in both modes; only feature-specific help is conditional.
  let modes=replace(get('practice-modes.js'),"Если отвлечёшься, спокойно вернись к заданию.'),","Если отвлечёшься, спокойно вернись к заданию. '+(window.PW_I18N?.t?.('practice.extend.instructions')||"+JSON.stringify(extensionAdvice)+")),");
  modes=replace(modes,'rotation.completeSession=function(){','rotation.completeSession=function(activeSeconds=300){');
  modes=replace(modes,'durationSeconds:focusDemo?null:300','durationSeconds:focusDemo?null:activeSeconds');
  modes=replace(modes,'durationSeconds:300','durationSeconds:activeSeconds');
  modes=replace(modes,'durationSeconds:mettaDemo?null:300','durationSeconds:mettaDemo?null:activeSeconds');
  set('practice-modes.js',modes);
}
