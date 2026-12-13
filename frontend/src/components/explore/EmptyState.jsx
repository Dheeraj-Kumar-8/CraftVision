import { SearchX } from 'lucide-react';
import { TranslatedText } from '../../LanguageContext';

export default function EmptyState({ query, onReset }) {
  return (
    <div className="rounded-2xl border border-dashed border-[#E8D9C8] bg-white px-6 py-14 text-center" role="status">
      <SearchX size={36} className="mx-auto text-[#B85C38]/60" aria-hidden="true" />
      <h3 className="mt-3 text-lg font-bold text-[#292524]"><TranslatedText text="No pottery found" /></h3>
      <p className="mx-auto mt-1 max-w-sm text-sm text-[#78716C]">
        {query ? <>“{query}” — </> : null}
        <TranslatedText text="Try a different search term or category, or browse the full collection." />
      </p>
      <button type="button" onClick={onReset}
        className="mt-5 min-h-11 rounded-xl bg-[#B85C38] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#7C3F25] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7C3F25]">
        <TranslatedText text="Clear search & browse all" />
      </button>
    </div>
  );
}
