import { useState, useRef, useEffect } from 'react';
import { Bell } from 'lucide-react';
import { TranslatedText } from '../LanguageContext';
import ProfileMenu from './ProfileMenu';
import { NAV_HEADER, NAV_BAR, BrandLockup, LanguageSelect, tabClass, chipClass } from './NavParts';

const NAV_LINKS = [
  { key: 'explore',  label: 'Explore Pottery' },
  { key: 'request',  label: 'Request Design'  },
  { key: 'requests', label: 'My Requests'     },
  { key: 'orders',   label: 'My Orders'       },
];

export default function CustomerNavbar({ activeView, onViewChange, notifications = [] }) {
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (bellRef.current && !bellRef.current.contains(e.target)) setBellOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const unread = notifications.filter(n => !n.read).length;

  return (
    <header className={NAV_HEADER}>
      <div className={NAV_BAR}>
        <BrandLockup />

        <nav className="hidden items-center justify-center gap-1.5 lg:flex" aria-label="Main">
          {NAV_LINKS.map(({ key, label }) => (
            <button key={key} onClick={() => onViewChange(key)} className={tabClass(activeView === key)}>
              <TranslatedText text={label} />
            </button>
          ))}
        </nav>

        <div className="flex items-center justify-end gap-2">
          <LanguageSelect />

          {/* Notification Bell */}
          <div className="relative" ref={bellRef}>
            <button onClick={() => setBellOpen(v => !v)} aria-label="Notifications"
              className="relative flex h-10 w-10 items-center justify-center rounded-xl text-gray-600 transition-colors hover:bg-stone-100">
              <Bell size={18} />
              {unread > 0 && (
                <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#C1622F] text-[9px] font-bold text-white">
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </button>
            {bellOpen && (
              <div className="absolute right-0 top-12 z-50 w-72 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xl">
                <div className="border-b border-stone-100 px-4 py-3">
                  <p className="text-sm font-bold text-gray-900"><TranslatedText text="Notifications" /></p>
                </div>
                <div className="max-h-64 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="py-8 text-center text-xs text-gray-400">
                      <TranslatedText text="No notifications yet" />
                    </p>
                  ) : notifications.map((n, i) => (
                    <div key={i} className={`border-b border-stone-50 px-4 py-3 last:border-0 ${!n.read ? 'bg-amber-50/50' : ''}`}>
                      <p className="text-xs font-medium text-gray-800">{n.message}</p>
                      <p className="mt-0.5 text-xs text-gray-400">{n.time}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <ProfileMenu />
        </div>
      </div>

      {/* Mobile tabs */}
      <nav className="flex gap-2 overflow-x-auto px-4 pb-3 lg:hidden" aria-label="Main">
        {NAV_LINKS.map(({ key, label }) => (
          <button key={key} onClick={() => onViewChange(key)} className={chipClass(activeView === key)}>
            <TranslatedText text={label} />
          </button>
        ))}
      </nav>
    </header>
  );
}
