// Floating chatbot button, styled to match the CraftAI button (same size, gradient, shadow and
// Bot icon). A one-line tip points at it until the user dismisses it or opens the chat; that
// choice is remembered in localStorage so the tip doesn't return on every visit.
import { useState } from 'react';
import { Bot, X } from 'lucide-react';
import ChatbotPanel from './ChatbotPanel';
import { TranslatedText } from '../LanguageContext';

const OPEN_BACKGROUND = 'linear-gradient(135deg, #374151, #1f2937)';
const CLOSED_BACKGROUND = 'linear-gradient(135deg, #C1622F, #8B3A1E)';
const TIP_KEY = 'craftvision-chatbot-tip-dismissed';

function readDismissed() {
  try { return localStorage.getItem(TIP_KEY) === '1'; } catch { return false; }
}

export default function ChatbotLauncher({ role }) {
  const [open, setOpen] = useState(false);
  const [tipDismissed, setTipDismissed] = useState(readDismissed);
  const showTip = !open && !tipDismissed;

  const dismissTip = () => {
    setTipDismissed(true);
    try { localStorage.setItem(TIP_KEY, '1'); } catch { /* storage unavailable: tip just reappears */ }
  };

  const openChat = () => {
    dismissTip();
    setOpen(true);
  };

  return (
    <>
      {showTip && (
        <div className="fixed bottom-24 right-6 z-40 flex items-center gap-1 bg-white rounded-xl border border-stone-200 shadow-lg pl-3 pr-1 py-1.5">
          <button
            type="button"
            onClick={openChat}
            className="text-xs font-semibold text-gray-800 whitespace-nowrap hover:text-[#C1622F] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-400 rounded"
          >
            <TranslatedText text="Need help? Ask CraftAI" />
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
