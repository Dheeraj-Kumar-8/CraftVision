import { useEffect, useMemo, useState } from 'react';
import api from '../../api';
import { TranslatedText, useT } from '../../LanguageContext';
import {
  CATALOGUE, buildVocabulary, filterProducts, toCustomizeItem,
} from '../../data/potteryCatalogue';
import PotteryCard from './PotteryCard';
import ProductDetailsModal from './ProductDetailsModal';
import SearchBar from './SearchBar';
import EmptyState from './EmptyState';
import BuyModal from './BuyModal';

const LIVE_TYPE = {
  Vase: 'Vases', Planter: 'Planters', Bowl: 'Bowls', Diya: 'Diyas', Pitcher: 'Pitchers',
  'Wall Plate': 'Plates', 'Cup Set': 'Cups & Tea Sets', Pot: 'Traditional Pots',
};
const LIVE_MATERIALS = ['Terracotta', 'Black Clay', 'Ceramic'];

// Artisan-uploaded products from the existing /customer/gallery API, adapted to the catalogue shape.
const fromLive = (p) => {
  const img = p.image_url ? `http://localhost:5000${p.image_url}` : null;
  return {
    id: p._id, name: p.title, isLive: true, source: 'live',
    category: LIVE_MATERIALS.includes(p.material) ? p.material : 'Other',
    material: p.material || 'Clay',
    productType: LIVE_TYPE[p.product_type] || 'Other',
    style: p.style || '', colour: p.colour || '', size: p.size || '',
    pattern: p.pattern || '',
    patterns: p.pattern ? [p.pattern] : [],
    tags: [p.style, p.pattern, p.colour].filter(Boolean),
    description: '',
    budget: p.price_inr ? Number(p.price_inr).toLocaleString('en-IN') : '',
    priceInr: Number(p.price_inr) || 0,
    artisanName: p.artisanName || '',
    primaryImage: img, images: img ? [img] : [],
  };
};

export default function ExploreView({ searchQuery, onSearchChange, onCustomize, onGoToOrders }) {
  const [live, setLive] = useState([]);
  const [selected, setSelected] = useState(null);
  const [buying, setBuying] = useState(null);

  const tCollection = useT('Tradition Meets Intelligence');

  useEffect(() => {
    let cancelled = false;
    api.get('/customer/gallery').then(({ data }) => { if (!cancelled) setLive(data.map(fromLive)); }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const items = useMemo(() => [...CATALOGUE, ...live], [live]);
  const vocabulary = useMemo(() => buildVocabulary(items), [items]);
  const results = useMemo(() => filterProducts(items, { query: searchQuery }), [items, searchQuery]);

  const query = searchQuery.trim();
  const reset = () => onSearchChange('');
  const customize = (item) => { setSelected(null); onCustomize(item.isLive ? item : toCustomizeItem(item)); };
  const buy = (item) => { setSelected(null); setBuying(item); };

  return (
    <div className="cv-enter">
      <section className="mb-4 rounded-2xl bg-gradient-to-r from-[#1c100a]/85 via-[#1c100a]/55 to-[#1c100a]/10 px-5 py-5 sm:px-8 sm:py-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E5BC66]">{tCollection}</p>
        <h2 className="mt-1.5 max-w-2xl text-xl font-bold leading-tight tracking-tight text-white sm:text-3xl">
          <TranslatedText text="Discover the Art of Handcrafted Pottery" />
        </h2>
        <p className="mt-1.5 max-w-xl text-sm text-[#F3EBDF]">
          <TranslatedText text="Explore timeless craftsmanship, discover unique pottery designs, and personalize every creation to your vision." />
        </p>
      </section>

      <div className="cv-surface">
        <SearchBar value={searchQuery} onChange={onSearchChange} vocabulary={vocabulary} />

        <div className="mt-4 flex items-center justify-between gap-3 border-b border-[#E8D9C8] pb-3">
          <p className="text-sm text-[#57534E]" role="status" aria-live="polite">
            <span className="font-semibold text-[#292524]">{results.length}</span>{' '}
            <TranslatedText text={results.length === 1 ? 'result' : 'results'} />
            {query && (
              <>
                {' '}<TranslatedText text="for" />{' '}
                <span className="font-semibold text-[#292524]">“{query}”</span>
              </>
            )}
          </p>
          {query && (
            <button type="button" onClick={reset}
              className="min-h-9 rounded-lg px-3 text-sm font-semibold text-[#7C3F25] underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-[#7C3F25]">
              <TranslatedText text="Clear search" />
            </button>
          )}
        </div>

        {results.length === 0 ? (
          <div className="mt-4">
            <EmptyState query={query} onReset={reset} />
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
            {results.map(item => (
              <PotteryCard key={item.id} item={item} onOpen={setSelected} onCustomize={customize} onBuy={buy} />
            ))}
          </div>
        )}
      </div>

      {selected && (
        <ProductDetailsModal key={selected.id} item={selected} onClose={() => setSelected(null)} onCustomize={customize} onBuy={buy} />
      )}

      {buying && (
        <BuyModal item={buying} onClose={() => setBuying(null)} onGoToOrders={onGoToOrders} />
      )}
    </div>
  );
}
