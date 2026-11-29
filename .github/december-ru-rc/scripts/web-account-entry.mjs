// Build-only presentation adapter. No SDK, token, storage or account mutation.
const labels={
  ru:['Мой аккаунт','Войти в аккаунт','Можно тренироваться без аккаунта.','В этой версии история хранится только на этом устройстве. Вход по электронной почте или через Google открывается в новых практиках.'],
  en:['My account','Continue with email','You can practise without an account.'],
  uk:['Мій акаунт','Увійти електронною поштою','Можна тренуватися без акаунта.'],
  es:['Mi cuenta','Continuar con correo electrónico','Puedes practicar sin una cuenta.'],
  'pt-br':['Minha conta','Continuar com e-mail','Você pode praticar sem uma conta.'],
  'pt-pt':['A minha conta','Continuar com email','Podes praticar sem uma conta.'],
  fr:['Mon compte','Continuer par e-mail','Tu peux pratiquer sans compte.'],
  id:['Akun saya','Lanjutkan dengan email','Kamu bisa berlatih tanpa akun.']
};
export const accountEntryCSS=`
#home .pw-web-account-entry{box-sizing:border-box;width:100%;min-width:0;max-width:100%;margin:12px auto 0;padding:14px 16px;border:1px solid var(--line);border-radius:18px;background:var(--surface,var(--bg));color:var(--ink,var(--text));text-align:start}
#home .pw-web-account-entry[hidden],#home .pw-web-account-entry [hidden]{display:none!important}
#home .pw-web-account-entry h2{margin:0;font:inherit;font-size:1.06rem;line-height:1.35;font-weight:680}
#home .pw-web-account-entry p{margin:6px 0 0;color:var(--muted);font-size:.83rem;line-height:1.5;overflow-wrap:anywhere}
#home .pw-web-account-entry .pw-web-account-actions{display:grid;gap:8px;min-width:0;margin-top:12px}
#home .pw-web-account-entry :is(button,a){display:flex;align-items:center;justify-content:center;box-sizing:border-box;width:100%;min-height:44px;margin:0;padding:9px 12px;border:1px solid var(--line);border-radius:999px;background:var(--bg);color:var(--ink,var(--text));font:inherit;font-size:.85rem;font-weight:600;line-height:1.35;text-align:center;text-decoration:none;overflow-wrap:anywhere;cursor:pointer}
#home .pw-web-account-entry .pw-ru-google-entry{background:#fff;color:#1f1f1f;border-color:#747775;font-family:"Google Sans",Arial,sans-serif;font-size:14px;line-height:20px;font-weight:500;gap:10px;padding:10px 12px}
#home .pw-web-account-entry .pw-ru-google-entry[aria-disabled=true]{opacity:.55;pointer-events:none}
#home .pw-web-account-entry :is(button,a):focus-visible{outline:2px solid var(--accent-text,var(--text));outline-offset:3px}
#home .pw-web-account-entry .pw-web-account-guest{font-size:.75rem;margin-top:8px}
#home .pw-web-account-entry[data-account-mode="account"]{padding-block:12px}
#home .pw-web-account-entry[data-account-mode="account"] .pw-web-account-actions{margin-top:8px}
@media(min-width:760px){#home .pw-web-account-entry{display:grid;grid-template-columns:minmax(0,1fr) minmax(200px,290px);align-items:center;gap:4px 18px}#home .pw-web-account-entry .pw-web-account-actions{margin:0;grid-column:2;grid-row:1/3}#home .pw-web-account-entry .pw-web-account-guest{grid-column:1;margin-top:0}}
@media(max-width:359px){#home .pw-web-account-entry{padding:12px}}
`;
function once(source,from,to){if(source.split(from).length!==2)throw Error('Account entry anchor changed: '+from);return source.replace(from,()=>to);}
// The component only relocates an existing button or links to the explicit classic account route.
// Its generated source is deliberately independent of Auth and local data.
export function mountWebAccountEntry({action,manage,anchor=document.getElementById('pwModeChoose'),doc=document,id='pwWebAccountEntry'}){
  if(!anchor||!action)throw Error('Missing account entry target');
  const entry=doc.createElement('section');entry.id=id;entry.className='pw-web-account-entry';entry.hidden=true;
  const intro=doc.createElement('div'),title=doc.createElement('h2'),lead=doc.createElement('p');
  title.id=id+'Title';entry.setAttribute('aria-labelledby',title.id);intro.append(title,lead);
  const actions=doc.createElement('div');actions.className='pw-web-account-actions';actions.append(action);if(manage)actions.append(manage);
  const guest=doc.createElement('p');guest.className='pw-web-account-guest';entry.append(intro,actions,guest);anchor.before(entry);
  function render({signedIn=false,unavailable=false,heading='',description='',guestText='',actionText='',manageText=''}){
    entry.dataset.accountMode=signedIn?'account':'guest';title.textContent=heading;lead.textContent=description;lead.hidden=!description;guest.textContent=guestText;guest.hidden=!guestText;
    action.textContent=actionText;action.hidden=!!manage&&signedIn&&!unavailable; // Root uses one button; Focus has a root link and a separate manage button.
    if(manage){manage.textContent=manageText;manage.hidden=!signedIn||unavailable;}
    entry.hidden=false;
  }
  return Object.freeze({entry,render});
}
// Roll out the new account card to RU only. Retain the original button,
// handler and position in the other seven locale shells.
export function createScopedRootAccountEntry({action,originalParent,anchor,doc=document}){
  let view=null;
  return function select(locale){
    if(locale!=='ru'||!anchor){
      if(view){
        if(action.parentNode!==originalParent)originalParent.insertBefore(action,originalParent.firstChild);
        view.entry.hidden=true;
      }
      return null;
    }
    if(!view)view=mountWebAccountEntry({action,anchor,doc});
    else if(!view.entry.contains(action))view.entry.querySelector('.pw-web-account-actions').append(action);
    return view;
  };
}

