import { memo } from 'react';
import { ArrowRight, Camera } from 'lucide-react';
import { TranslatedText, useT } from '../../LanguageContext';
import { formatPrice } from '../../data/potteryCatalogue';
import SafeImage from './SafeImage';

function PotteryCard({ item, onOpen, onCustomize }) {
  const tViewDetails = useT('View Details');
  const tCustomize = useT('Customize');
  const price = item.isLive ? (item.budget ? `₹${item.budget}` : null) : formatPrice(item);
  const count = item.images.length;

  return (
    <article className="group flex flex-col bg-white rounded-2xl border border-[#E8D9C8] overflow-hidden transition-[box-shadow,border-color,transform] duration-200 hover:-translate-y-1 hover:shadow-lg hover:border-[#B85C38]/40 focus-within:border-[#B85C38]/60">
      <button type="button" onClick={() => onOpen(item)}
        aria-label={`${tViewDetails}: ${item.name}`}
        className="relative block aspect-square w-full overflow-hidden bg-[#F3EBDF] cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#7C3F25]">
        <SafeImage src={item.primaryImage} alt={`${item.name} — photo 1 of ${count}`}
          width="180" height="180"
          className="h-full w-full object-cover transition-transform duration-500 motion-reduce:transition-none group-hover:scale-105" />
        <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-semibold text-[#7C3F25] border border-[#E8D9C8]">
          <TranslatedText text={item.category} />
        </span>
        {item.isLive && (
          <span className="absolute left-2.5 top-9 rounded-full bg-green-700 px-2.5 py-0.5 text-xs font-semibold text-white">
            <TranslatedText text="Live" />
          </span>
        )}
        <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[#292524]/80 px-2 py-0.5 text-xs font-medium text-white"
          aria-label={`${count} photos`}>
          <Camera size={11} aria-hidden="true" /> 1/{count}
        </span>
      </button>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-[15px] font-bold leading-snug text-[#292524] min-h-[2.5rem] line-clamp-2">
          <TranslatedText text={item.name} />
        </h3>
        <p className="mt-0.5 text-xs text-[#78716C]">
          <TranslatedText text={item.productType} /> · <TranslatedText text={item.material} />
        </p>
        <div className="mt-2 flex flex-wrap gap-1 min-h-[1.5rem]">
          {item.tags.slice(0, 3).map(t => (
            <span key={t} className="rounded-full bg-[#FAF7F2] border border-[#E8D9C8] px-2 py-0.5 text-[11px] text-[#57534E]">{t}</span>
          ))}
        </div>
        <p className="mt-3 text-sm font-semibold text-[#292524]">
          {price ?? <span className="font-medium text-[#78716C]"><TranslatedText text="Request Quote" /></span>}
        </p>
        <div className="mt-auto grid grid-cols-2 gap-2 pt-3">
          <button type="button" onClick={() => onOpen(item)}
            className="cv-btn cv-btn-secondary !min-h-10 !px-2 !text-xs">
            {tViewDetails}
          </button>
          <button type="button" onClick={() => onCustomize(item)}
            className="cv-btn cv-btn-primary !min-h-10 !gap-1 !px-2 !text-xs">
            {tCustomize} <ArrowRight size={12} aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}

export default memo(PotteryCard);
