// Browser speech. Text-to-speech reads each bullet with its label first, pauses between
// bullets, and highlights the bullet being read. When the device has no voice for the
// language, it uses server audio (/api/chatbot/tts). If that fails too, the caller shows a message.

export const RATES = [0.75, 1, 1.25];
const BULLET_PAUSE_MS = 350;

export const ttsSupported = () =>
  typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

export const sttSupported = () =>
  typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

// Voices load asynchronously in most browsers. Wait a little for them once.
function waitForVoices(timeoutMs = 1000) {
  if (!ttsSupported()) return Promise.resolve([]);
  const synth = window.speechSynthesis;
  if (synth.getVoices().length) return Promise.resolve(synth.getVoices());
  return new Promise(resolve => {
    const done = () => resolve(synth.getVoices());
    synth.addEventListener('voiceschanged', done, { once: true });
    setTimeout(done, timeoutMs);
  });
}

// A device voice whose language matches the code: exact (hi-IN), then base (hi-*).
export function findVoice(voices, bcp47) {
  const want = bcp47.toLowerCase();
  const base = want.split('-')[0];
  return voices.find(v => v.lang.toLowerCase() === want)
    || voices.find(v => v.lang.toLowerCase().split('-')[0] === base)
    || null;
}

// Controller for reading a list of bullets aloud.
// bullets: [{label, text}]. Calls onHighlight(index | -1), onStatus('idle'|'playing'|'paused'),
// onError(message). fetchServerAudio(text, language) returns a Blob.
export function createBulletSpeaker({ bullets, bcp47, language, fetchServerAudio, onHighlight, onStatus, onError }) {
  let state = 'idle';
  let rate = 1;
  let token = 0;
  let audio = null;
  let audioUrl = null;

  const setState = next => { state = next; onStatus(next); };

  function speakWithDevice(text, voice) {
    return new Promise(resolve => {
      const u = new window.SpeechSynthesisUtterance(text);
      u.lang = bcp47;
      u.rate = rate;
      if (voice) u.voice = voice;
      u.onend = () => resolve(true);
      u.onerror = () => resolve(false);
      window.speechSynthesis.speak(u);
    });
  }

  async function speakWithServer(text) {
    const blob = await fetchServerAudio(text, language);
    audioUrl = URL.createObjectURL(blob);
    audio = new Audio(audioUrl);
    audio.playbackRate = rate;
    await new Promise((resolve, reject) => {
      audio.onended = resolve;
      audio.onerror = () => reject(new Error('audio playback failed'));
      audio.play().catch(reject);
    });
    cleanupAudio();
    return true;
  }

  function cleanupAudio() {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    audioUrl = null;
    audio = null;
  }

  async function run(startAt, myToken, voice) {
    for (let i = startAt; i < bullets.length; i++) {
      while (state === 'paused' && myToken === token) await new Promise(r => setTimeout(r, 120));
      if (myToken !== token) return;
      onHighlight(i);
      const b = bullets[i];
      const line = b.label ? `${b.label}: ${b.text}` : b.text;
      try {
        if (voice) await speakWithDevice(line, voice);
        else await speakWithServer(line);
      } catch (err) {
        onError(`Audio is not available in this language on this device or the server, so the reply is shown as text. (${err.message})`);
        stop();
        return;
      }
      if (myToken !== token) return;
      await new Promise(r => setTimeout(r, BULLET_PAUSE_MS));
    }
    if (myToken === token) {
      onHighlight(-1);
      setState('idle');
    }
  }

  async function play() {
    if (state === 'paused') return resume();
    if (state === 'playing') return;
    const myToken = ++token;
    setState('playing');
    const voices = await waitForVoices();
    const voice = ttsSupported() ? findVoice(voices, bcp47) : null;
    if (!voice) {
      // No device voice: say so, then continue with server audio.
      onError(`This device has no voice for ${language}. Playing server audio instead.`);
    }
    run(0, myToken, voice);
  }

  function pause() {
    if (state !== 'playing') return;
    setState('paused');
    if (audio) audio.pause();
    else if (ttsSupported()) window.speechSynthesis.pause();
  }

  function resume() {
    if (state !== 'paused') return;
    setState('playing');
    if (audio) audio.play().catch(() => {});
    else if (ttsSupported()) window.speechSynthesis.resume();
  }

  function stop() {
    token += 1;
    if (audio) { audio.pause(); cleanupAudio(); }
    if (ttsSupported()) window.speechSynthesis.cancel();
    onHighlight(-1);
    setState('idle');
  }

  function setRate(next) {
    rate = next;
    if (audio) audio.playbackRate = next;
  }

  return { play, pause, resume, stop, setRate, getState: () => state };
}

// Speech recognition for customers. Returns null when the browser does not support it.
export function createRecognizer(bcp47, { onResult, onEnd, onError }) {
  if (!sttSupported()) return null;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const r = new SR();
  r.lang = bcp47;
  r.interimResults = false;
  r.maxAlternatives = 1;
  r.continuous = false;
  r.onresult = e => onResult(e.results[0][0].transcript);
  r.onerror = e => onError(e.error || 'unknown');
  r.onend = () => onEnd();
  return r;
}

export const SPEECH_ERRORS = {
  'not-allowed': 'Microphone permission was denied. Allow it in the browser settings, or type your answer.',
  'service-not-allowed': 'Speech recognition is blocked here. Type your answer instead.',
  'no-speech': 'I did not hear anything. Try again, or type your answer.',
  'audio-capture': 'No microphone was found. Type your answer instead.',
  network: 'Speech recognition needs an internet connection in this browser. Type your answer instead.',
  'language-not-supported': 'This browser cannot recognise speech in this language. Type your answer instead.',
};
