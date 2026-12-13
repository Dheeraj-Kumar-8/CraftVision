// Centralised Explore Pottery catalogue.
//
// Verified from the supplied dataset: id, name, material/category (taken from the folder name)
// and the five photographs per model. Descriptions, tags, patterns and colours are INFERRED from
// those photographs (`inferred: true`). No pricing has been supplied, so priceMin / priceMax are
// null and the UI shows "Request Quote".
//
// To add a product: drop 5 images in public/images/pottery/<id>/view-01..05.webp and add one
// `make(...)` entry below. Everything else (filters, counts, search, gallery) is derived.

const IMAGE_DIR = '/images/pottery';
const VIEW_COUNT = 5;

const imagesFor = (id) =>
  Array.from({ length: VIEW_COUNT }, (_, i) => `${IMAGE_DIR}/${id}/view-${String(i + 1).padStart(2, '0')}.webp`);

// Values accepted by the existing "Request Pottery Design" form selects.
const FORM_PATTERNS = ['Floral', 'Geometric', 'Tribal', 'Mandala', 'Carved', 'Plain'];
const FORM_TYPE = {
  Vases: 'Vase', Planters: 'Planter', Bowls: 'Bowl', Plates: 'Wall Plate', Diyas: 'Diya',
  Jars: 'Pot', 'Cups & Tea Sets': 'Cup Set', Lanterns: 'Pot', 'Traditional Pots': 'Pot', Pitchers: 'Pitcher',
};
const FORM_MATERIAL = { 'Jaipur Blue Pottery': 'Ceramic' };

const make = (id, name, category, material, productType, rest) => {
  const images = imagesFor(id);
  return {
    id, name, category, material, productType,
    priceMin: null, priceMax: null,
    primaryImage: images[0], images,
    source: 'catalogue', inferred: true,
    ...rest,
  };
};

