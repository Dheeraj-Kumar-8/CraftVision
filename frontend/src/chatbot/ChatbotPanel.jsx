// One chat panel for both portals. The role comes from the logged-in session on the server,
// so the panel only changes its colours and whether the mic is shown.
import { useCallback, useEffect, useRef, useState } from 'react';
import { X, Send, Mic, MicOff, Volume2, Pause, Play, Square, Loader2, AlertTriangle, Languages } from 'lucide-react';
import { CHAT_LANGUAGES, languageByCode } from './languages';
import { chatApi, errorMessage } from './chatbotApi';
import {
  RATES, createBulletSpeaker, createRecognizer, sttSupported, SPEECH_ERRORS,
} from './speech';

const POLL_MS = 20000;

const THEME = {
  customer: {
    header: 'bg-[#A8522A]', accent: 'bg-[#A8522A]', accentText: 'text-white', ring: 'focus-visible:ring-[#A8522A]',
    link: 'text-[#8B3A1E]', chip: 'border-[#C1622F] text-[#8B3A1E] hover:bg-[#FBEFE7]', title: 'CraftAI Chat',
    subtitle: 'Design requests and updates',
  },
  artisan: {
    header: 'bg-[#7C3A1E]', accent: 'bg-[#7C3A1E]', accentText: 'text-white', ring: 'focus-visible:ring-[#7C3A1E]',
    link: 'text-[#7C3A1E]', chip: 'border-[#7C3A1E] text-[#7C3A1E] hover:bg-[#F7EDE6]', title: 'Artisan Assistant',
    subtitle: 'Requests, summaries and customer questions',
  },
};