export function patchRootAccountEntry(source){
  if(source.includes('function mountWebAccountEntry('))throw Error('Account entry already patched');
  const mount=mountWebAccountEntry.toString();
  source=once(source,"  document.head.appendChild(style);","  style.textContent += "+JSON.stringify(accountEntryCSS)+";\n  document.head.appendChild(style);");
  const at="  else homeRestoreWrap.hidden = true;";
  source=once(source,at,at+"\n  "+mount+"\n  const pwWebAccountLabels="+JSON.stringify(labels)+";\n  "+createScopedRootAccountEntry.toString()+"\n  const selectRootAccountEntry=createScopedRootAccountEntry({action:homeRestoreBtn,originalParent:homeRestoreWrap,anchor:document.getElementById('pwModeChoose')});\n");
  const render="    homeRestoreBtn.hidden = false;";
  return once(source,render,render+"\n    const pwWebAccount=selectRootAccountEntry(localeCode());\n    const accountLabels=pwWebAccountLabels[localeCode()]||pwWebAccountLabels.en;\n    pwWebAccount?.render({signedIn,heading:signedIn?accountLabels[0]:copyText.saveTitle,description:signedIn?'':accountLabels[3]||copyText.saveBody,guestText:signedIn?'':accountLabels[2],actionText:signedIn?copyText.manage:accountLabels[1]});");
}
export const focusHomeLayoutCSS="\n/* RU Focus Home: practice catalog, progress, then verified account. */\n#home #pwV2AccountPanel.pw-focus-account-details{box-sizing:border-box;width:100%;max-width:none;margin:0;padding:0 14px 14px;text-align:start}\n#home #pwV2AccountPanel.pw-focus-account-details:not([open]){display:none!important}\n#home #pwV2AccountPanel.pw-focus-account-details>summary{padding-inline:0}\n#home #pwV2AccountPanel.pw-focus-account-details a{overflow-wrap:anywhere}\n#home #pwFocusProgressExport[hidden]{display:none!important}\n";
export function mountFocusHomeLayout({root,account,controls,doc=document}){
  const entry=doc.getElementById('pwFocusAccountEntry');
  const choose=doc.getElementById('pwModeChoose');
  const library=doc.getElementById('pilotLibrary');
  const horizon=doc.getElementById('pwWorldPreview');
  const exportButton=doc.getElementById('pwV2Export');
  if(!entry||!choose||!library||!horizon||!exportButton||!account.contains(exportButton)||
     [entry,choose,library,horizon].some(node=>node.parentNode!==root.parentNode))throw Error('Missing Focus Home layout target');
  // The actual catalog (including all Focus groups and the existing intro
  // preference tool) stays together above progress. Keep the same DOM nodes.
  horizon.before(root);
  const exportNext=exportButton.nextElementSibling;
  const exportBox=doc.createElement('div');
  exportBox.id='pwFocusProgressExport';
  exportBox.hidden=true;
  const exportNotice=doc.createElement('p');
  exportNotice.id='pwFocusExportNotice';exportNotice.setAttribute('role','status');exportNotice.hidden=true;
  exportBox.append(exportNotice);controls.insertBefore(exportBox,account);
  function render(state){
    // Account verification/recovery remains prominent. Never infer identity
    // from cached totals or from the position of a card.
    if(state?.transitioning)return;
    const verified=state?.signedIn===true&&!state.unavailable&&!state.deletionPending;
    if(verified){
      if(entry.previousElementSibling!==root)root.after(entry);
      if(account.parentNode===controls){
        account.open=false;
        account.classList.add('pw-my-progress','pw-focus-account-details');
        entry.after(account);
        exportBox.insertBefore(exportButton,exportNotice);
      }
      exportBox.hidden=false;
    }else{
      if(entry.nextElementSibling!==choose)choose.before(entry);
      if(account.parentNode!==controls){
        account.open=false;
        account.classList.remove('pw-my-progress','pw-focus-account-details');
        account.insertBefore(exportButton,exportNext);
        controls.append(account);
      }
      exportNotice.textContent='';exportNotice.hidden=true;exportBox.hidden=true;
    }
  }
  return render;
}