export const CATALOGUE = [
  make('black-clay-vase-jute-neck', 'Black Clay Vase with Jute Neck', 'Black Clay', 'Black Clay', 'Vases', {
    style: 'Rustic', colour: 'Matte Black', patterns: ['Plain', 'Ribbed'],
    tags: ['Jute', 'Rope Wrap', 'Matte', 'Handcrafted'],
    description: 'Matte black clay vase with a natural jute rope wrapped around the neck. The photos show round, gourd, bottle and hourglass body shapes with knot and tassel accents.',
  }),
  make('ceramic-lidded-jar', 'Ceramic Lidded Jar', 'Ceramic', 'Ceramic', 'Jars', {
    style: 'Traditional', colour: 'Glazed', patterns: ['Plain', 'Ribbed'],
    tags: ['Lidded', 'Glazed', 'Kitchen', 'Storage'],
    description: 'Glazed ceramic storage jar with a fitted lid. The photos show honey-brown, teal, green drip-glaze, amber ribbed and speckled white finishes.',
  }),
  make('black-clay-handi', 'Black Clay Handi', 'Black Clay', 'Black Clay', 'Traditional Pots', {
    style: 'Traditional', colour: 'Matte Black', patterns: ['Geometric', 'Carved', 'Ribbed'],
    tags: ['Handi', 'Lidded', 'Cookware', 'Traditional'],
    description: 'Round lidded handi in black clay. The photos show plain, zigzag-carved, ribbed and rope-banded surfaces.',
  }),
  make('black-clay-tea-set', 'Black Clay Tea Set', 'Black Clay', 'Black Clay', 'Cups & Tea Sets', {
    style: 'Traditional', colour: 'Matte Black', patterns: ['Ribbed', 'Geometric'],
    tags: ['Teapot', 'Cup', 'Tea', 'Handcrafted'],
    description: 'Black clay teapot with a matching cup. The photos show fluted, twisted-handle, bamboo-handle and side-handle designs.',
  }),
  make('carved-ceramic-pitcher', 'Carved Ceramic Pitcher', 'Ceramic', 'Ceramic', 'Pitchers', {
    style: 'Traditional', colour: 'Cream & Brown', patterns: ['Geometric', 'Carved'],
    tags: ['Jug', 'Two-tone', 'Carved Band', 'Serveware'],
    description: 'Ceramic pitcher with a carved geometric band around the body. The photos show cream, two-tone and brown versions.',
  }),
  make('carved-terracotta-diya', 'Carved Terracotta Diya', 'Terracotta', 'Terracotta', 'Diyas', {
    style: 'Decorative', colour: 'Terracotta', patterns: ['Floral', 'Mandala', 'Carved'],
    tags: ['Diya', 'Oil Lamp', 'Festive', 'Handcrafted'],
    description: 'Terracotta oil lamp with hand-carved floral and mandala work. The photos show round, leaf-shaped, star, stacked and octagonal designs.',
  }),
  make('carved-terracotta-plate', 'Carved Terracotta Plate', 'Terracotta', 'Terracotta', 'Plates', {
    style: 'Decorative', colour: 'Terracotta', patterns: ['Mandala', 'Geometric', 'Carved'],
    tags: ['Wall Plate', 'Decor', 'Stand', 'Handcrafted'],
    description: 'Decorative terracotta plate with concentric carved mandala and geometric borders, shown on a small stand.',
  }),
  make('ceramic-canister-set', 'Ceramic Canister Set', 'Ceramic', 'Ceramic', 'Jars', {
    style: 'Modern', colour: 'Glazed', patterns: ['Plain', 'Ribbed'],
    tags: ['Canister', 'Wooden Lid', 'Set', 'Kitchen'],
    description: 'Set of three glazed ceramic canisters with wooden lids. The photos show speckled, charcoal, teal, drip-glaze and two-tone finishes.',
  }),
  make('ceramic-pickle-jar', 'Ceramic Pickle Jar', 'Ceramic', 'Ceramic', 'Jars', {
    style: 'Traditional', colour: 'Cream & Glazed', patterns: ['Plain'],
    tags: ['Pickle', 'Achar', 'Lidded', 'Kitchen'],
    description: 'Cream ceramic jar with a glazed shoulder and lid, in the style of a traditional pickle jar. The photos show amber, blue, green, rust and teal glazes.',
  }),
  make('ceramic-ramen-bowl', 'Ceramic Ramen Bowl', 'Ceramic', 'Ceramic', 'Bowls', {
    style: 'Modern', colour: 'Blue & Cream', patterns: ['Plain', 'Ribbed'],
    tags: ['Ramen', 'Noodle', 'Tableware', 'Glazed'],
    description: 'Deep ceramic bowl with a speckled cream exterior and a cobalt-blue glazed interior. The photos show ribbed, faceted and plain forms.',
  }),
  make('chipped-terracotta-vase', 'Chipped Terracotta Vase', 'Terracotta', 'Terracotta', 'Vases', {
    style: 'Rustic', colour: 'Terracotta', patterns: ['Plain'],
    tags: ['Chipped', 'Distressed', 'Weathered', 'Rustic'],
    description: 'Rustic terracotta vase with chipped rim and body damage, shown as a distressed decor piece. Photos include one- and two-handled versions.',
  }),
  make('cracked-terracotta-vase', 'Cracked Terracotta Vase', 'Terracotta', 'Terracotta', 'Vases', {
    style: 'Rustic', colour: 'Terracotta', patterns: ['Plain'],
    tags: ['Cracked', 'Crackle', 'Distressed', 'Rustic'],
    description: 'Terracotta vase with a crackled, weathered surface. The photos show single fractures, a web of fine cracks and a two-handled version.',
  }),
  make('floral-ceramic-plate', 'Floral Ceramic Plate', 'Ceramic', 'Ceramic', 'Plates', {
    style: 'Traditional', colour: 'Blue & White', patterns: ['Floral', 'Mandala'],
    tags: ['Blue and White', 'Floral', 'Wall Plate', 'Tableware'],
    description: 'Blue-and-white ceramic plate with dense floral motifs. The photos show different floral layouts and rim borders.',
  }),
  make('pierced-terracotta-lantern', 'Pierced Terracotta Lantern', 'Terracotta', 'Terracotta', 'Lanterns', {
    style: 'Decorative', colour: 'Terracotta', patterns: ['Floral', 'Geometric'],
    tags: ['Lantern', 'Tealight', 'Cut-work', 'Decor'],
    description: 'Terracotta lantern with pierced cut-out patterns that let candlelight through. The photos show star, floral, lattice and bell forms.',
  }),
  make('terracotta-vase-holes', 'Terracotta Vase with Holes', 'Terracotta', 'Terracotta', 'Vases', {
    style: 'Rustic', colour: 'Terracotta', patterns: ['Plain'],
    tags: ['Perforated', 'Holes', 'Distressed', 'Rustic'],
    description: 'Terracotta vase with holes and perforations of varying sizes, shown as a distressed decor piece.',
  }),
  make('fluted-terracotta-planter', 'Fluted Terracotta Planter', 'Terracotta', 'Terracotta', 'Planters', {
    style: 'Traditional', colour: 'Terracotta', patterns: ['Fluted', 'Plain'],
    tags: ['Fluted', 'Plant Pot', 'Garden', 'Indoor'],
    description: 'Terracotta planter with vertical fluting and a rolled rim. The photos show tapered, rounded and straight-sided shapes.',
  }),
  make('jaipur-blue-pottery-vase', 'Jaipur Blue Pottery Vase', 'Jaipur Blue Pottery', 'Ceramic', 'Vases', {
    style: 'Traditional', colour: 'Cobalt Blue', patterns: ['Floral'],
    tags: ['Jaipur', 'Blue Pottery', 'Cobalt', 'Turquoise'],
    description: 'Vase in the Jaipur blue pottery style, with cobalt and turquoise floral work on a white ground. The photos include a neck close-up and a view of the base.',
  }),
  make('macrame-hanging-planter', 'Macrame Hanging Planter', 'Terracotta', 'Terracotta', 'Planters', {
    style: 'Rustic', colour: 'Terracotta & Natural', patterns: ['Plain'],
    tags: ['Macrame', 'Hanging', 'Knotwork', 'Boho'],
    description: 'Terracotta pot held in a knotted macrame cord hanger with a tassel. The photos show round, fluted and tapered pots.',
  }),
  make('painted-ceramic-amphora-vase', 'Painted Ceramic Amphora Vase', 'Ceramic', 'Ceramic', 'Vases', {
    style: 'Traditional', colour: 'Cream with Red & Green', patterns: ['Floral', 'Geometric'],
    tags: ['Amphora', 'Two-handled', 'Painted', 'Decor'],
    description: 'Two-handled amphora vase with painted floral and geometric bands in rust, green and blue on a cream ground.',
  }),
  make('painted-terracotta-bowl', 'Painted Terracotta Bowl', 'Terracotta', 'Terracotta', 'Bowls', {
    style: 'Traditional', colour: 'Terracotta', patterns: ['Geometric', 'Tribal'],
    tags: ['Painted', 'Zigzag Band', 'Serving', 'Handcrafted'],
    description: 'Terracotta bowl with a painted geometric band around the outside. The photos show zigzag, lattice and dotted borders.',
  }),
  make('terracotta-kulhad-cups', 'Terracotta Kulhad Cups', 'Terracotta', 'Terracotta', 'Cups & Tea Sets', {
    style: 'Traditional', colour: 'Terracotta', patterns: ['Plain', 'Carved'],
    tags: ['Kulhad', 'Chai', 'Cups', 'Unglazed'],
    description: 'Set of unglazed terracotta kulhad cups for chai, shown with plain, ribbed and lightly incised surfaces.',
  }),
  make('terracotta-matka-pot', 'Terracotta Matka Pot', 'Terracotta', 'Terracotta', 'Traditional Pots', {
    style: 'Traditional', colour: 'Terracotta', patterns: ['Geometric', 'Carved'],
    tags: ['Matka', 'Water Pot', 'Earthen', 'Unglazed'],
    description: 'Round earthen matka pot with an incised band at the shoulder. The photos show zigzag, scallop and lattice patterns.',
  }),
  make('terracotta-peacock-diya', 'Terracotta Peacock Diya', 'Terracotta', 'Terracotta', 'Diyas', {
    style: 'Decorative', colour: 'Terracotta', patterns: ['Carved'],
    tags: ['Peacock', 'Diya', 'Oil Lamp', 'Festive'],
    description: 'Terracotta oil lamp with a sculpted peacock and fanned tail. The photos show round, star, scalloped, handled and pedestal bases.',
  }),
  make('terracotta-surahi-vase', 'Terracotta Surahi Vase', 'Terracotta', 'Terracotta', 'Vases', {
    style: 'Traditional', colour: 'Terracotta', patterns: ['Plain', 'Ribbed'],
    tags: ['Surahi', 'Long Neck', 'Brass Neck', 'Water Vessel'],
    description: 'Long-necked surahi-style vase. The photos show plain, ringed and fluted bodies, some with a brass-coloured neck band.',
  }),
  make('terracotta-vase-marks', 'Terracotta Vase with Marks', 'Terracotta', 'Terracotta', 'Vases', {
    style: 'Rustic', colour: 'Terracotta', patterns: ['Plain'],
    tags: ['Smoke Marks', 'White Marks', 'Weathered', 'Rustic'],
    description: 'Terracotta vase with natural-looking surface marks: dark smoke patches, white deposits, drips and handprints.',
  }),
  make('terracotta-amphora', 'Terracotta Amphora', 'Terracotta', 'Terracotta', 'Vases', {
    style: 'Traditional', colour: 'Terracotta', patterns: ['Geometric', 'Carved'],
    tags: ['Amphora', 'Two-handled', 'Incised Band', 'Handcrafted'],
    description: 'Unglazed terracotta amphora with incised geometric bands. The photos show handled and handle-less shapes, ribbed and twisted-handle versions.',
  }),
  make('tree-of-life-plate', 'Tree of Life Plate', 'Ceramic', 'Ceramic', 'Plates', {
    style: 'Traditional', colour: 'Speckled Cream', patterns: ['Tree of Life'],
    tags: ['Tree of Life', 'Birds', 'Wall Plate', 'Speckled'],
    description: 'Speckled cream ceramic plate with a tree-of-life motif, shown on a stand. The photos show variations with birds, peacocks, swirls and borders.',
  }),
  make('warli-painted-planter', 'Warli Painted Planter', 'Terracotta', 'Terracotta', 'Planters', {
    style: 'Traditional', colour: 'Terracotta & White', patterns: ['Tribal', 'Geometric'],
    tags: ['Warli', 'Tribal Art', 'Painted', 'Folk Art'],
    description: 'Terracotta planter with white Warli-style folk motifs of dancers, trees, huts and animals between geometric borders.',
  }),
];

