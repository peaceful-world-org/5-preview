edit('ai-guide.js', [
  ["      if (privacyRow) privacyRow.insertAdjacentElement", `      const slot = document.getElementById('pwWebAiHome');
      if (slot) {
        slot.replaceWith(homeTrigger);
        homeTrigger.classList.add('pw-world-tool');
      } else if (privacyRow) privacyRow.insertAdjacentElement`],
  ["      if (supportBtn) supportBtn.insertAdjacentElement", `      const slot = document.getElementById('pwWebAiDone');
      if (slot) {
        slot.replaceWith(doneTrigger);
        doneTrigger.classList.add('pw-world-tool');
      } else if (supportBtn) supportBtn.insertAdjacentElement`],
  ['  async function requestGuide(surface) {', () => sourceText('ai-consent.inc.js') + '\n  async function requestGuide(surface) {'],
  [/^    if \(surface !== activeWidgetSurface\(\) \|\| practice\?\.classList\.contains\('active'\)\) return;/m, `    if (!currentAgentId() || cancelConsent || surface !== activeWidgetSurface() || practice?.classList.contains('active')) return;
    if (!await requestConsent() || surface !== activeWidgetSurface()) return;`],
  ["    if (pendingRequestSurface && pendingRequestSurface !== surface) {", `    if (!surface) cancelConsent?.();
    if (pendingRequestSurface && pendingRequestSurface !== surface) {`],
  ["  document.addEventListener('pw:locale-changed', () => {\n    pendingRequestToken", `  document.addEventListener('pw:locale-changed', () => {
    cancelConsent?.();
    pendingRequestToken`],
  ["done.querySelector('#pwModeRoadmap')) return;", "done.querySelector('#pwModeRoadmap') || done.querySelector('#pwWorldDoneOpen')) return;"]
]);