// Only the pinned RU Focus release uses this layout; classic/native shells stay unchanged.
export function patchFocusHomeLayout(source){
  if(source.includes('function mountFocusHomeLayout('))throw Error('Focus Home layout already patched');
  source=once(source,'export function mountMyProgress(',mountFocusHomeLayout.toString()+'\nexport function mountMyProgress(');
  source=once(source,"  rememberOpen(root,'main');rememberOpen(settings,'settings');rememberOpen(account,'account');","  rememberOpen(root,'main');rememberOpen(settings,'settings');rememberOpen(account,'account');\n  const layout=mountFocusHomeLayout({root,account,controls});");
  return once(source,'    const state=getAccount(),prefs=getPreferences();','    const state=getAccount(),prefs=getPreferences();\n    layout(state);');
}

export function patchFocusAccountEntry(source){
  if(source.includes('function mountWebAccountEntry('))throw Error('Account entry already patched');
  const mount=mountWebAccountEntry.toString();
  const at="  const el=id=>document.getElementById(id);";
  source=once(source,at,at+"\n  "+mount+`\n  // Every RU account action stays in the new version: the stable account page
  // is the only sign-in, recovery and deletion surface. Never route to classic.
  const pwRootLogin=document.createElement('a');pwRootLogin.href='/ru-account.html?method=email';
  // A visible message inside the card itself, not only in the collapsed panel.
  const pwAccountNotice=document.createElement('p');pwAccountNotice.id='pwFocusAccountNotice';pwAccountNotice.className='pw-web-account-guest';pwAccountNotice.setAttribute('role','status');pwAccountNotice.hidden=true;
  const pwAccountNavigate=(href,fallback)=>{if(navigator.onLine===false){const message='Для входа и управления аккаунтом нужен интернет. Тренироваться можно и без него.';notice(message);pwAccountNotice.textContent=message;pwAccountNotice.hidden=false;return;}pwAccountNotice.hidden=true;void action(async()=>{location.assign(href);googleNavigating=true;},fallback,{transition:true});};
  window.addEventListener('online',()=>{pwAccountNotice.hidden=true;render();});window.addEventListener('offline',()=>render());
  pwRootLogin.addEventListener('click',event=>{event.preventDefault();pwAccountNavigate(pwRootLogin.href,'Account verification unavailable. Prior account data remains separate.');});
  const pwAccountManage=document.createElement('button');pwAccountManage.type='button';
  pwAccountManage.setAttribute('aria-controls',panel.id);pwAccountManage.setAttribute('aria-expanded',String(panel.open));
  panel.addEventListener('toggle',()=>pwAccountManage.setAttribute('aria-expanded',String(panel.open)));
  pwAccountManage.onclick=()=>{const progress=document.getElementById('pwMyProgress');if(progress?.contains(panel))progress.open=true;panel.open=true;pwAccountManage.setAttribute('aria-expanded','true');panel.querySelector('summary')?.focus();};
  const pwFocusAccount=mountWebAccountEntry({action:pwRootLogin,manage:pwAccountManage,id:'pwFocusAccountEntry'});
  pwFocusAccount.entry.append(pwAccountNotice);
  const pwGoogleLink=document.createElement('a');pwGoogleLink.href='/ru-account.html?start=1';pwGoogleLink.textContent='Войти через Google';pwGoogleLink.className='pw-ru-google-entry';pwGoogleLink.hidden=true;
  pwFocusAccount.entry.querySelector('.pw-web-account-actions').prepend(pwGoogleLink);\n  const pwWebSettings=document.createElement('a');pwWebSettings.href='/ru-account.html';pwWebSettings.textContent='Настройки аккаунта и удаление';pwWebSettings.hidden=true;panel.append(pwWebSettings);\n  pwWebSettings.addEventListener('click',event=>{event.preventDefault();pwAccountNavigate(pwWebSettings.href,'Account verification unavailable. Prior account data remains separate.');});
  pwGoogleLink.addEventListener('click',event=>{event.preventDefault();pwAccountNavigate(pwGoogleLink.href,'Google sign-in unavailable. You can still use email.');});
`);
  // Export remains in My Progress, with the original action and feedback.
  const notice="  const notice=msg=>{noticeSource=msg;el('pwV2AccountNotice').textContent=t(msg);};";
  source=once(source,notice,"  const syncExportNotice=()=>{const node=el('pwFocusExportNotice');if(!node)return;const isExport=typeof noticeSource==='string'&&(noticeSource.startsWith('Local copy prepared for download.')||noticeSource.startsWith('Progress export failed.'));node.textContent=isExport?t(noticeSource):'';node.hidden=!isExport;};\n  const notice=msg=>{noticeSource=msg;el('pwV2AccountNotice').textContent=t(msg);syncExportNotice();};");
  source=once(source,"    localizeProgress(panel);el('pwV2AccountNotice').textContent=t(noticeSource);","    localizeProgress(panel);el('pwV2AccountNotice').textContent=t(noticeSource);syncExportNotice();");
  const render="    stateText.dataset.state=key;stateText.textContent=message;";
  return once(source,render,render+`\n    pwFocusAccount.render({signedIn:s.signedIn,unavailable:s.unavailable,heading:s.signedIn||s.unavailable?'Мой аккаунт':'Сохранить прогресс',description:s.signedIn?t(({synced:'Cloud synchronized',syncing:'Synchronizing…',pending:'Saved locally · cloud not confirmed',paused:'Recording paused',unavailable:'Verify account'})[key]||'Verify account'):s.unavailable?(navigator.onLine===false?'Нет интернета: аккаунт не проверен. Тренироваться можно, но новые тренировки сейчас не записываются. История аккаунта защищена и вернётся после проверки.':'Аккаунт не проверен. Новые тренировки не записываются, история аккаунта защищена. Открой «Мой аккаунт», чтобы проверить вход.'):'Войди, чтобы история сохранялась в аккаунте и восстанавливалась на других устройствах.',guestText:s.signedIn||s.unavailable?'':'Можно тренироваться без аккаунта.',actionText:s.unavailable?'Проверить аккаунт':cfg.googleEnabled===true?'Войти по электронной почте':'Войти в аккаунт',manageText:'Управление аккаунтом'});\n    pwGoogleLink.hidden=cfg.googleEnabled!==true||s.signedIn||s.unavailable;\n    pwGoogleLink.setAttribute('aria-disabled',disabled?'true':'false');\n    pwRootLogin.href=s.unavailable?'/ru-account.html':'/ru-account.html?method=email';
    pwRootLogin.setAttribute('aria-disabled',disabled?'true':'false');
    // Previous-version email sessions are managed (sign-out, sign in again) on the same page.
    pwWebSettings.hidden=!s.signedIn||s.unavailable;`);
}
