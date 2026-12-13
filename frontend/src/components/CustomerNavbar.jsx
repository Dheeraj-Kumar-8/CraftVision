import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../AuthContext';
import { useNavigate } from 'react-router-dom';
import { Search, X, Bell, ChevronDown, LogOut, User } from 'lucide-react';
import { useLanguage, TranslatedText, useT } from '../LanguageContext';

const LANGUAGES = [
  { code: 'en', label: 'EN',       native: 'English'  },
  { code: 'hi', label: 'हिन्दी',   native: 'Hindi'    },
  { code: 'te', label: 'తెలుగు',   native: 'Telugu'   },
  { code: 'ta', label: 'தமிழ்',    native: 'Tamil'    },
  { code: 'kn', label: 'ಕನ್ನಡ',    native: 'Kannada'  },
  { code: 'bn', label: 'বাংলা',    native: 'Bengali'  },
  { code: 'mr', label: 'मराठी',    native: 'Marathi'  },
];

const NAV_LINKS = [
  { key: 'explore',  label: 'Explore Pottery' },
  { key: 'request',  label: 'Request Design'  },
  { key: 'requests', label: 'My Requests'     },
];

function PotteryLogo() {
  return (
    <svg width="28" height="28" viewBox="0 0 64 64" fill="none">
      <path d="M22 46 C18 38 17 28 19 20 C21 13 26 10 32 10 C38 10 43 13 45 20 C47 28 46 38 42 46 Z"
        stroke="#C1622F" strokeWidth="2.5" fill="#FEF3ED" />
      <ellipse cx="32" cy="20" rx="10" ry="4" stroke="#C1622F" strokeWidth="1.5" fill="none" />
      <ellipse cx="32" cy="30" rx="13" ry="4" stroke="#C1622F" strokeWidth="1.5" fill="none" />
      <ellipse cx="32" cy="40" rx="11" ry="3.5" stroke="#C1622F" strokeWidth="1.5" fill="none" />
      <ellipse cx="32" cy="52" rx="12" ry="3" fill="#C1622F" opacity="0.25" />
    </svg>
  );
}

export default function CustomerNavbar({ activeView, onViewChange, searchQuery, onSearchChange, notifications = [] }) {
  const { auth, logout } = useAuth();
  const navigate = useNavigate();
  const { lang, setLang } = useLanguage();

  const [profileOpen, setProfileOpen] = useState(false);
  const [bellOpen, setBellOpen]       = useState(false);
  const [langOpen, setLangOpen]       = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  const profileRef = useRef(null);
  const bellRef    = useRef(null);
  const langRef    = useRef(null);

  const phSearch = useT('Search pottery, clay, glaze…');

  useEffect(() => {
    const handler = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
      if (bellRef.current    && !bellRef.current.contains(e.target))    setBellOpen(false);
      if (langRef.current    && !langRef.current.contains(e.target))    setLangOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = () => { logout(); navigate('/login'); };
  const unread = notifications.filter(n => !n.read).length;
  const currentLang = LANGUAGES.find(l => l.code === lang) || LANGUAGES[0];

  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-lg border-b border-stone-200/80 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center gap-4">

        {/* Brand — proper noun, not translated */}
        <div className="flex items-center gap-2 shrink-0 mr-2">
          <PotteryLogo />
          <span className="text-lg font-bold text-gray-900 tracking-tight">CraftVision</span>
        </div>

        {/* Nav Links */}
        <nav className="hidden md:flex items-center gap-1">
          {NAV_LINKS.map(({ key, label }) => (
            <button key={key} onClick={() => onViewChange(key)}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                activeView === key
                  ? 'bg-[#C1622F]/10 text-[#C1622F] font-semibold'
                  : 'text-gray-600 hover:bg-stone-100 hover:text-gray-900'
              }`}>
              <TranslatedText text={label} />
            </button>
          ))}
        </nav>

        {/* Search Bar — Explore has its own prominent field; this one serves My Requests */}
        {activeView === 'requests' && (
          <div className={`flex-1 max-w-xs hidden lg:flex items-center gap-2 bg-stone-100 rounded-xl px-3 py-2 transition-all ${
            searchFocused ? 'ring-2 ring-[#C1622F]/30 bg-white border border-[#C1622F]/30' : ''
          }`}>
            <Search size={14} className="text-gray-400 shrink-0" />
            <input
              value={searchQuery}
              onChange={e => onSearchChange(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              placeholder={phSearch}
              className="flex-1 bg-transparent text-sm text-gray-700 placeholder-gray-400 focus:outline-none min-w-0"
            />
            {searchQuery && (
              <button onClick={() => onSearchChange('')} className="text-gray-400 hover:text-gray-600 shrink-0">
                <X size={13} />
              </button>
            )}
          </div>
        )}

        <div className="flex-1" />

        {/* Right Controls */}
        <div className="flex items-center gap-2">

          {/* Language Selector */}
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

          {/* Notification Bell */}
          <div className="relative" ref={bellRef}>
            <button onClick={() => setBellOpen(v => !v)}
              className="relative w-9 h-9 flex items-center justify-center rounded-xl hover:bg-stone-100 transition-colors text-gray-600">
              <Bell size={18} />
              {unread > 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-[#C1622F] text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </button>
            {bellOpen && (
              <div className="absolute right-0 top-11 w-72 bg-white rounded-2xl shadow-xl border border-stone-200 overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-stone-100">
                  <p className="text-sm font-bold text-gray-900"><TranslatedText text="Notifications" /></p>
                </div>
                <div className="max-h-64 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="text-xs text-gray-400 text-center py-8">
                      <TranslatedText text="No notifications yet" />
                    </p>
                  ) : notifications.map((n, i) => (
                    <div key={i} className={`px-4 py-3 border-b border-stone-50 last:border-0 ${!n.read ? 'bg-amber-50/50' : ''}`}>
                      <p className="text-xs font-medium text-gray-800">{n.message}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{n.time}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Profile Dropdown */}
          <div className="relative" ref={profileRef}>
            <button onClick={() => setProfileOpen(v => !v)}
              className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl hover:bg-stone-100 transition-colors">
              <div className="w-7 h-7 rounded-lg bg-[#C1622F]/15 flex items-center justify-center">
                <User size={14} className="text-[#C1622F]" />
              </div>
              <span className="text-sm font-medium text-gray-700 hidden sm:block max-w-[100px] truncate">{auth?.name}</span>
              <ChevronDown size={13} className={`text-gray-400 transition-transform ${profileOpen ? 'rotate-180' : ''}`} />
            </button>
            {profileOpen && (
              <div className="absolute right-0 top-11 w-52 bg-white rounded-2xl shadow-xl border border-stone-200 overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-stone-100">
                  <p className="text-sm font-semibold text-gray-900 truncate">{auth?.name}</p>
                  <span className="inline-block mt-1 text-xs font-semibold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
                    <TranslatedText text="Customer" />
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
      <div className="md:hidden flex gap-1 px-4 pb-2 overflow-x-auto">
        {NAV_LINKS.map(({ key, label }) => (
          <button key={key} onClick={() => onViewChange(key)}
            className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeView === key ? 'bg-[#C1622F] text-white' : 'bg-stone-100 text-gray-600'
            }`}>
            <TranslatedText text={label} />
          </button>
        ))}
      </div>
    </header>
  );
}
