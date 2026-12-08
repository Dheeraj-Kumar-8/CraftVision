import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

// ── Shared module-level cache (survives re-renders, shared across all components) ──
const cache = new Map();

const LANG_BCP = {
  en: 'en', hi: 'hi', te: 'te', ta: 'ta', kn: 'kn', bn: 'bn', mr: 'mr',
};

// ── Core fetch with AbortController ──────────────────────────────────────────
async function fetchOne(text, lang, signal) {
  if (!text || !text.trim() || lang === 'en') return text;
  const key = `${lang}:${text}`;
  if (cache.has(key)) return cache.get(key);

  const url =
    `https://api.mymemory.translated.net/get` +
    `?q=${encodeURIComponent(text)}&langpair=en|${lang}`;

  const res = await fetch(url, { signal });
  if (!res.ok) return text;
  const data = await res.json();
  const t = data?.responseData?.translatedText;
  if (Number(data?.responseStatus ?? 200) !== 200 || !t || typeof t !== 'string') return text;
  cache.set(key, t);
  return t;
}

// ── Context ───────────────────────────────────────────────────────────────────
const LanguageContext = createContext({
  lang: 'en',
  setLang: () => {},
  translate: async (text) => text,
});

export function LanguageProvider({ children, initialLang = 'en' }) {
  const [lang, setLang] = useState(initialLang);
  // Serialise requests: each new task chains off the previous so we never
  // burst 30+ parallel calls when a page mounts.
  const queueRef = useRef(Promise.resolve());

  const translate = useCallback(
    (text) => {
      if (!text || !text.trim() || lang === 'en') return Promise.resolve(text);
      const key = `${lang}:${text}`;
      if (cache.has(key)) return Promise.resolve(cache.get(key));

      const task = queueRef.current.then(async () => {
        if (cache.has(key)) return cache.get(key);
        // 80 ms gap between requests — well under MyMemory rate limits
        await new Promise(r => setTimeout(r, 80));
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 8000);
        try {
          return await fetchOne(text, lang, ctrl.signal);
        } catch {
          return text;
        } finally {
          clearTimeout(timer);
        }
      });

      // Don't let a failed task break the queue
      queueRef.current = task.catch(() => {});
      return task;
    },
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, translate }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

// ── <TranslatedText text="…" /> ───────────────────────────────────────────────
// Renders translated text inline. Safe for headings, paragraphs, button labels.
export function TranslatedText({ text, fallback }) {
  const { lang, translate } = useLanguage();
  // Initialise to '' so we never flash stale text from a previous render
  const [output, setOutput] = useState('');

  useEffect(() => {
    if (!text) { setOutput(fallback ?? ''); return; }
    if (lang === 'en') { setOutput(text); return; }

    const key = `${lang}:${text}`;
    if (cache.has(key)) { setOutput(cache.get(key)); return; }

    let cancelled = false;
    translate(text).then(r => { if (!cancelled) setOutput(r || fallback || text); });
    return () => { cancelled = true; };
  }, [text, fallback, lang, translate]);

  // While waiting show original so layout doesn't collapse
  return <>{output || text}</>;
}

// ── useT(text) → string ───────────────────────────────────────────────────────
// Hook for places that need a plain string (placeholder, aria-label, title).
// Returns the original text synchronously on first render, then updates.
export function useT(text) {
  const { lang, translate } = useLanguage();
  const [out, setOut] = useState(text);

  useEffect(() => {
    if (!text) { setOut(''); return; }
    if (lang === 'en') { setOut(text); return; }

    const key = `${lang}:${text}`;
    if (cache.has(key)) { setOut(cache.get(key)); return; }

    let cancelled = false;
    translate(text).then(r => { if (!cancelled) setOut(r || text); });
    return () => { cancelled = true; };
  }, [text, lang, translate]);

  return out || text;
}

// ── useTOptions(englishArray) → translatedArray ───────────────────────────────
// Translates an array of option labels. The internal option *value* stays as
// the original English string so form state / backend payloads are unaffected.
// Stable reference: only re-runs when lang or the serialised array changes.
export function useTOptions(options) {
  const { lang, translate } = useLanguage();
  const [translated, setTranslated] = useState(options);
  // Serialise the array once so the effect dep is a stable primitive
  const key = options.join('||');

  useEffect(() => {
    if (lang === 'en') { setTranslated(options); return; }
    let cancelled = false;
    Promise.all(options.map(o => translate(o))).then(results => {
      if (!cancelled) setTranslated(results);
    });
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, key]);

  return translated;
}
