// Language routing for chat text. Pipeline: any language -> English -> reply -> user's language.
// Every failure returns a visible notice. Nothing is dropped silently.
const defaultClient = require('./summariserClient');
const { numbersMatch } = require('./bullets');

const NOTICE_TRANSLATION = 'Translation is unavailable right now, so this is shown in English.';
const MAX_CACHE = 2000;

function createI18n(client = defaultClient) {
  const cache = new Map(); // `${lang}\u0001${text}` -> translated text

  const remember = (key, value) => {
    cache.set(key, value);
    if (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value);
  };

  // Translate a list of texts into `target`, using the cache where possible.
  // Returns { ok: true, texts } or { ok: false, texts: originals, error }.
  async function translateList(texts, source, target) {
    if (source === target || texts.length === 0) return { ok: true, texts };
    const out = [...texts];
    const pending = [];
    texts.forEach((t, i) => {
      if (!t || !t.trim()) return;
      const key = `${target}\u0001${t}`;
      if (cache.has(key)) out[i] = cache.get(key);
      else pending.push(i);
    });
    if (pending.length === 0) return { ok: true, texts: out };
    try {
      const translated = await client.translate(pending.map(i => texts[i]), source, target);
      if (!Array.isArray(translated) || translated.length !== pending.length) {
        throw new Error('segment count mismatch');
      }
      pending.forEach((i, k) => {
        out[i] = translated[k];
        remember(`${target}\u0001${texts[i]}`, translated[k]);
      });
      return { ok: true, texts: out };
    } catch (err) {
      return { ok: false, texts, error: err.message };
    }
  }

  // Input -> English. Returns { text, ok, notice }.
  async function toEnglish(text, lang) {
    if (lang === 'en' || !text) return { text, ok: true, notice: null };
    const r = await translateList([text], lang, 'en');
    if (!r.ok) return { text, ok: false, notice: `Could not translate your message to English (${r.error}). Your original text was used.` };
    return { text: r.texts[0], ok: true, notice: null };
  }

  // Bullets are translated as label and text together, in one batch. Each translated
  // text must keep every number from the English original; if not, that bullet stays English.
  async function renderBullets(bullets, lang) {
    if (lang === 'en' || bullets.length === 0) return { bullets, notice: null };
    const flat = bullets.flatMap(b => [b.label, b.text]);
    const r = await translateList(flat, 'en', lang);
    if (!r.ok) return { bullets, notice: NOTICE_TRANSLATION };
    let fellBack = false;
    const out = bullets.map((b, i) => {
      const label = r.texts[2 * i], text = r.texts[2 * i + 1];
      if (!numbersMatch(text, b.text)) { fellBack = true; return b; }
      return { label, text };
    });
    return { bullets: out, notice: fellBack ? 'Some bullets could not be translated safely and are shown in English.' : null };
  }

  // Full reply -> user's language. quickReplies keep English `value` (what gets sent back).
  async function renderReply(reply, lang) {
    if (lang === 'en') return { ...reply, notice: null };
    const texts = [reply.text, ...(reply.quickReplies || []).map(q => q.label)];
    const r = await translateList(texts, 'en', lang);
    const bulletsR = await renderBullets(reply.bullets || [], lang);
    const notices = [];
    if (!r.ok) notices.push(NOTICE_TRANSLATION);
    if (bulletsR.notice) notices.push(bulletsR.notice);
    return {
      text: r.texts[0],
      bullets: bulletsR.bullets,
      quickReplies: (reply.quickReplies || []).map((q, i) => ({ label: r.texts[i + 1], value: q.value })),
      notice: notices.length ? [...new Set(notices)].join(' ') : null,
    };
  }

  return { translateList, toEnglish, renderBullets, renderReply, NOTICE_TRANSLATION };
}

module.exports = { createI18n, NOTICE_TRANSLATION };