export const ALL_CATEGORY = 'All Pottery';
export const ALL_TYPES = 'All Types';

// ── Facets derived from the data (so no empty / irrelevant filters) ───────────
const orderedUnique = (items, key, preferred = []) => {
  const found = [...new Set(items.map(i => i[key]).filter(Boolean))];
  return [...preferred.filter(p => found.includes(p)), ...found.filter(f => !preferred.includes(f))];
};

export const buildFacets = (items) => {
  const count = (key, v) => items.filter(i => i[key] === v).length;
  const mk = (key, all, preferred) => [
    { value: all, count: items.length },
    ...orderedUnique(items, key, preferred).map(v => ({ value: v, count: count(key, v) })),
  ];
  return {
    categories: mk('category', ALL_CATEGORY, ['Terracotta', 'Black Clay', 'Ceramic', 'Jaipur Blue Pottery']),
    types: mk('productType', ALL_TYPES),
  };
};

// ── Search ────────────────────────────────────────────────────────────────────
export const normalise = (s = '') =>
  String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s]+/g, ' ').replace(/\s+/g, ' ').trim();

// Descriptions are deliberately left out of the index: free text creates false positives.
const haystack = (p) => {
  const name = normalise(p.name);
  const rest = normalise([p.category, p.material, p.productType, p.style, p.colour, ...(p.patterns || []), ...(p.tags || [])].join(' '));
  return { name, rest };
};

