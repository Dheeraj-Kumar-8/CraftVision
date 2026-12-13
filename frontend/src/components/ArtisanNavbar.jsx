import { TranslatedText } from '../LanguageContext';
import ProfileMenu from './ProfileMenu';
import { NAV_HEADER, NAV_BAR, BrandLockup, LanguageSelect, tabClass, chipClass } from './NavParts';

const NAV_TABS = [
  { key: 'requests', label: 'Customer Requests' },
  { key: 'orders',   label: 'Orders' },
  { key: 'catalog',  label: 'Add Made Craft' },
  { key: 'analysis', label: 'Pottery Analysis' },
  { key: 'price',    label: 'Price Prediction' },
];

export default function ArtisanNavbar({ activeTab, onTabChange, pendingCount = 0 }) {
  return (
    <header className={NAV_HEADER}>
      <div className={NAV_BAR}>
        <BrandLockup />

        <nav className="hidden items-center justify-center gap-1.5 lg:flex" aria-label="Main">
          {NAV_TABS.map(({ key, label }) => (
            <button key={key} onClick={() => onTabChange(key)} className={`relative ${tabClass(activeTab === key)}`}>
              <TranslatedText text={label} />
              {key === 'requests' && pendingCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#C1622F] text-[9px] font-bold text-white">
                  {pendingCount > 9 ? '9+' : pendingCount}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="flex items-center justify-end gap-2">
          <LanguageSelect />
          <ProfileMenu />
        </div>
      </div>

      {/* Mobile tabs */}
      <nav className="flex gap-2 overflow-x-auto px-4 pb-3 lg:hidden" aria-label="Main">
        {NAV_TABS.map(({ key, label }) => (
          <button key={key} onClick={() => onTabChange(key)} className={`relative ${chipClass(activeTab === key)}`}>
            <TranslatedText text={label} />
            {key === 'requests' && pendingCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-red-500 text-[8px] font-bold text-white">
                {pendingCount}
              </span>
            )}
          </button>
        ))}
      </nav>
    </header>
  );
}
