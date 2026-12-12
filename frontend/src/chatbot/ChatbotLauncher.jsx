// Floating chatbot button. Styled to match the CraftAI button (same size, gradient, shadow,
// pulse ring and Bot icon) so the two read as one assistant. Sits left of the CraftAI button.
import { useState } from 'react';
import { Bot, X } from 'lucide-react';
import ChatbotPanel from './ChatbotPanel';

const OPEN_BACKGROUND = 'linear-gradient(135deg, #374151, #1f2937)';
const CLOSED_BACKGROUND = 'linear-gradient(135deg, #C1622F, #8B3A1E)';

export default function ChatbotLauncher({ role }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        aria-label={open ? 'Close chatbot' : 'Open chatbot'}
        aria-expanded={open}
        aria-controls="craftvision-chatbot"
        data-role={role}
        className="fixed bottom-6 right-22 z-40 w-14 h-14 rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 focus:outline-none focus-visible:ring-4 focus-visible:ring-stone-400"
        style={{
          background: open ? OPEN_BACKGROUND : CLOSED_BACKGROUND,
          boxShadow: open
            ? '0 8px 32px rgba(55,65,81,0.5)'
            : '0 8px 32px rgba(193,98,47,0.55)',
        }}
      >
        {!open && (
          <span
            className="absolute inset-0 rounded-full animate-ping opacity-30"
            style={{ background: 'rgba(193,98,47,0.6)' }}
            aria-hidden="true"
          />
        )}
        {open
          ? <X size={22} color="white" aria-hidden="true" />
          : <Bot size={24} color="white" aria-hidden="true" />}
      </button>
      {open && <ChatbotPanel role={role} onClose={() => setOpen(false)} />}
    </>
  );
}
