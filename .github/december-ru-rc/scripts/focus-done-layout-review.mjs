// Restore the approved compact completion hierarchy for the guest review.
// This is a separate layout-only review overlay; R3 wording and all runtime
// services/history/privacy boundaries remain those of the approved source head.
export function applyDoneLayoutReview(files){
  const one=(s,a,b)=>{if(s.split(a).length!==2)throw Error('Done layout anchor drift: '+a.slice(0,90));return s.replace(a,()=>b)};
  let html=files.get('index.html');
  const map='<button type="button" id="pwWorldDoneOpen" class="pw-world-tool">Explore the roadmap</button>';
  html=one(html,'            '+map+'\n','');
  html=one(html,'<div class="pw-world-done-meta" hidden>','<div class="pw-world-done-meta">');
  const oldNav=`          <nav id="pwWorldDoneActions" class="pw-world-tools" aria-label="Действия после тренировки">
            <button id="shareBtn" class="pw-world-tool" type="button" data-i18n="done.share">Поделиться</button>
            <button id="feedbackBtn" type="button" class="pw-world-tool" data-i18n="done.feedback">Оставить отзыв</button>
            <span id="pwWebAiDone"></span>
            <a id="supportBtn" class="pw-world-tool" href="https://peaceful-world.org/help/ru" data-i18n-link="support" target="_blank" rel="noopener noreferrer">Поддержать проект</a>
          </nav>`;
  html=one(html,oldNav,`          ${map}
          <nav id="pwWorldDoneActions" class="pw-world-tools" aria-label="Действия после тренировки">
            <button id="feedbackBtn" type="button" class="pw-world-tool" data-i18n="done.feedback">Оставить отзыв</button>
            <span id="pwWebAiDone"></span>
            <a id="supportBtn" class="pw-world-tool" href="https://peaceful-world.org/help/ru" data-i18n-link="support" target="_blank" rel="noopener noreferrer">Поддержать проект</a>
            <button id="shareBtn" class="pw-world-tool" type="button" data-i18n="done.share">Поделиться</button>
          </nav>`);
  files.set('index.html',html);
  files.set('integrated.css',files.get('integrated.css')+`
/* Completion review: old roadmap action, equal secondary cells, compact footer.
   Override the inherited pilot's full-width AI row and standalone feedback style. */
#done .pw-world-done-tools {
  width:var(--done-content,min(100%,440px));max-width:440px;
  align-items:stretch;gap:4px;
}
#done .pw-world-done-tools > #pwWorldDoneOpen {
  align-self:center;max-width:100%;margin:0 auto;
}
#done #pwWorldDoneActions {grid-auto-rows:1fr}
#done #pwWorldDoneActions > .pw-world-tool {
  grid-column:auto;grid-row:auto;justify-self:stretch;align-self:stretch;
  width:100%;min-height:44px;margin:0;transition:none;
  color:var(--muted);background:transparent;text-decoration:none;
  font:inherit;font-size:.81rem;font-weight:620;line-height:1.35;
}
#done #pwWorldDoneActions > #feedbackBtn {
  color:var(--muted);text-decoration:none;margin:0;padding:8px 6px;
}
#done #pwWorldDoneActions > .pw-world-tool:is(:hover,:focus-visible),
#done #pwWorldDoneActions > #feedbackBtn:is(:hover,:focus-visible) {
  color:var(--ink);background:var(--accent-soft);
}
#done .pw-world-done-tools > .pw-world-done-meta {
  display:flex;flex-wrap:wrap;justify-content:center;align-items:center;
  gap:0 12px;border-top:1px solid var(--line);padding-top:2px;margin-top:3px;
}
#done .pw-world-done-tools > .pw-world-done-meta .pw-world-tool {
  font-size:.75rem;font-weight:500;min-height:44px;max-width:100%;
}
@media(max-width:340px) {
  #done #pwWorldDoneActions > .pw-world-tool {font-size:.77rem;padding-inline:4px}
  #done .pw-world-done-tools > .pw-world-done-meta {gap:0 6px}
}
`);
  return files;
}
