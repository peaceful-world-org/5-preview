import {hardenFocusFeedbackRecording} from './focus-feedback-recording.mjs';
// Focus RU completion: reuse prepared Web services without changing providers or the ledger.
export function applyFocusCompletionServices(files,{feedback,aiGuide,ruConfig}){
  const next=new Map(files);
  function check(ok,label){if(!ok)throw Error("Focus completion services: "+label);}
  function replace(s,a,b,n=1){check(typeof s==="string"&&s.split(a).length===n+1,"source anchor changed: "+a.slice(0,100));return s.split(a).join(b);}
  const get=path=>{check(next.has(path),"missing "+path);return String(next.get(path));};
  const set=(path,value)=>next.set(path,value);
  check(!next.has("feedback.js")&&!next.has("ai-guide.js"),"overlay already applied");
  check(typeof feedback==="string"&&typeof aiGuide==="string","prepared Web service assets required");
  check(typeof ruConfig?.ai?.agentId==="string"&&ruConfig.ai.agentId.startsWith("agent_"),"missing approved RU agent");
  check(ruConfig.links?.support==="https://peaceful-world.org/help/ru"&&ruConfig.privacy==="/privacy.html","unexpected RU links");
  check(aiGuide.includes("if (!await requestConsent() || surface !== activeWidgetSurface()) return;")&&aiGuide.includes("let cancelConsent = null;"),"use consent-aware prepared Web AI asset, never raw classic AI");
  check(feedback.includes("/functions/v1/submit-feedback")&&feedback.includes("https://iugzwpsjtciyetlomkjo.supabase.co"),"unexpected feedback service");
  let html=get("index.html");
  html=replace(html,`          <button id="feedbackBtn" hidden style="display:none!important" type="button" class="done-action" data-i18n="done.feedback">Поделиться впечатлением</button>
          <nav id="pwWorldDoneActions" class="pw-world-tools" aria-label="More actions after practice">
            <span id="pwWebAiDone"></span>
            <a id="supportBtn" class="pw-world-tool" href="https://peaceful-world.org/help" data-i18n-link="support" target="_blank" rel="noopener noreferrer">Support</a>
            <button id="shareBtn" class="pw-world-tool" type="button" data-i18n="done.share">Поделиться</button>
          </nav>`,`          <nav id="pwWorldDoneActions" class="pw-world-tools" aria-label="Действия после тренировки">
            <button id="shareBtn" class="pw-world-tool" type="button" data-i18n="done.share">Поделиться</button>
            <button id="feedbackBtn" type="button" class="pw-world-tool" data-i18n="done.feedback">Оставить отзыв</button>
            <span id="pwWebAiDone"></span>
            <a id="supportBtn" class="pw-world-tool" href="https://peaceful-world.org/help/ru" data-i18n-link="support" target="_blank" rel="noopener noreferrer">Поддержать проект</a>
          </nav>`);
  html=replace(html,'<div class="pw-world-done-meta">','<div class="pw-world-done-meta" hidden>');
  html=replace(html,'  <script src="web-vnext/world.js?v=2"></script>','  <script src="feedback.js"></script>\n  <script src="ai-guide.js"></script>\n  <script src="web-vnext/world.js?v=2"></script>');
  // Match the exact pinned pilot CSP, without relaxing its other directives.
  // Official widget embed and public API/WebSocket only. No provider request is
  // initiated by this change: the existing consent-first loader remains required.
  html=replace(html,"script-src 'self' 'unsafe-inline';","script-src 'self' 'unsafe-inline' https://unpkg.com/@elevenlabs/convai-widget-embed;");
  html=replace(html,"connect-src 'self' https://iugzwpsjtciyetlomkjo.supabase.co;","connect-src 'self' https://iugzwpsjtciyetlomkjo.supabase.co https://api.elevenlabs.io wss://api.elevenlabs.io;");
  set("index.html",html);
  set("pilot-v2.css",replace(get("pilot-v2.css"),"#done .pw-world-done-tools,",""));
  set("integrated.css",replace(get("integrated.css"),"#pwWorldShareBtn,#shareBtn,#feedbackBtn,#pwWebAiHome,#pwWebAiDone,","#pwWorldShareBtn,#pwWebAiHome,")+`
/* Completion services: primary exit remains independent of voluntary actions. */
#done .pw-world-done-tools {display:flex;flex-direction:column;align-items:stretch;width:100%;max-width:420px;gap:8px;margin:12px auto 0}
#done #pwWorldDoneActions {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;width:100%}
#done #pwWorldDoneActions .pw-world-tool {box-sizing:border-box;min-width:0;width:100%;min-height:44px;display:flex;align-items:center;justify-content:center;text-align:center;white-space:normal;overflow-wrap:anywhere;margin:0;padding:8px 6px}
#done #pwWorldDoneActions [hidden],#done .pw-world-done-meta[hidden],#done .pw-world-status[hidden] {display:none!important}
#done #pwWebAiDone:empty {display:none}
#done #pwWorldDoneActions .pw-world-tool:focus-visible {outline:2px solid var(--ink);outline-offset:2px}
@media(max-width:340px){#done #pwWorldDoneActions {gap:6px}#done #pwWorldDoneActions .pw-world-tool {font-size:.77rem;padding-inline:4px}}
`);
  const ru=JSON.parse(get("locales/ru.json"));
  check(ru["done.feedback"]==="Поделиться впечатлением","unexpected feedback label");
  ru["done.feedback"]="Оставить отзыв";
  set("locales/ru.json",JSON.stringify(ru,null,2)+"\n");
  const registry=JSON.parse(get("locales/index.json"));
  check(registry.locales.ru.links.support===ruConfig.links.support,"RU support configuration differs");
  registry.locales.ru.ai={...ruConfig.ai};
  set("locales/index.json",JSON.stringify(registry,null,2)+"\n");
  const worldText=get("web-vnext/copy.js"),offset=worldText.indexOf("=");
  const world=JSON.parse(worldText.slice(offset+1).trim().replace(/;$/,""));
  world.ru.supportLabel="Поддержать проект";world.ru.doneActionsAria="Действия после тренировки";
  set("web-vnext/copy.js",worldText.slice(0,offset+1)+" "+JSON.stringify(world)+";\n");
  set("app.js",replace(get("app.js"),`function shareUrl() {
  const url = new URL(SHARE_URL);
  const locale = currentLocale();
  if (window.PW_DRAFT_LOCALES?.[locale] && window.PW_I18N?.isPreview) {
    url.protocol = location.protocol;
    url.host = location.host;
  }
  if (locale) url.searchParams.set('lang', locale);
  return url.toString();
}`,`function shareUrl() {
  return 'https://5.peaceful-world.org/?lang=ru';
}`));
  feedback=replace(feedback,`    const freeCompletion = window.PW_LAST_COMPLETION?.mode === 'free';
    const practiceNumber = freeCompletion ? null : rotation?.lastCompletedPracticeNumber;
    return {
      version: rotation?.lastCompletedCopyVersion || rotation?.copyVersion || currentCopyVersion(),
      key: rotation?.lastCompletedSetId || rotation?.currentSetId || '',
      locale: rotation?.lastCompletedLocale || rotation?.currentLocale || currentLocale(),
      practiceNumber: Number.isSafeInteger(practiceNumber) && practiceNumber > 0 ? practiceNumber : null
    };`,`    const last = window.PW_LAST_COMPLETION;
    const guided = Boolean(last && !last.demo && last.mode !== 'free');
    const practiceNumber = guided ? last.practiceNumber : null;
    return {
      version: guided ? rotation?.lastCompletedCopyVersion || currentCopyVersion() : currentCopyVersion(),
      key: guided ? rotation?.lastCompletedSetId || '' : '',
      locale: guided ? rotation?.lastCompletedLocale || currentLocale() : currentLocale(),
      practiceNumber: Number.isSafeInteger(practiceNumber) && practiceNumber > 0 ? practiceNumber : null
    };`);
  feedback=replace(feedback,"data.append('page_url', location.href.slice(0, 600));","data.append('page_url', 'https://5.peaceful-world.org/?lang=ru');");
  feedback=replace(feedback,"  let cancelPendingRecording = false;","  let cancelPendingRecording = false;\n  let submitGeneration = 0;\n  let activeSubmit = null;");
  feedback=replace(feedback,"  function restoreForm() {\n    success.hidden = true;","  function restoreForm() {\n    submitGeneration += 1;\n    activeSubmit?.abort();\n    activeSubmit = null;\n    submit.disabled = false;\n    submit.textContent = i18nText('feedback.submit', 'Отправить');\n    success.hidden = true;");
  feedback=replace(feedback,"    event.preventDefault();\n    setStatus();","    event.preventDefault();\n    if (activeSubmit || submit.disabled) return;\n    setStatus();");
  feedback=replace(feedback,"    const controller = new AbortController();\n    const submitTimeout","    const generation = ++submitGeneration;\n    const controller = new AbortController();\n    activeSubmit = controller;\n    const submitTimeout");
  feedback=replace(feedback,"      resetForm();\n      showSuccess();","      if (generation !== submitGeneration) return;\n      resetForm();\n      showSuccess();");
  feedback=replace(feedback,"      console.error('Feedback submit failed', error);","      if (generation !== submitGeneration) return;\n      console.error('Feedback submit failed', error);");
  feedback=replace(feedback,"      clearTimeout(submitTimeout);\n      submit.disabled = false;\n      submit.textContent = i18nText('feedback.submit', 'Отправить');","      clearTimeout(submitTimeout);\n      if (generation === submitGeneration) {\n        activeSubmit = null;\n        submit.disabled = false;\n        submit.textContent = i18nText('feedback.submit', 'Отправить');\n      }");
  feedback=hardenFocusFeedbackRecording(feedback);
  set("feedback.js",feedback);
  aiGuide=replace(aiGuide,"  let pendingRequestSurface = '';","  let pendingRequestSurface = '';\n  let consentSurface = '';");
  const start=aiGuide.indexOf("  function ensureWidgetScript() {"),end=aiGuide.indexOf("  function unmountWidget() {",start);
  check(start>=0&&end>start,"AI loader boundaries");
  aiGuide=aiGuide.slice(0,start)+`  function ensureWidgetScript() {
    if (!currentAgentId()) return Promise.resolve(false);
    if (customElements.get('elevenlabs-convai')) return Promise.resolve(true);
    if (widgetScriptPromise) return widgetScriptPromise;
    const existing = document.querySelector('script[data-pw-elevenlabs-widget="1"]');
    if (existing) existing.remove();
    widgetScriptPromise = new Promise(resolve => {
      const script = document.createElement('script');
      script.src = WIDGET_SRC;
      script.async = true;
      script.type = 'text/javascript';
      script.dataset.pwElevenlabsWidget = '1';
      let finished = false;
      const finish = ready => {
        if (finished) return;
        finished = true;
        clearTimeout(timeout);
        if (!ready) {
          script.remove();
          widgetScriptPromise = null;
        }
        resolve(ready);
      };
      const timeout = setTimeout(() => finish(false), 12000);
      script.addEventListener('load', () => finish(Boolean(customElements.get('elevenlabs-convai'))), {once:true});
      script.addEventListener('error', () => finish(false), {once:true});
      document.head.appendChild(script);
    });
    return widgetScriptPromise;
  }

  function showGuideStatus(surface, failed) {
    const node = document.getElementById(surface === 'done' ? 'pwWebAiDoneNote' : 'pwWebAiHomeNote');
    if (!node) return;
    node.setAttribute('role','status');
    node.setAttribute('aria-live','polite');
    node.textContent = failed ? 'Не удалось открыть AI-проводника. Проверь интернет и попробуй ещё раз.' : '';
    node.hidden = !failed;
  }

`+aiGuide.slice(end);
  aiGuide=replace(aiGuide,"    if (!await requestConsent() || surface !== activeWidgetSurface()) return;",`    if (pendingRequestSurface) return;
    consentSurface = surface;
    let accepted;
    try { accepted = await requestConsent(); }
    finally { consentSurface = ''; }
    if (!accepted || surface !== activeWidgetSurface() || practice?.classList.contains('active')) return;
    showGuideStatus(surface, false);`);
  aiGuide=replace(aiGuide,"    if (!surface) cancelConsent?.();","    if (!surface || (consentSurface && consentSurface !== surface)) cancelConsent?.();");
  aiGuide=replace(aiGuide,"      if (!ready || token !== pendingRequestToken) return;\n      if (surface !== activeWidgetSurface() || practice?.classList.contains('active')) return;\n      mountWidget(surface);",`      if (token !== pendingRequestToken || surface !== activeWidgetSurface() || practice?.classList.contains('active')) return;
      if (!ready || !mountWidget(surface)) showGuideStatus(surface, true);`);
  aiGuide=replace(aiGuide,"          unmountWidget();\n          if (!startBtn) return { ok:false, reason:'start-button-missing' };",`          unmountWidget();
          if (surface === 'done') {
            const back = document.getElementById('pwModeBack');
            if (!back || activeWidgetSurface() !== 'done') return { ok:false, reason:'selection-unavailable' };
            back.click();
            return { ok:true, target:'practice-selection' };
          }
          if (!startBtn) return { ok:false, reason:'start-button-missing' };`);
  aiGuide=replace(aiGuide,"    report.hidden = !aiConversationStarted ||\n      !document.querySelector('elevenlabs-convai') ||","    const activeWidget = document.querySelector('elevenlabs-convai');\n    if (!activeWidget) aiConversationStarted = false;\n    report.hidden = !aiConversationStarted ||\n      !activeWidget ||");
  set("ai-guide.js",aiGuide);
  for(const [path,value] of next)files.set(path,value);
}