export default function ChatbotPanel({ role, onClose }) {
  const theme = THEME[role] || THEME.customer;
  const [messages, setMessages] = useState([]);
  const [language, setLanguage] = useState('en');
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState('');
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [showOriginal, setShowOriginal] = useState({});
  const [speech, setSpeech] = useState({ messageId: null, index: -1, status: 'idle', rate: 1 });
  const [listening, setListening] = useState(false);

  const speakerRef = useRef(null);
  const recognizerRef = useRef(null);
  const inputRef = useRef(null);
  const logRef = useRef(null);
  const busyRef = useRef(false);
  const micAvailable = role === 'customer' && sttSupported();

  const refresh = useCallback(async () => {
    try {
      const conv = await chatApi.conversation();
      setMessages(conv.messages || []);
      setLanguage(conv.language || 'en');
      setLoadError('');
    } catch (err) {
      setLoadError(errorMessage(err, 'Could not load the chat.'));
    }
  }, []);

  // Load on open, then poll so artisan and customer updates show up.
  useEffect(() => {
    refresh();
    const id = setInterval(() => { if (!busyRef.current) refresh(); }, POLL_MS);
    return () => clearInterval(id);
  }, [refresh]);

  useEffect(() => { if (inputRef.current) inputRef.current.focus(); }, []);

  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages]);

  // Stop speech and listening when the panel closes or unmounts.
  useEffect(() => () => {
    if (speakerRef.current) speakerRef.current.stop();
    if (recognizerRef.current && recognizerRef.current.abort) recognizerRef.current.abort();
  }, []);

  const bcpFor = code => languageByCode(code).bcp47;

  const speakMessage = (msg) => {
    if (speakerRef.current) speakerRef.current.stop();
    const bullets = msg.reply_bullets && msg.reply_bullets.length
      ? msg.reply_bullets
      : [{ label: '', text: msg.text }];
    const speaker = createBulletSpeaker({
      bullets,
      bcp47: bcpFor(language),
      language,
      fetchServerAudio: chatApi.tts,
      onHighlight: index => setSpeech(s => ({ ...s, index })),
      onStatus: status => setSpeech(s => ({ ...s, status })),
      onError: message => setNotice(message),
    });
    speakerRef.current = speaker;
    setSpeech(s => ({ ...s, messageId: msg.id, index: -1, status: 'playing' }));
    speaker.setRate(speech.rate);
    speaker.play();
  };

  const send = async (text, { chip = false } = {}) => {
    const message = (text || '').trim();
    if (!message || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setInput('');
    setNotice('');
    setMessages(list => [...list, { id: `pending-${Date.now()}`, sender: 'user', text: message, pending: true }]);
    try {
      const res = await chatApi.send(message, language, chip);
      if (res.notice) setNotice(res.notice);
      await refresh();
      // The server asks for read-aloud (for example after "read it aloud").
      if (res.actions && res.actions.some(a => a.type === 'speak')) {
        const conv = await chatApi.conversation();
        const spoken = (conv.messages || []).find(m => m.id === res.message_id);
        if (spoken) speakMessage(spoken);
      }
    } catch (err) {
      setNotice(errorMessage(err));
      await refresh();
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const changeLanguage = async code => {
    setLanguage(code);
    try {
      await chatApi.setLanguage(code);
      await refresh();
    } catch (err) {
      setNotice(errorMessage(err));
    }
  };

  const toggleMic = () => {
    if (listening && recognizerRef.current) {
      recognizerRef.current.stop();
      return;
    }
    const recognizer = createRecognizer(bcpFor(language), {
      onResult: transcript => { setListening(false); send(transcript); },
      onEnd: () => setListening(false),
      onError: code => { setListening(false); setNotice(SPEECH_ERRORS[code] || `Speech recognition failed (${code}). Type your answer instead.`); },
    });
    if (!recognizer) {
      setNotice('Speech input is not supported in this browser. Type your answer instead.');
      return;
    }
    recognizerRef.current = recognizer;
    try {
      recognizer.start();
      setListening(true);
      setNotice('');
    } catch {
      setListening(false);
      setNotice('Could not start the microphone. Type your answer instead.');
    }
  };

  const onKeyDown = e => {
    if (e.key === 'Escape') onClose();
  };

  const lastBotId = [...messages].reverse().find(m => m.sender === 'bot' || m.sender === 'system')?.id;
  const currentLang = languageByCode(language);
  const speakingMsg = speech.messageId;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label={theme.title}
      onKeyDown={onKeyDown}
      className="fixed bottom-24 right-6 z-50 flex flex-col w-[min(24rem,calc(100vw-2rem))] h-[min(38rem,calc(100vh-8rem))] bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden"
    >
      <header className={`${theme.header} text-white px-4 py-3 flex items-start justify-between gap-2`}>
        <div className="min-w-0">
          <p className="font-bold text-sm">{theme.title}</p>
          <p className="text-xs opacity-90">{theme.subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor="chatbot-language">Chat language</label>
          <div className="relative">
            <Languages size={14} className="absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none text-gray-600" aria-hidden="true" />
            <select
              id="chatbot-language"
              value={language}
              onChange={e => changeLanguage(e.target.value)}
              className="bg-white text-gray-900 text-xs rounded-lg pl-7 pr-2 py-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {CHAT_LANGUAGES.map(l => (
                <option key={l.code} value={l.code}>{l.native} ({l.name})</option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chatbot"
            className="p-1.5 rounded-lg hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <X size={16} />
          </button>
        </div>
      </header>

      {speech.status !== 'idle' && speakingMsg && (
        <div className="flex items-center gap-2 px-3 py-2 bg-stone-50 border-b border-stone-200 text-xs" role="group" aria-label="Read-aloud controls">
          <button
            type="button"
            onClick={() => (speech.status === 'paused' ? speakerRef.current.resume() : speakerRef.current.pause())}
            aria-label={speech.status === 'paused' ? 'Resume reading' : 'Pause reading'}
            className="p-1.5 rounded-lg bg-white border border-stone-200 hover:bg-stone-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-500"
          >
            {speech.status === 'paused' ? <Play size={14} /> : <Pause size={14} />}
          </button>
          <button
            type="button"
            onClick={() => speakerRef.current.stop()}
            aria-label="Stop reading"
            className="p-1.5 rounded-lg bg-white border border-stone-200 hover:bg-stone-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-500"
          >
            <Square size={14} />
          </button>
          <label htmlFor="speech-rate" className="sr-only">Reading speed</label>
          <select
            id="speech-rate"
            value={speech.rate}
            onChange={e => {
              const rate = Number(e.target.value);
              setSpeech(s => ({ ...s, rate }));
              if (speakerRef.current) speakerRef.current.setRate(rate);
            }}
            className="ml-auto bg-white border border-stone-200 rounded-lg px-2 py-1"
          >
            {RATES.map(r => <option key={r} value={r}>{r}x</option>)}
          </select>
          <span className="text-stone-500" aria-live="polite">{speech.status === 'paused' ? 'Paused' : 'Reading'}</span>
        </div>
      )}

      <div ref={logRef} role="log" aria-live="polite" aria-label="Chat messages" className="flex-1 overflow-y-auto px-3 py-3 space-y-3 bg-stone-50">
        {loadError && (
          <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-xl">
            <AlertTriangle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <p>{loadError}</p>
              <button type="button" onClick={refresh} className="underline mt-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded">Try again</button>
            </div>
          </div>
        )}
        {messages.length === 0 && !loadError && (
          <p className="text-xs text-gray-500 text-center py-6">
            {role === 'customer'
              ? 'Type "new request" to design a piece, or "status of my request".'
              : 'Type "show new requests" to see what needs your attention.'}
          </p>
        )}

        {messages.map(msg => {
          const isUser = msg.sender === 'user';
          const isLastBot = msg.id === lastBotId && !isUser;
          const hasOriginal = !isUser && msg.original && msg.originalLang !== language && msg.original !== msg.text;
          const showingOriginal = !!showOriginal[msg.id];
          return (
            <div key={msg.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
              <div className={`max-w-[88%] rounded-2xl px-3 py-2 text-sm shadow-sm ${isUser ? `${theme.accent} ${theme.accentText} rounded-br-sm` : 'bg-white text-gray-900 border border-stone-200 rounded-bl-sm'} ${msg.pending ? 'opacity-70' : ''}`}>
                {!isUser && <p className="text-[10px] font-semibold uppercase tracking-wide text-stone-500 mb-1">{msg.sender === 'system' ? 'Update' : 'CraftVision'}</p>}
                <p className="whitespace-pre-line">{showingOriginal ? msg.original : msg.text}</p>

                {msg.reply_bullets && msg.reply_bullets.length > 0 && (
                  <ul className="mt-2 space-y-1">
                    {msg.reply_bullets.map((b, i) => (
                      <li
                        key={i}
                        className={`text-xs rounded-md px-1.5 py-0.5 ${speakingMsg === msg.id && speech.index === i ? 'bg-amber-200 text-gray-900' : 'text-gray-800'}`}
                        aria-current={speakingMsg === msg.id && speech.index === i ? 'true' : undefined}
                      >
                        {b.label && <span className="font-semibold">{b.label}: </span>}
                        {b.text}
                      </li>
                    ))}
                  </ul>
                )}

                {msg.notice && (
                  <p className="mt-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1" role="status">{msg.notice}</p>
                )}

                {!isUser && (
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    {(msg.reply_bullets && msg.reply_bullets.length > 0) || msg.text ? (
                      <button
                        type="button"
                        onClick={() => speakMessage(msg)}
                        aria-label="Read this reply aloud"
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${theme.link} hover:underline focus:outline-none focus-visible:ring-2 ${theme.ring} rounded`}
                      >
                        <Volume2 size={13} aria-hidden="true" /> Listen
                      </button>
                    ) : null}
                    {hasOriginal && (
                      <button
                        type="button"
                        onClick={() => setShowOriginal(s => ({ ...s, [msg.id]: !s[msg.id] }))}
                        aria-expanded={showingOriginal}
                        className={`text-xs font-semibold ${theme.link} hover:underline focus:outline-none focus-visible:ring-2 ${theme.ring} rounded`}
                      >
                        {showingOriginal ? 'Show translation' : 'View original'}
                      </button>
                    )}
                  </div>
                )}
              </div>

              {isLastBot && msg.quick_replies && msg.quick_replies.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2 max-w-[95%]" role="group" aria-label="Quick replies">
                  {msg.quick_replies.map((q, i) => (
                    <button
                      key={`${q.value}-${i}`}
                      type="button"
                      onClick={() => send(q.value, { chip: true })}
                      disabled={busy}
                      aria-label={`Quick reply: ${q.label}`}
                      className={`text-xs px-3 py-1.5 rounded-full border bg-white ${theme.chip} disabled:opacity-50 focus:outline-none focus-visible:ring-2 ${theme.ring}`}
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
        {busy && (
          <div className="flex items-center gap-2 text-xs text-gray-500" role="status">
            <Loader2 size={14} className="animate-spin" aria-hidden="true" /> Working on it…
          </div>
        )}
      </div>

      {notice && (
        <div role="status" className="mx-3 mb-2 flex items-start justify-between gap-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1.5">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} aria-label="Dismiss notice" className="shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 rounded">
            <X size={12} />
          </button>
        </div>
      )}

      <form
        onSubmit={e => { e.preventDefault(); send(input); }}
        className="flex items-center gap-2 p-3 border-t border-stone-200 bg-white"
      >
        {micAvailable && (
          <button
            type="button"
            onClick={toggleMic}
            aria-pressed={listening}
            aria-label={listening ? 'Stop listening' : `Speak your answer in ${currentLang.name}`}
            className={`p-2 rounded-xl border ${listening ? 'bg-red-600 text-white border-red-600' : 'bg-white text-gray-700 border-stone-200'} hover:opacity-90 focus:outline-none focus-visible:ring-2 ${theme.ring}`}
          >
            {listening ? <MicOff size={16} /> : <Mic size={16} />}
          </button>
        )}
        <label htmlFor="chatbot-input" className="sr-only">Type your message</label>
        <input
          id="chatbot-input"
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder={listening ? 'Listening…' : 'Type a message'}
          className="flex-1 min-w-0 border border-stone-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-500"
          autoComplete="off"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          aria-label="Send message"
          className={`p-2 rounded-xl ${theme.accent} ${theme.accentText} disabled:opacity-50 focus:outline-none focus-visible:ring-2 ${theme.ring}`}
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}
