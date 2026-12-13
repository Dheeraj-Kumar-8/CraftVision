import { useEffect, useMemo, useState } from 'react';
import api from '../../api';
import { TranslatedText, useT } from '../../LanguageContext';
import {
  ALL_CATEGORY, ALL_TYPES, CATALOGUE, buildFacets, buildVocabulary, filterProducts, toCustomizeItem,
} from '../../data/potteryCatalogue';
import PotteryCard from './PotteryCard';
import ProductDetailsModal from './ProductDetailsModal';
import SearchBar from './SearchBar';
import CategoryFilter from './CategoryFilter';
import EmptyState from './EmptyState';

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
    primaryImage: img, images: img ? [img] : [],
  };
};

export default function ExploreView({ searchQuery, onSearchChange, onCustomize }) {
  const [category, setCategory] = useState(ALL_CATEGORY);
  const [type, setType] = useState(ALL_TYPES);
  const [live, setLive] = useState([]);
  const [selected, setSelected] = useState(null);

  const tCollection = useT('Tradition Meets Intelligence');
  const tFilterCat = useT('Filter by category');
  const tFilterType = useT('Filter by product type');

  useEffect(() => {
    let cancelled = false;
    api.get('/customer/gallery').then(({ data }) => { if (!cancelled) setLive(data.map(fromLive)); }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const items = useMemo(() => [...CATALOGUE, ...live], [live]);
  const facets = useMemo(() => buildFacets(items), [items]);
  const vocabulary = useMemo(() => buildVocabulary(items), [items]);
  const results = useMemo(
    () => filterProducts(items, { query: searchQuery, category, type }),
    [items, searchQuery, category, type],
  );

  const filtersActive = category !== ALL_CATEGORY || type !== ALL_TYPES || searchQuery.trim() !== '';
  const reset = () => { setCategory(ALL_CATEGORY); setType(ALL_TYPES); onSearchChange(''); };
  const customize = (item) => { setSelected(null); onCustomize(item.isLive ? item : toCustomizeItem(item)); };

  return (
    <div className="cv-enter">
      <section className="mb-4 rounded-3xl bg-gradient-to-r from-[#1c100a]/85 via-[#1c100a]/55 to-[#1c100a]/10 px-5 py-6 sm:px-8 sm:py-7">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E5BC66]">{tCollection}</p>
        <h2 className="mt-2 max-w-2xl text-2xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
          <TranslatedText text="Discover the Art of Handcrafted Pottery" />
        </h2>
        <p className="mt-2 max-w-xl text-sm text-[#F3EBDF]">
          <TranslatedText text="Explore timeless craftsmanship, discover unique pottery designs, and personalize every creation to your vision." />
        </p>
      </section>

      <div className="cv-surface">
      <div className="space-y-4">
        <SearchBar value={searchQuery} onChange={onSearchChange} vocabulary={vocabulary} />
        <CategoryFilter label={tFilterCat} facets={facets.categories} value={category} onChange={setCategory} />
        <CategoryFilter label={tFilterType} facets={facets.types} value={type} onChange={setType} scrollOnMobile />
      </div>

      <div className="mb-4 mt-5 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-[#78716C]" role="status" aria-live="polite">
          <span className="font-semibold text-[#292524]">{results.length}</span>{' '}
          <TranslatedText text={results.length === 1 ? 'model shown' : 'models shown'} /> · {items.length}{' '}
          <TranslatedText text="in the collection" />
        </p>
        {filtersActive && (
          <button type="button" onClick={reset}
            className="min-h-9 rounded-lg px-3 text-sm font-semibold text-[#7C3F25] underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-[#7C3F25]">
            <TranslatedText text="Reset filters" />
          </button>
        )}
      </div>

      {results.length === 0 ? (
        <EmptyState query={searchQuery.trim()} onReset={reset} />
      ) : (
        <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {results.map(item => (
            <PotteryCard key={item.id} item={item} onOpen={setSelected} onCustomize={customize} />
          ))}
        </div>
      )}

      </div>

      {selected && (
        <ProductDetailsModal key={selected.id} item={selected} onClose={() => setSelected(null)} onCustomize={customize} />
      )}
    </div>
  );
}
