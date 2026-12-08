import { useState, useEffect, useRef, useCallback } from 'react';
import api from '../api';
import { X, Bot, Loader2, Volume2, Square, RotateCcw, ChevronDown, CheckCircle2, AlertCircle } from 'lucide-react';

const LANGUAGES = [
  { code: 'English', label: 'English',  bcp: 'en-IN', mm: 'en' },
  { code: 'Hindi',   label: 'हिन्दी',   bcp: 'hi-IN', mm: 'hi' },
  { code: 'Telugu',  label: 'తెలుగు',   bcp: 'te-IN', mm: 'te' },
  { code: 'Tamil',   label: 'தமிழ்',    bcp: 'ta-IN', mm: 'ta' },
  { code: 'Kannada', label: 'ಕನ್ನಡ',    bcp: 'kn-IN', mm: 'kn' },
  { code: 'Bengali', label: 'বাংলা',    bcp: 'bn-IN', mm: 'bn' },
  { code: 'Marathi', label: 'मराठी',    bcp: 'mr-IN', mm: 'mr' },
];

async function translateWithMyMemory(text, mmCode) {
  if (mmCode === 'en') return text;
  const res = await fetch(
    `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|${mmCode}`
  );
  const data = await res.json();
  if (data.responseStatus === 200) return data.responseData.translatedText;
  return text; // fallback to original on error
}

function SoundWave({ active }) {
  return (
    <span className="flex items-end gap-0.5 h-4">
      {[3, 5, 4, 6, 3].map((h, i) => (
        <span key={i}
          className={`w-0.5 rounded-full bg-[#C1622F] ${active ? 'animate-bounce' : ''}`}
          style={{ height: `${h * (active ? 1 : 0.4)}px`, animationDelay: `${i * 80}ms` }} />
      ))}
    </span>
  );
}

function VoiceStatus({ bcp }) {
  const [status, setStatus] = useState(null);
  useEffect(() => {
    const check = () => {
      const voices = window.speechSynthesis?.getVoices() || [];
      const found = voices.find(v => v.lang === bcp) || voices.find(v => v.lang.startsWith(bcp.split('-')[0]));
      setStatus(found ? 'found' : 'fallback');
    };
    check();
    window.speechSynthesis?.addEventListener('voiceschanged', check);
    return () => window.speechSynthesis?.removeEventListener('voiceschanged', check);
  }, [bcp]);

  if (!status) return null;
  return status === 'found'
    ? <span className="flex items-center gap-1 text-xs text-green-600 font-medium"><CheckCircle2 size={11} /> Native voice available</span>
    : <span className="flex items-center gap-1 text-xs text-amber-600 font-medium"><AlertCircle size={11} /> No native voice — translated text, English voice used</span>;
}

