// Focus-only recording lifecycle. Existing classic/native feedback remains unchanged.
export function hardenFocusFeedbackRecording(feedback){
  const replace=(s,a,b)=>{if(s.split(a).length!==2)throw Error('Focus feedback recording anchor: '+a.slice(0,100));return s.replace(a,()=>b)};
  feedback=replace(feedback,'  let chunks = [];\n','');
  feedback=replace(feedback,'  let cancelPendingRecording = false;','  let recordingEpoch = 0;\n  let recordingFinalizing = false;');
  const start=feedback.indexOf('  function clearAudio() {'),end=feedback.indexOf("  audioPlayBtn?.addEventListener('click'",start);
  if(start<0||end<=start||!feedback.slice(start,end).includes("audioDelete?.addEventListener('click', clearAudio);"))throw Error('Focus feedback capture boundaries changed');
  const capture=`  const recordingSupported = () => Boolean(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
  const feedbackScreen = $('feedback');
  const captureAllowed = () => feedbackScreen.classList.contains('active') && !document.hidden && success.hidden && !activeSubmit;

  function clearAudio() {
    // Invalidate pending permissions and queued recorder events before stopping.
    // The old stop callback must never resurrect a discarded recording.
    recordingEpoch += 1;
    recordingStarting = recordingFinalizing = false;
    const previous = recorder;
    recorder = null;
    clearRecordingTimers();
    if (previous && previous.state !== 'inactive') {
      try { previous.stop(); } catch (_) {}
    }
    releaseStream();
    resetPlayer();
    audioBlob = null;
    recordedSeconds = 0;
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    audioUrl = null;
    audioPlayer.removeAttribute('src');
    audioPlayer.load();
    audioPreview.hidden = true;
    feedbackAudio?.classList.remove('recording', 'recorded');
    recordBtn.classList.remove('recording');
    recordBtn.disabled = !recordingSupported();
    recordBtn.textContent = i18nText('feedback.voice.record', 'Записать голос');
    audioDuration.textContent = '0:00';
    audioStatus.textContent = i18nText('feedback.voice.initial', 'До 2 минут. Запись не отправится, пока ты не нажмёшь «Отправить».');
  }

  async function startRecording() {
    if (recordingStarting || recordingFinalizing || recorder || !captureAllowed()) return;
    setStatus();
    if (!recordingSupported()) {
      audioStatus.textContent = i18nText('feedback.audio.unavailable', 'На этом устройстве запись голоса недоступна. Можно написать текст.');
      recordBtn.disabled = true;
      return;
    }
    // An explicit rerecord replaces the previous audio draft, never sends it.
    clearAudio();
    const epoch = recordingEpoch;
    recordingStarting = true;
    recordBtn.disabled = true;
    try {
      const nextStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (epoch !== recordingEpoch || !captureAllowed()) {
        nextStream.getTracks().forEach(track => track.stop());
        if (epoch === recordingEpoch) clearAudio();
        return;
      }
      stream = nextStream;
      const mimeType = preferredMimeType();
      const current = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recorder = current;
      const chunks = [];
      const currentCapture = () => epoch === recordingEpoch && recorder === current;

      current.addEventListener('dataavailable', event => {
        if (currentCapture() && event.data?.size) chunks.push(event.data);
      });
      current.addEventListener('stop', () => {
        if (!currentCapture()) return;
        if (!captureAllowed()) { clearAudio(); return; }
        clearRecordingTimers();
        releaseStream();
        recorder = null;
        recordingFinalizing = false;
        recordBtn.disabled = !recordingSupported();
        recordedSeconds = Math.max(1, Math.min(120, Math.ceil((Date.now() - recordingStartedAt) / 1000)));
        const type = current.mimeType || chunks[0]?.type || 'audio/webm';
        const nextBlob = new Blob(chunks, { type });
        recordBtn.classList.remove('recording');
        feedbackAudio?.classList.remove('recording');
        if (!nextBlob.size) {
          audioStatus.textContent = i18nText('feedback.audio.empty', 'Запись не получилась. Попробуй ещё раз.');
          recordBtn.textContent = i18nText('feedback.audio.retry', 'Записать снова');
          return;
        }
        audioBlob = nextBlob;
        audioUrl = URL.createObjectURL(audioBlob);
        audioPlayer.src = audioUrl;
        audioPlayer.load();
        audioPreview.hidden = false;
        feedbackAudio?.classList.add('recorded');
        recordBtn.textContent = i18nText('feedback.audio.rerecord', 'Перезаписать');
        audioDuration.textContent = formatSeconds(recordedSeconds);
        audioStatus.textContent = i18nText('feedback.audio.ready.template', 'Готово · {duration}. Можно прослушать, удалить или отправить.', { duration: formatSeconds(recordedSeconds) });
        resetPlayer();
      }, { once: true });
      current.addEventListener('error', () => {
        if (!currentCapture()) return;
        clearAudio();
        audioStatus.textContent = i18nText('feedback.audio.empty', 'Запись не получилась. Попробуй ещё раз.');
      }, { once: true });

      recordingStartedAt = Date.now();
      current.start(250);
      recordBtn.classList.add('recording');
      feedbackAudio?.classList.add('recording');
      recordBtn.textContent = i18nText('feedback.audio.stop', 'Остановить');
      updateRecordingClock();
      recordingTimer = setInterval(updateRecordingClock, 500);
      recordingLimitTimer = setTimeout(stopRecording, MAX_RECORDING_MS);
    } catch (error) {
      if (epoch !== recordingEpoch) return;
      clearAudio();
      audioStatus.textContent = i18nText('feedback.audio.mic_error', 'Не удалось получить доступ к микрофону. Можно написать отзыв текстом.');
      console.warn('Microphone unavailable', error);
    } finally {
      if (epoch === recordingEpoch) {
        recordingStarting = false;
        recordBtn.disabled = recordingFinalizing || !recordingSupported();
      }
    }
  }

  function stopRecording() {
    if (recorder?.state !== 'recording') return;
    recordingFinalizing = true;
    recordBtn.disabled = true;
    clearRecordingTimers();
    try { recorder.stop(); }
    catch (_) {
      clearAudio();
      audioStatus.textContent = i18nText('feedback.audio.empty', 'Запись не получилась. Попробуй ещё раз.');
    } finally { releaseStream(); }
  }

  function stopRecordingOnLeave() {
    if (recordingStarting || recordingFinalizing || recorder) clearAudio();
    else if (audioBlob) resetPlayer();
  }

  recordBtn?.addEventListener('click', () => recorder?.state === 'recording' ? stopRecording() : startRecording());
  $('feedbackBackBtn')?.addEventListener('click', stopRecordingOnLeave);
  // Cover browser/PWA navigation, AI-report transitions and backgrounding,
  // not just the visible Back control. No microphone resumes automatically.
  new MutationObserver(() => {
    if (!feedbackScreen.classList.contains('active')) stopRecordingOnLeave();
  }).observe(feedbackScreen, { attributes:true, attributeFilter:['class'] });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopRecordingOnLeave();
  });
  window.addEventListener('pagehide', stopRecordingOnLeave);
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    stopRecordingOnLeave();
    if (!success.hidden) restoreForm();
  });
  audioDelete?.addEventListener('click', () => { if (!activeSubmit) clearAudio(); });

`;
  feedback=feedback.slice(0,start)+capture+feedback.slice(end);
  feedback=replace(feedback,"    if (recorder?.state === 'recording') {\n      setStatus(i18nText('feedback.submit.stop_recording'","    if (recordingStarting || recordingFinalizing || recorder) {\n      setStatus(i18nText('feedback.submit.stop_recording'");
  return feedback;
}
