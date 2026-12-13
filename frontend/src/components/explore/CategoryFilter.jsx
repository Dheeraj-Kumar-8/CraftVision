import { TranslatedText } from '../../LanguageContext';

// Pill group. `facets` is [{ value, count }]; the first entry is the "All" option.
export default function CategoryFilter({ label, facets, value, onChange, scrollOnMobile = false }) {
  return (
    <div role="group" aria-label={label} className={`flex gap-2 ${scrollOnMobile ? '-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0' : 'flex-wrap'}`}>
      {facets.map(f => {
        const on = f.value === value;
        return (
          <button key={f.value} type="button" onClick={() => onChange(f.value)} aria-pressed={on}
            className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7C3F25] ${
              on ? 'border-[#B85C38] bg-[#B85C38] text-white'
                 : 'border-[#E8D9C8] bg-white text-[#44403C] hover:border-[#B85C38]/50 hover:text-[#7C3F25]'}`}>
            <TranslatedText text={f.value} />
            <span className={`text-xs ${on ? 'text-white/85' : 'text-[#78716C]'}`}>{f.count}</span>
          </button>
        );
      })}
    </div>
  );
}
