// Shown after each sign-in: "Welcome, {first name}" types out letter by letter, holds briefly,
// then fades away. Rendered once in App so it stays on screen while the page changes.
import { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';

const TYPE_MS = 85;     // delay per letter
const HOLD_MS = 1600;   // how long the full message stays before fading
const FADE_MS = 700;    // matches the fade transition below

export default function WelcomeSplash() {
  const { welcome, clearWelcome } = useAuth();
  const [text, setText] = useState('');
  const [phase, setPhase] = useState('hidden');   // hidden | typing | hold | fade

  const id = welcome?.id;
  const name = welcome?.name;

  // 1) Type the message on each new sign-in.
  useEffect(() => {
    if (!id) return undefined;
    const message = `Welcome, ${name}`;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      setText(message);
      setPhase('hold');
      return undefined;
    }
    setText('');
    setPhase('typing');
    let i = 0;
    const typer = setInterval(() => {
      i += 1;
      setText(message.slice(0, i));
      if (i >= message.length) {
        clearInterval(typer);
        setPhase('hold');
      }
    }, TYPE_MS);
    return () => clearInterval(typer);
  }, [id, name]);

  // 2) Hold, then fade, then remove.
  useEffect(() => {
    if (phase === 'hold') {
      const t = setTimeout(() => setPhase('fade'), HOLD_MS);
      return () => clearTimeout(t);
    }
    if (phase === 'fade') {
      const t = setTimeout(() => {
        setPhase('hidden');
        clearWelcome();
      }, FADE_MS);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [phase, clearWelcome]);

  if (!welcome || phase === 'hidden') return null;

  const fading = phase === 'fade';

  return (
    <div role="status" aria-live="polite"
      className={`pointer-events-none fixed inset-0 z-[70] flex items-center justify-center transition-opacity duration-700 ${
        fading ? 'opacity-0' : 'opacity-100'
      }`}>
      <div className="absolute inset-0 bg-stone-900/45" />
      <div className="relative text-center px-6">
        <p className="text-3xl sm:text-5xl font-bold tracking-tight text-white drop-shadow-md">
          {text}
          <span aria-hidden="true"
            className={`inline-block ml-1 w-[3px] h-[0.85em] align-middle bg-amber-300 ${
              phase === 'typing' ? 'animate-pulse' : 'invisible'
            }`} />
        </p>
        <p className="mt-3 text-xs sm:text-sm font-semibold uppercase tracking-[0.3em] text-amber-200">
          CraftVision
        </p>
      </div>
    </div>
  );
}
