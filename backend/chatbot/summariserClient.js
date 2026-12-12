// HTTP client for the Python support service (summariser, translation, TTS).
// Only this backend talks to it. The browser never calls it directly.
const BASE_URL = process.env.SUMMARISER_URL || 'http://127.0.0.1:8001';
const SERVICE_TOKEN = process.env.SUMMARISER_SERVICE_TOKEN || '';

const TIMEOUTS = { summarize: 20000, translate: 15000, tts: 20000 };

class ServiceError extends Error {
  constructor(kind, message, status) {
    super(message);
    this.name = 'ServiceError';
    this.kind = kind;     // 'unavailable' | 'timeout' | 'rejected'
    this.status = status;
  }
}

async function call(path, body, { timeout, binary = false }) {
  const headers = { 'Content-Type': 'application/json' };
  if (SERVICE_TOKEN) headers['X-Service-Token'] = SERVICE_TOKEN;
  let res;
  try {
    res = await fetch(BASE_URL + path, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeout),
    });
  } catch (err) {
    const kind = err.name === 'TimeoutError' ? 'timeout' : 'unavailable';
    throw new ServiceError(kind, `Support service ${kind}: ${err.message}`);
  }
  if (!res.ok) {
    let detail = '';
    try { detail = (await res.json()).detail || ''; } catch { /* not JSON */ }
    throw new ServiceError('rejected', `Support service returned ${res.status}${detail ? `: ${detail}` : ''}`, res.status);
  }
  return binary ? Buffer.from(await res.arrayBuffer()) : res.json();
}

module.exports = {
  summarize: (fields, freeText = '') =>
    call('/summarize', { fields, free_text: freeText }, { timeout: TIMEOUTS.summarize }),
  translate: (texts, source, target) =>
    call('/translate', { texts, source, target }, { timeout: TIMEOUTS.translate }).then(r => r.translations),
  tts: (text, language) =>
    call('/tts', { text, language }, { timeout: TIMEOUTS.tts, binary: true }),
  ServiceError,
};
