import { useId, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useT } from '../../LanguageContext';
import { getSuggestions, POPULAR_SEARCHES } from '../../data/potteryCatalogue';

// Search field with live suggestions (ARIA combobox). The text lives in the dashboard's
// `searchQuery`, so this field and the navbar field always show the same value.
export default function SearchBar({ value, onChange, vocabulary }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const id = useId();
  const listId = `${id}-list`;
  const placeholder = useT('Search by name, material, style, e.g. “terracotta vase”');
  const tClear = useT('Clear search');
  const tSearch = useT('Search pottery');

  const options = useMemo(() => {
    if (!value.trim()) return POPULAR_SEARCHES.map(label => ({ label, kind: 'Popular' }));
    return getSuggestions(vocabulary, value);
  }, [value, vocabulary]);
  const showList = open && options.length > 0;

  const pick = (label) => { onChange(label); setOpen(false); setActive(-1); };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive(a => (a + 1) % options.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => (a <= 0 ? options.length - 1 : a - 1)); }
    else if (e.key === 'Enter' && showList && active >= 0) { e.preventDefault(); pick(options[active].label); }
    else if (e.key === 'Escape' && open) { e.stopPropagation(); setOpen(false); setActive(-1); }
  };

  return (
    <div className="relative w-full">
      <div className="flex items-center gap-2 rounded-xl border border-[#E8D9C8] bg-white px-3 transition-shadow focus-within:border-[#B85C38] focus-within:ring-2 focus-within:ring-[#B85C38]/25">
        <Search size={16} className="shrink-0 text-[#78716C]" aria-hidden="true" />
        <input
          type="search" role="combobox" aria-label={tSearch} aria-autocomplete="list"
          aria-expanded={showList} aria-controls={listId}
          aria-activedescendant={showList && active >= 0 ? `${id}-opt-${active}` : undefined}
          value={value} placeholder={placeholder} autoComplete="off"
          onChange={(e) => { onChange(e.target.value); setOpen(true); setActive(-1); }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          className="min-h-11 min-w-0 flex-1 bg-transparent text-sm text-[#292524] placeholder:text-[#78716C] focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {value && (
          <button type="button" onClick={() => { onChange(''); setActive(-1); }} aria-label={tClear}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#78716C] hover:bg-[#F3EBDF] hover:text-[#292524] focus-visible:outline-2 focus-visible:outline-[#7C3F25]">
            <X size={15} aria-hidden="true" />
          </button>
        )}
      </div>

      {showList && (
        <ul id={listId} role="listbox"
          className="absolute left-0 right-0 top-full z-30 mt-1 max-h-72 overflow-auto rounded-xl border border-[#E8D9C8] bg-white py-1 shadow-lg">
          {options.map((o, i) => (
            <li key={`${o.kind}-${o.label}`} id={`${id}-opt-${i}`} role="option" aria-selected={i === active}
              onMouseDown={(e) => { e.preventDefault(); pick(o.label); }}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-center justify-between gap-3 px-3 py-2 text-sm ${i === active ? 'bg-[#F3EBDF]' : ''}`}>
              <span className="truncate text-[#292524]">{o.label}</span>
              <span className="shrink-0 text-xs text-[#78716C]">{o.kind}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
