import { memo } from 'react';
import { TranslatedText, useT } from '../../LanguageContext';
import { formatPrice } from '../../data/potteryCatalogue';
import SafeImage from './SafeImage';

// Catalogue tile: photo, name, type and material, price, then the actions.
// Buy only shows for artisan products that have a price; catalogue items are quote-only for now.
function PotteryCard({ item, onOpen, onCustomize, onBuy }) {
  const tViewDetails = useT('View Details');
  const tCustomize = useT('Customize');
  const tBuy = useT('Buy now');
  const price = item.isLive ? (item.budget ? `₹${item.budget}` : null) : formatPrice(item);
  const canBuy = item.isLive && item.priceInr > 0;

  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-[#E8D9C8] bg-white transition-shadow duration-200 hover:shadow-md focus-within:shadow-md">
      <button type="button" onClick={() => onOpen(item)}
        aria-label={`${tViewDetails}: ${item.name}`}
        className="relative block aspect-square w-full overflow-hidden bg-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#7C3F25]">
        <SafeImage src={item.primaryImage} alt={item.name}
          width="180" height="180"
          className="h-full w-full object-contain p-3 transition-transform duration-500 motion-reduce:transition-none group-hover:scale-105" />
        {item.isLive && (
          <span className="absolute left-2 top-2 rounded bg-green-700 px-2 py-0.5 text-[11px] font-semibold text-white">
            <TranslatedText text="Live" />
          </span>
        )}
      </button>

      <div className="flex flex-1 flex-col gap-1 p-3 sm:p-4">
        <h3 className="min-h-[2.5rem] line-clamp-2 text-sm font-medium leading-snug text-[#0F1111] sm:text-[15px]">
          <TranslatedText text={item.name} />
        </h3>
        <p className="text-xs text-[#78716C]">
          <TranslatedText text={item.productType} /> · <TranslatedText text={item.material} />
        </p>
        <p className="mt-1 text-lg font-semibold text-[#0F1111]">
          {price ?? <span className="text-sm font-medium text-[#78716C]"><TranslatedText text="Request Quote" /></span>}
        </p>
        <div className="mt-auto pt-2">
          {canBuy ? (
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => onBuy(item)}
                className="cv-btn cv-btn-primary !min-h-9 !text-sm">
                {tBuy}
              </button>
              <button type="button" onClick={() => onCustomize(item)}
                className="cv-btn cv-btn-secondary !min-h-9 !text-sm">
                {tCustomize}
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => onCustomize(item)}
              className="cv-btn cv-btn-primary w-full !min-h-9 !text-sm">
              {tCustomize}
            </button>
          )}
          <button type="button" onClick={() => onOpen(item)}
            className="mt-1.5 w-full rounded py-1 text-center text-xs font-medium text-[#7C3F25] hover:underline focus-visible:outline-2 focus-visible:outline-[#7C3F25]">
            {tViewDetails}
          </button>
        </div>
      </div>
    </article>
  );
}

export default memo(PotteryCard);
