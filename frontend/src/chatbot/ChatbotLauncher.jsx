// Floating chatbot button, styled to match the CraftAI button (same size, gradient, shadow and
// Bot icon). Beside it, a tip types out "Need help? Ask CraftAI" letter by letter after a green
// dot, stays on screen for a moment, fades away, and comes back after a pause. Clicking the tip
// opens the chat; the X hides it until its next cycle.
import { useEffect, useState } from 'react';
import { Bot, X } from 'lucide-react';
import ChatbotPanel from './ChatbotPanel';
import { useT } from '../LanguageContext';

const OPEN_BACKGROUND = 'linear-gradient(135deg, #374151, #1f2937)';
const CLOSED_BACKGROUND = 'linear-gradient(135deg, #C1622F, #8B3A1E)';

const TIP_TEXT = 'Need help? Ask CraftAI';
const TYPE_MS = 70;    // delay between letters
const HOLD_MS = 4000;  // full tip stays on screen
const FADE_MS = 500;   // fade-out before it goes
const REST_MS = 5 * 60 * 1000;  // hidden for 5 minutes before it types out again

// Tip cycle: typing -> hold -> fading -> rest -> typing ...
export default function ChatbotLauncher({ role }) {
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState('typing');
  const [count, setCount] = useState(0);
  const label = useT(TIP_TEXT);
  // Array.from splits by character, so letters are never cut in half
  const chars = Array.from(label || TIP_TEXT);
  const showTip = !open;
  const tipVisible = showTip && phase !== 'rest';

  useEffect(() => {
    if (!showTip) return undefined; // chat is open: pause the cycle
    let timer;
    if (phase === 'typing') {
      timer = setTimeout(() => {
        setCount(c => Math.min(c + 1, chars.length));
        if (count + 1 >= chars.length) setPhase('hold');
      }, TYPE_MS);
    } else if (phase === 'hold') {
      timer = setTimeout(() => setPhase('fading'), HOLD_MS);
    } else if (phase === 'fading') {
      timer = setTimeout(() => setPhase('rest'), FADE_MS);
    } else {
      timer = setTimeout(() => {
        setCount(0);
        setPhase('typing');
      }, REST_MS);
    }
    return () => clearTimeout(timer);
  }, [showTip, phase, count, chars.length]);

  const dismissTip = () => setPhase('rest');

  return (
    <>
      {tipVisible && (
        <div
          className={`fixed bottom-24 right-6 z-40 flex items-center gap-1 bg-white rounded-xl border border-stone-200 shadow-lg pl-2.5 pr-1 py-1.5 motion-safe:transition-opacity motion-safe:duration-500 ${phase === 'fading' ? 'opacity-0' : 'opacity-100'}`}
        >
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label={label}
            className="flex items-center gap-2 text-xs font-semibold text-gray-800 whitespace-nowrap hover:text-[#C1622F] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-400 rounded px-1"
          >
            <span aria-hidden="true" className="relative flex h-2 w-2 shrink-0">
              <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 motion-safe:animate-ping" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            <span aria-hidden="true" className="inline-flex items-center whitespace-pre">
              {chars.slice(0, count).join('')}
              {phase === 'typing' && (
                <span className="ml-0.5 inline-block h-3 w-[2px] bg-gray-700 motion-safe:animate-pulse" />
              )}
            </span>
          </button>
          <button
            type="button"
            onClick={dismissTip}
            aria-label="Dismiss tip"
            className="p-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-stone-100 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-400"
          >
            <X size={12} aria-hidden="true" />
          </button>
          {/* Pointer toward the launcher button (its centre is ~52px from the right edge) */}
          <span
            aria-hidden="true"
            className="absolute -bottom-[6px] right-[22px] w-3 h-3 rotate-45 bg-white border-r border-b border-stone-200"
          />
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        aria-label={open ? 'Close chatbot' : 'Open chatbot'}
        aria-expanded={open}
        aria-controls="craftvision-chatbot"
        data-role={role}
        className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 focus:outline-none focus-visible:ring-4 focus-visible:ring-stone-400"
        style={{
          background: open ? OPEN_BACKGROUND : CLOSED_BACKGROUND,
          boxShadow: open
            ? '0 8px 32px rgba(55,65,81,0.5)'
            : '0 8px 32px rgba(193,98,47,0.55)',
        }}
      >
        {open
          ? <X size={22} color="white" aria-hidden="true" />
          : <Bot size={24} color="white" aria-hidden="true" />}
      </button>
      {open && <ChatbotPanel role={role} onClose={() => setOpen(false)} />}
    </>
  );
}
