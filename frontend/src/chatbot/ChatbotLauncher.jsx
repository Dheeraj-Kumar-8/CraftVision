// Floating button for the chatbot. Sits to the left of the existing CraftAI button.
import { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import ChatbotPanel from './ChatbotPanel';

const GRADIENT = {
  customer: 'linear-gradient(135deg, #C1622F, #8B3A1E)',
  artisan: 'linear-gradient(135deg, #9A4A24, #5C2A14)',
};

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
        className="fixed bottom-6 right-24 z-40 w-14 h-14 rounded-full shadow-2xl flex items-center justify-center text-white transition-transform duration-200 hover:scale-110 active:scale-95 focus:outline-none focus-visible:ring-4 focus-visible:ring-stone-400"
        style={{ background: GRADIENT[role] || GRADIENT.customer }}
      >
        <MessageCircle size={22} aria-hidden="true" />
      </button>
      {open && <ChatbotPanel role={role} onClose={() => setOpen(false)} />}
    </>
  );
}