export default function CraftAIPanel({ open, onClose, prefillText = '', language, onLanguageChange }) {
  const [requirementText, setRequirementText] = useState('');
  const [targetLang, setTargetLang] = useState(language || 'English');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [speed, setSpeed] = useState(1.0);
  const [langOpen, setLangOpen] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [translatedText, setTranslatedText] = useState('');
  const langRef = useRef(null);

  useEffect(() => { if (language) setTargetLang(language); }, [language]);
  useEffect(() => { if (open && prefillText) setRequirementText(prefillText); }, [open, prefillText]);
  useEffect(() => {
    const h = e => { if (langRef.current && !langRef.current.contains(e.target)) setLangOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  useEffect(() => {
    if (!open) { window.speechSynthesis?.cancel(); setSpeaking(false); }
  }, [open]);

  // Translate result text whenever result or language changes
  useEffect(() => {
    if (!result) { setTranslatedText(''); return; }
    const lang = LANGUAGES.find(l => l.code === targetLang);
    const full = [result.summary, ...(result.steps || [])].join('. ');
    if (!lang || lang.mm === 'en') { setTranslatedText(full); return; }
    setTranslating(true);
    translateWithMyMemory(full, lang.mm)
      .then(t => setTranslatedText(t))
      .catch(() => setTranslatedText(full))
      .finally(() => setTranslating(false));
  }, [result, targetLang]);

  const callAssist = useCallback(async (lang) => {
    if (!requirementText.trim()) return;
    setLoading(true); setError(''); setResult(null); setTranslatedText('');
    window.speechSynthesis?.cancel(); setSpeaking(false);
    try {
      const { data } = await api.post('/artisan/craft-ai/assist', {
        requirementText: requirementText.trim(),
        targetLanguage: lang,
      });
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.message || 'CraftAI request failed');
    } finally { setLoading(false); }
  }, [requirementText]);

  const handleLangChange = code => {
    setTargetLang(code);
    setLangOpen(false);
    onLanguageChange?.(code);
    if (result) callAssist(code);
  };

  const speakText = () => {
    if (!translatedText) return;
    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.cancel();
    const lang = LANGUAGES.find(l => l.code === targetLang) || LANGUAGES[0];
    const utter = new SpeechSynthesisUtterance(translatedText);
    utter.lang = lang.bcp;
    utter.rate = speed;
    const voices = synth.getVoices();
    const match = voices.find(v => v.lang === lang.bcp) || voices.find(v => v.lang.startsWith(lang.bcp.split('-')[0]));
    if (match) utter.voice = match;
    utter.onstart = () => setSpeaking(true);
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    synth.speak(utter);
  };

  const stopSpeech = () => { window.speechSynthesis?.cancel(); setSpeaking(false); };
  const currentLang = LANGUAGES.find(l => l.code === targetLang) || LANGUAGES[0];

  // ── Only render when open ──────────────────────────────────────────────
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop — click to close */}
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />

      {/* Slide-over panel */}
      <div className="relative w-full max-w-md h-full bg-white shadow-2xl flex flex-col overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-100 bg-gradient-to-r from-amber-50 to-orange-50 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#C1622F] flex items-center justify-center">
              <Bot size={16} className="text-white" />
            </div>
            <div>
              <p className="text-sm font-bold text-gray-900">CraftAI Assistant</p>
              <p className="text-xs text-gray-500">Simplify · Translate · Pronounce</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-stone-100 text-gray-400 hover:text-gray-600 transition-colors">
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">

          {/* Step 1 */}
          <div>
            <p className="text-xs font-bold text-[#C1622F] uppercase tracking-widest mb-2">Step 1 — Requirement</p>
            <textarea
              value={requirementText}
              onChange={e => setRequirementText(e.target.value)}
              placeholder={"Paste or type the customer requirement here…\ne.g. 'I need a large terracotta planter with blue floral pattern, glossy finish'"}
              className="w-full border border-stone-200 rounded-xl px-3.5 py-3 text-sm text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#C1622F]/30 focus:border-[#C1622F] resize-none"
              rows={4}
            />
          </div>

          {/* Step 2 — Language */}
          <div>
            <p className="text-xs font-bold text-[#C1622F] uppercase tracking-widest mb-2">Step 2 — Speak & Translate Language</p>
            <div className="relative" ref={langRef}>
              <button onClick={() => setLangOpen(v => !v)}
                className="w-full flex items-center justify-between px-3.5 py-2.5 border border-stone-200 rounded-xl text-sm font-medium text-gray-700 bg-white hover:border-[#C1622F]/40 transition-colors">
                <span className="flex items-center gap-2">
                  <span>{currentLang.label}</span>
                  <span className="text-gray-400 text-xs">({currentLang.bcp})</span>
                </span>
                <ChevronDown size={14} className={`text-gray-400 transition-transform ${langOpen ? 'rotate-180' : ''}`} />
              </button>
              {langOpen && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl shadow-xl border border-stone-200 overflow-hidden z-10">
                  {LANGUAGES.map(l => (
                    <button key={l.code} onClick={() => handleLangChange(l.code)}
                      className={`w-full text-left px-4 py-2.5 text-sm transition-colors flex items-center justify-between ${
                        targetLang === l.code ? 'bg-amber-50 text-[#C1622F] font-semibold' : 'text-gray-700 hover:bg-stone-50'
                      }`}>
                      <span>{l.label}</span>
                      <span className="text-xs text-gray-400">{l.bcp}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="mt-2 px-1"><VoiceStatus bcp={currentLang.bcp} /></div>
          </div>

          {/* Simplify button */}
          <button onClick={() => callAssist(targetLang)} disabled={loading || !requirementText.trim()}
            className="w-full flex items-center justify-center gap-2 bg-[#C1622F] text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-[#A8522A] disabled:opacity-50 transition-colors shadow-sm">
            {loading ? <><Loader2 size={14} className="animate-spin" /> Processing…</> : <><Bot size={14} /> Simplify & Translate</>}
          </button>

          {error && <p className="text-red-500 text-xs bg-red-50 px-3 py-2 rounded-lg">{error}</p>}

          {/* Result */}
          {result && (
            <div className="space-y-4">
              <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">
                <p className="text-xs font-bold text-amber-700 uppercase tracking-wide mb-2">Summary</p>
                <p className="text-sm text-gray-800 leading-relaxed">{result.summary}</p>
              </div>

              <div className="bg-stone-50 border border-stone-100 rounded-xl p-4">
                <p className="text-xs font-bold text-gray-600 uppercase tracking-wide mb-3">Workshop Instructions</p>
                <ol className="space-y-2">
                  {(result.steps || []).map((step, i) => (
                    <li key={i} className="flex gap-2.5 text-sm text-gray-700 leading-relaxed">
                      <span className="shrink-0 w-5 h-5 rounded-full bg-[#C1622F]/10 text-[#C1622F] text-xs font-bold flex items-center justify-center mt-0.5">{i + 1}</span>
                      <span>{step.replace(/^\d+\.\s*/, '')}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {result.note && <p className="text-xs text-gray-400 italic px-1">{result.note}</p>}

              {/* Step 3 — TTS */}
              <div className="border border-stone-200 rounded-xl p-4">
                <p className="text-xs font-bold text-[#C1622F] uppercase tracking-widest mb-1">Step 3 — Voice Pronunciation</p>
                <p className="text-xs text-gray-400 mb-3">
                  Translated via MyMemory → spoken in <span className="font-semibold text-gray-600">{currentLang.label}</span>
                </p>

                {translating ? (
                  <div className="flex items-center gap-2 text-xs text-gray-500 py-1">
                    <Loader2 size={12} className="animate-spin" /> Translating for speech…
                  </div>
                ) : (
                  <div className="flex items-center gap-3 flex-wrap">
                    <button onClick={() => setSpeed(s => s === 1.0 ? 0.8 : 1.0)}
                      className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-stone-200 text-gray-600 hover:border-[#C1622F]/40 transition-colors">
                      {speed === 0.8 ? '0.8× Slow' : '1.0× Normal'}
                    </button>

                    {!speaking ? (
                      <button onClick={speakText} disabled={!translatedText}
                        className="flex items-center gap-2 px-4 py-1.5 bg-[#C1622F] text-white rounded-xl text-xs font-semibold hover:bg-[#A8522A] disabled:opacity-50 transition-colors">
                        <Volume2 size={13} /> Listen
                      </button>
                    ) : (
                      <button onClick={stopSpeech}
                        className="flex items-center gap-2 px-4 py-1.5 bg-gray-700 text-white rounded-xl text-xs font-semibold hover:bg-gray-800 transition-colors">
                        <Square size={11} /> Stop
                      </button>
                    )}

                    {!speaking && translatedText && (
                      <button onClick={speakText}
                        className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-[#C1622F] transition-colors">
                        <RotateCcw size={12} /> Replay
                      </button>
                    )}

                    <SoundWave active={speaking} />
                  </div>
                )}
                <div className="mt-2"><VoiceStatus bcp={currentLang.bcp} /></div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
