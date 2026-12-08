import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../AuthContext';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, User } from 'lucide-react';
import { useLanguage, TranslatedText } from '../LanguageContext';

const LANGUAGES = [
  { code: 'en', label: 'EN',       native: 'English'  },
  { code: 'hi', label: 'हिन्दी',   native: 'Hindi'    },
  { code: 'te', label: 'తెలుగు',   native: 'Telugu'   },
  { code: 'ta', label: 'தமிழ்',    native: 'Tamil'    },
  { code: 'kn', label: 'ಕನ್ನಡ',    native: 'Kannada'  },
  { code: 'bn', label: 'বাংলা',    native: 'Bengali'  },
  { code: 'mr', label: 'मराठी',    native: 'Marathi'  },
];

const NAV_TABS = [
  { key: 'requests', label: 'Customer Requests' },
  { key: 'catalog',  label: 'Add Made Craft'    },
  { key: 'analysis', label: 'Pottery Analysis'  },
  { key: 'price',    label: 'Price Prediction'  },
];

function KilnIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 64 64" fill="none">
      <rect x="12" y="28" width="40" height="28" rx="3" fill="#FEF3ED" stroke="#C1622F" strokeWidth="2"/>
      <path d="M12 28 C12 16 22 10 32 10 C42 10 52 16 52 28" stroke="#C1622F" strokeWidth="2" fill="none"/>
      <rect x="24" y="38" width="16" height="18" rx="2" fill="#C1622F" opacity="0.2" stroke="#C1622F" strokeWidth="1.5"/>
      <circle cx="32" cy="22" r="4" fill="#C1622F" opacity="0.4"/>
      <line x1="20" y1="34" x2="20" y2="50" stroke="#C1622F" strokeWidth="1" opacity="0.4"/>
      <line x1="44" y1="34" x2="44" y2="50" stroke="#C1622F" strokeWidth="1" opacity="0.4"/>
    </svg>
  );
}

export default function ArtisanNavbar({ activeTab, onTabChange, pendingCount = 0 }) {
  const { auth, logout } = useAuth();
  const navigate = useNavigate();
  const { lang, setLang } = useLanguage();
  const [profileOpen, setProfileOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const profileRef = useRef(null);
  const langRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
      if (langRef.current && !langRef.current.contains(e.target)) setLangOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = () => { logout(); navigate('/login'); };
  const currentLang = LANGUAGES.find(l => l.code === lang) || LANGUAGES[0];

  return (
    <header className="sticky top-0 z-50 bg-white/85 backdrop-blur-lg border-b border-stone-200/80 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center gap-3">

        {/* Brand — proper nouns kept in English */}
        <div className="flex items-center gap-2 shrink-0 mr-1">
          <KilnIcon />
          <div className="leading-tight">
            <span className="text-base font-bold text-gray-900 tracking-tight block">CraftVision</span>
            <span className="text-[10px] font-semibold text-[#C1622F] uppercase tracking-widest -mt-0.5 block">Studio</span>
          </div>
        </div>

        {/* Nav Tabs — labels go through TranslatedText */}
        <nav className="hidden lg:flex items-center gap-0.5 flex-1">
          {NAV_TABS.map(({ key, label }) => (
            <button key={key} onClick={() => onTabChange(key)}
              className={`relative px-3.5 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                activeTab === key
                  ? 'bg-[#C1622F]/10 text-[#C1622F] font-semibold'
                  : 'text-gray-600 hover:bg-stone-100 hover:text-gray-900'
              }`}>
              <TranslatedText text={label} />
              {key === 'requests' && pendingCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#C1622F] text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                  {pendingCount > 9 ? '9+' : pendingCount}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="flex-1 lg:flex-none" />

        {/* Right Controls */}
        <div className="flex items-center gap-2">

          {/* Language Selector — reads/writes shared context directly */}
          <div className="relative" ref={langRef}>
            <button onClick={() => setLangOpen(v => !v)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border border-stone-200 bg-white hover:border-[#C1622F]/40 transition-colors text-gray-700">
              {currentLang.label}
              <ChevronDown size={11} className={`transition-transform ${langOpen ? 'rotate-180' : ''}`} />
            </button>
            {langOpen && (
              <div className="absolute right-0 top-10 w-40 bg-white rounded-xl shadow-xl border border-stone-200 overflow-hidden z-50">
                {LANGUAGES.map(l => (
                  <button key={l.code} onClick={() => { setLang(l.code); setLangOpen(false); }}
                    className={`w-full text-left px-4 py-2.5 text-sm transition-colors flex items-center justify-between ${
                      lang === l.code ? 'bg-amber-50 text-[#C1622F] font-semibold' : 'text-gray-700 hover:bg-stone-50'
                    }`}>
                    <span>{l.label}</span>
                    {l.code !== 'en' && <span className="text-xs text-gray-400">{l.native}</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Profile Dropdown */}
          <div className="relative" ref={profileRef}>
            <button onClick={() => setProfileOpen(v => !v)}
              className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl hover:bg-stone-100 transition-colors">
              <div className="w-7 h-7 rounded-lg bg-purple-100 flex items-center justify-center">
                <User size={14} className="text-purple-600" />
              </div>
              <span className="text-sm font-medium text-gray-700 hidden sm:block max-w-[90px] truncate">{auth?.name}</span>
              <ChevronDown size={12} className={`text-gray-400 transition-transform ${profileOpen ? 'rotate-180' : ''}`} />
            </button>
            {profileOpen && (
              <div className="absolute right-0 top-11 w-52 bg-white rounded-2xl shadow-xl border border-stone-200 overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-stone-100">
                  <p className="text-sm font-semibold text-gray-900 truncate">{auth?.name}</p>
                  <span className="inline-block mt-1 text-xs font-semibold bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">
                    <TranslatedText text="Artisan" />
                  </span>
                </div>
                <button onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-4 py-3 text-sm text-red-500 hover:bg-red-50 transition-colors">
                  <LogOut size={14} /> <TranslatedText text="Logout" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Nav */}
      <div className="lg:hidden flex gap-1 px-4 pb-2 overflow-x-auto">
        {NAV_TABS.map(({ key, label }) => (
          <button key={key} onClick={() => onTabChange(key)}
            className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-all relative ${
              activeTab === key ? 'bg-[#C1622F] text-white' : 'bg-stone-100 text-gray-600'
            }`}>
            <TranslatedText text={label} />
            {key === 'requests' && pendingCount > 0 && (
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-red-500 text-white text-[8px] font-bold rounded-full flex items-center justify-center">
                {pendingCount}
              </span>
            )}
          </button>
        ))}
      </div>
    </header>
  );
}
