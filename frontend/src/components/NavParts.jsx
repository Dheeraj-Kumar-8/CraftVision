import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useLanguage } from '../LanguageContext';
import PotteryLogo from './PotteryLogo';

// Shared pieces of the portal navbars (customer and artisan), so both are spaced and sized the same.

// Bar: brand on the left, tabs centred in the space between, controls on the right.
export const NAV_HEADER = 'sticky top-0 z-50 border-b border-stone-200/80 bg-white/85 shadow-sm backdrop-blur-lg';
export const NAV_BAR = 'mx-auto grid h-16 max-w-7xl grid-cols-[auto_1fr_auto] items-center gap-6 px-4 lg:px-6';

const LANGUAGES = [
  { code: 'en', label: 'EN',       native: 'English'  },
  { code: 'hi', label: 'हिन्दी',   native: 'Hindi'    },
  { code: 'te', label: 'తెలుగు',   native: 'Telugu'   },
  { code: 'ta', label: 'தமிழ்',    native: 'Tamil'    },
  { code: 'kn', label: 'ಕನ್ನಡ',    native: 'Kannada'  },
  { code: 'bn', label: 'বাংলা',    native: 'Bengali'  },
  { code: 'mr', label: 'मराठी',    native: 'Marathi'  },
];

// Logo tile and wordmark. Same place and size in every portal.
export function BrandLockup() {
  return (
    <div className="flex shrink-0 items-center gap-2.5">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C1622F]/10 ring-1 ring-inset ring-[#C1622F]/20">
        <PotteryLogo size={26} className="text-[#C1622F]" />
      </span>
      <span className="text-lg font-bold tracking-tight text-gray-900">CraftVision</span>
    </div>
  );
}

// Desktop tab: same height, radius and padding in both portals.
export const tabClass = (active) =>
  `inline-flex h-10 items-center whitespace-nowrap rounded-xl px-4 text-sm font-medium transition-colors ${
    active ? 'bg-[#C1622F]/10 font-semibold text-[#C1622F]' : 'text-gray-600 hover:bg-stone-100 hover:text-gray-900'
  }`;

// Chip in the mobile tab strip.
export const chipClass = (active) =>
  `inline-flex h-8 shrink-0 items-center whitespace-nowrap rounded-full px-3.5 text-xs font-medium transition-colors ${
    active ? 'bg-[#C1622F] text-white' : 'bg-stone-100 text-gray-600'
  }`;

// Language picker. Reads and writes the shared language context.
export function LanguageSelect() {
  const { lang, setLang } = useLanguage();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const current = LANGUAGES.find(l => l.code === lang) || LANGUAGES[0];

  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen(v => !v)} aria-haspopup="listbox" aria-expanded={open}
        className="flex h-10 items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 text-sm font-semibold text-gray-700 transition-colors hover:border-[#C1622F]/40">
        {current.label}
        <ChevronDown size={13} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-50 w-40 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xl">
          {LANGUAGES.map(l => (
            <button key={l.code} type="button" onClick={() => { setLang(l.code); setOpen(false); }}
              className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-sm transition-colors ${
                lang === l.code ? 'bg-amber-50 font-semibold text-[#C1622F]' : 'text-gray-700 hover:bg-stone-50'
              }`}>
              <span>{l.label}</span>
              {l.code !== 'en' && <span className="text-xs text-gray-400">{l.native}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