const indexCache = new WeakMap();
const indexOf = (p) => {
  if (!indexCache.has(p)) indexCache.set(p, haystack(p));
  return indexCache.get(p);
};

// Every query word must match the start of a word in the product's searchable text.
// Name matches rank first; otherwise catalogue order is kept.
export const matchesQuery = (p, query) => {
  const tokens = normalise(query).split(' ').filter(Boolean);
  if (!tokens.length) return 0;
  const { name, rest } = indexOf(p);
  // A query word matches when it is the start of any word ("vas" -> "vases", "tea" -> "teapot").
  const hit = (text, t) => (' ' + text).includes(' ' + t);
  let score = 1;
  for (const t of tokens) {
    if (hit(name, t)) score += 3;
    else if (hit(rest, t)) score += 1;
    else return -1;
  }
  return score;
};

export const filterProducts = (items, { query = '', category = ALL_CATEGORY, type = ALL_TYPES }) => {
  const q = normalise(query);
  const base = items.filter(p =>
    (category === ALL_CATEGORY || p.category === category) &&
    (type === ALL_TYPES || p.productType === type));
  if (!q) return base;
  return base
    .map((p, i) => ({ p, i, s: matchesQuery(p, q) }))
    .filter(x => x.s > 0)
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map(x => x.p);
};

// Suggestions come from the vocabulary of the whole collection (names, categories, types, tags).
export const buildVocabulary = (items) => {
  const set = new Map();
  const add = (label, kind) => { const k = normalise(label); if (k && !set.has(k)) set.set(k, { label, kind }); };
  items.forEach(p => { add(p.name, 'Model'); add(p.category, 'Category'); add(p.productType, 'Type'); (p.tags || []).forEach(t => add(t, 'Tag')); (p.patterns || []).forEach(t => add(t, 'Pattern')); });
  return [...set.entries()].map(([key, v]) => ({ key, ...v }));
};

export const getSuggestions = (vocab, query, limit = 6) => {
  const q = normalise(query);
  if (!q) return [];
  const rank = (v) => (v.key.startsWith(q) ? 0 : v.key.split(' ').some(w => w.startsWith(q)) ? 1 : 2);
  return vocab
    .filter(v => v.key.includes(q) && v.key !== q)
    .sort((a, b) => rank(a) - rank(b) || (a.kind === 'Model') - (b.kind === 'Model'))
    .slice(0, limit);
};

export const POPULAR_SEARCHES = ['Terracotta vase', 'Black clay', 'Diya', 'Jaipur blue pottery', 'Planter', 'Tea set', 'Warli', 'Lantern'];

// ── Customize hand-off (shape consumed by the existing handleCustomize) ───────
export const toCustomizeItem = (p) => ({
  id: p.id,
  name: p.name,
  material: FORM_MATERIAL[p.category] || p.material,
  style: p.style || '',
  pattern: (p.patterns || []).find(x => FORM_PATTERNS.includes(x)) || '',
  size: '',
  colour: p.colour || '',
  product_type: FORM_TYPE[p.productType] || '',
  notes: `Based on CraftVision catalogue model: ${p.name} (ref: ${p.id}).`,
});

export const formatPrice = (p) => {
  const fmt = (n) => `₹${Number(n).toLocaleString('en-IN')}`;
  if (p.priceMin != null && p.priceMax != null && p.priceMin !== p.priceMax) return `${fmt(p.priceMin)} – ${fmt(p.priceMax)}`;
  if (p.priceMin != null) return fmt(p.priceMin);
  return null; // caller shows "Request Quote"
};
