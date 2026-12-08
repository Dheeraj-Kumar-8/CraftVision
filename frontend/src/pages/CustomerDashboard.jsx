import { useState, useEffect, useMemo } from 'react';
import api from '../api';
import CustomerNavbar from '../components/CustomerNavbar';
import {
  PlusCircle, Clock, CheckCircle2, Loader2,
  ChevronDown, ChevronUp, ImageIcon, Sparkles, ArrowRight
} from 'lucide-react';

// ── Constants ──────────────────────────────────────────────────────────────
const PRODUCT_TYPES = ['Pot', 'Vase', 'Diya', 'Planter', 'Pitcher', 'Bowl', 'Wall Plate', 'Cup Set'];
const MATERIALS     = ['Clay', 'Terracotta', 'Ceramic', 'Stoneware', 'Black Clay'];
const SIZES         = ['Small', 'Medium', 'Large', 'Extra Large'];
const PATTERNS      = ['Floral', 'Geometric', 'Tribal', 'Mandala', 'Carved', 'Plain'];
const STYLES        = ['Traditional', 'Modern', 'Rustic', 'Minimalist', 'Decorative'];
const FILTER_CHIPS  = ['All Pottery', 'Terracotta', 'Jaipur Blue Pottery', 'Black Clay', 'Stoneware', 'Minimalist'];

const EMPTY_FORM = {
  craft_type: 'Pottery', product_type: '', colour: '', material: '',
  pattern: '', style: '', size: '', budget_inr: '', notes: ''
};

const STATUS_META = {
  Pending:       { color: 'bg-yellow-100 text-yellow-700 border-yellow-200', dot: 'bg-yellow-400' },
  'In Progress': { color: 'bg-blue-100 text-blue-700 border-blue-200',       dot: 'bg-blue-400'   },
  Analysed:      { color: 'bg-green-100 text-green-700 border-green-200',    dot: 'bg-green-500'  },
};

// Curated pottery gallery — static showcase cards
const GALLERY = [
  { id: 1, name: 'Terracotta Planter',    material: 'Terracotta', style: 'Rustic',      pattern: 'Carved',    colour: 'Burnt Orange', size: 'Medium', budget: '800–1500',  tag: 'Terracotta',          img: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=400&q=80' },
  { id: 2, name: 'Jaipur Blue Vase',      material: 'Ceramic',    style: 'Traditional', pattern: 'Floral',    colour: 'Cobalt Blue',  size: 'Large',  budget: '1200–2500', tag: 'Jaipur Blue Pottery', img: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&q=80' },
  { id: 3, name: 'Black Clay Diya Set',   material: 'Black Clay', style: 'Traditional', pattern: 'Tribal',    colour: 'Matte Black',  size: 'Small',  budget: '400–800',   tag: 'Black Clay',          img: 'https://images.unsplash.com/photo-1610701596007-11502861dcfa?w=400&q=80' },
  { id: 4, name: 'Stoneware Bowl',        material: 'Stoneware',  style: 'Minimalist',  pattern: 'Plain',     colour: 'Warm Grey',    size: 'Medium', budget: '600–1200',  tag: 'Stoneware',           img: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=400&q=80' },
  { id: 5, name: 'Mandala Wall Plate',    material: 'Ceramic',    style: 'Decorative',  pattern: 'Mandala',   colour: 'Ivory White',  size: 'Large',  budget: '1500–3000', tag: 'Jaipur Blue Pottery', img: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&q=80' },
  { id: 6, name: 'Geometric Pitcher',     material: 'Terracotta', style: 'Modern',      pattern: 'Geometric', colour: 'Terracotta',   size: 'Medium', budget: '900–1800',  tag: 'Terracotta',          img: 'https://images.unsplash.com/photo-1493106641515-6b5631de4bb9?w=400&q=80' },
  { id: 7, name: 'Rustic Tea Set',        material: 'Stoneware',  style: 'Rustic',      pattern: 'Floral',    colour: 'Earthy Brown', size: 'Small',  budget: '2000–4000', tag: 'Stoneware',           img: 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&q=80' },
  { id: 8, name: 'Minimalist Pot',        material: 'Ceramic',    style: 'Minimalist',  pattern: 'Plain',     colour: 'Off White',    size: 'Small',  budget: '500–1000',  tag: 'Minimalist',          img: 'https://images.unsplash.com/photo-1485955900006-10f4d324d411?w=400&q=80' },
];

// ── Sub-components ─────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const m = STATUS_META[status] || STATUS_META.Pending;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${m.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${m.dot}`} />
      {status}
    </span>
  );
}

function AnalysisCard({ analysis }) {
  const isNormal = analysis.defect_status === 'Normal';
  const defectColor = {
    Normal: 'text-green-600 bg-green-50 border-green-200',
    Crack: 'text-red-600 bg-red-50 border-red-200',
    Scratch: 'text-orange-600 bg-orange-50 border-orange-200',
    'Broken Edge': 'text-red-700 bg-red-50 border-red-200',
    'Glaze Defect': 'text-purple-600 bg-purple-50 border-purple-200',
  }[analysis.defect_status] || 'text-gray-600 bg-gray-50 border-gray-200';

  return (
    <div className="mt-4 pt-4 border-t border-stone-100">
      <p className="text-xs font-bold text-green-700 flex items-center gap-1.5 mb-4">
        <CheckCircle2 size={14} /> AI Pottery Analysis Report
      </p>
      <div className="flex gap-4 flex-wrap items-start">
        {analysis.image_url ? (
          <img src={analysis.image_url} alt="pottery product"
            className="w-32 h-32 object-cover rounded-2xl border border-stone-200 shadow-sm" />
        ) : (
          <div className="w-32 h-32 rounded-2xl border-2 border-dashed border-stone-200 flex flex-col items-center justify-center text-stone-300 gap-1">
            <ImageIcon size={24} />
            <span className="text-xs">No image</span>
          </div>
        )}
        <div className="flex-1 grid grid-cols-2 gap-3 min-w-0">
          <div>
            <p className="text-xs text-gray-400 mb-1">Defect Check</p>
            <span className={`inline-block text-xs font-bold px-2.5 py-1 rounded-lg border ${defectColor}`}>
              {analysis.defect_status}
            </span>
            <p className="text-xs text-gray-400 mt-1">Confidence: {(analysis.defect_confidence * 100).toFixed(0)}%</p>
          </div>
          <div>
            <p className="text-xs text-gray-400 mb-1">Quality Score</p>
            <div className="flex items-end gap-1">
              <span className="text-2xl font-bold text-[#C1622F]">{analysis.quality_score}</span>
              <span className="text-xs text-gray-400 mb-1">/ 10</span>
            </div>
          </div>
          <div className="col-span-2">
            <p className="text-xs text-gray-400 mb-1.5">Requirement Match</p>
            <div className="flex items-center gap-2">
              <div className="flex-1 bg-stone-100 rounded-full h-2.5 overflow-hidden">
                <div className="bg-gradient-to-r from-[#C1622F] to-amber-400 h-2.5 rounded-full transition-all"
                  style={{ width: `${analysis.requirement_match_pct}%` }} />
              </div>
              <span className="text-sm font-bold text-gray-700 shrink-0">{analysis.requirement_match_pct}%</span>
            </div>
          </div>
          {analysis.notes && (
            <div className="col-span-2 bg-amber-50 rounded-xl px-3 py-2 border border-amber-100">
              <p className="text-xs text-gray-500 mb-0.5">Artisan Notes</p>
              <p className="text-xs text-gray-700 italic">"{analysis.notes}"</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const inputCls = "border border-stone-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C1622F]/40 focus:border-[#C1622F] transition-all w-full bg-white";

// ── View 1: Explore Pottery Gallery ───────────────────────────────────────
function ExploreView({ searchQuery, onCustomize }) {
  const [activeChip, setActiveChip] = useState('All Pottery');
  const [liveProducts, setLiveProducts] = useState([]);

  useEffect(() => {
    api.get('/customer/gallery').then(({ data }) => setLiveProducts(data)).catch(() => {});
  }, []);

  // Merge live artisan products with static gallery
  const allItems = useMemo(() => [
    ...GALLERY,
    ...liveProducts.map(p => ({
      id: p._id, name: p.title, material: p.material || '', style: p.style || '',
      pattern: p.pattern || '', colour: p.colour || '', size: p.size || '',
      budget: p.price_inr ? `${Number(p.price_inr).toLocaleString('en-IN')}` : '',
      tag: p.product_type || 'Pottery', img: p.image_url ? `http://localhost:5000${p.image_url}` : null,
      isLive: true
    }))
  ], [liveProducts]);

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return allItems.filter(g => {
      const matchChip = activeChip === 'All Pottery' || g.tag === activeChip;
      const matchSearch = !q || [g.name, g.material, g.colour, g.pattern, g.style, g.tag]
        .some(v => v?.toLowerCase().includes(q));
      return matchChip && matchSearch;
    });
  }, [activeChip, searchQuery, allItems]);

  return (
    <div>
      {/* Hero Banner */}
      <div className="relative rounded-3xl overflow-hidden mb-8 h-52">
        <div className="absolute inset-0 bg-gradient-to-br from-[#8B3A2A] via-[#C1622F] to-[#6B2D1A]" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/40 to-transparent" />
        <div className="relative z-10 h-full flex flex-col justify-center px-8">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles size={14} className="text-amber-300" />
            <span className="text-amber-300 text-xs font-semibold uppercase tracking-widest">Curated Collection</span>
          </div>
          <h2 className="text-white text-3xl font-bold mb-1">Explore Pottery</h2>
          <p className="text-white/70 text-sm max-w-md">Discover handcrafted pottery from master artisans. Customize any piece to your exact specifications.</p>
        </div>
        {/* Decorative rings */}
        <div className="absolute right-12 top-1/2 -translate-y-1/2 w-40 h-40 rounded-full border border-white/10" />
        <div className="absolute right-20 top-1/2 -translate-y-1/2 w-24 h-24 rounded-full border border-white/15" />
      </div>

      {/* Filter Chips */}
      <div className="flex gap-2 flex-wrap mb-6">
        {FILTER_CHIPS.map(chip => (
          <button key={chip} onClick={() => setActiveChip(chip)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-all ${
              activeChip === chip
                ? 'bg-[#C1622F] text-white border-[#C1622F] shadow-sm'
                : 'bg-white text-gray-600 border-stone-200 hover:border-[#C1622F]/40 hover:text-[#C1622F]'
            }`}>
            {chip}
          </button>
        ))}
      </div>

      {/* Gallery Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="font-medium">No pottery found</p>
          <p className="text-sm mt-1">Try a different filter or search term</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map(item => (
            <div key={item.id} className="bg-white rounded-2xl border border-stone-100 shadow-sm overflow-hidden hover:shadow-md hover:-translate-y-0.5 transition-all group">
              <div className="relative h-44 overflow-hidden bg-stone-100">
                {item.img ? (
                  <img src={item.img} alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    onError={e => { e.target.style.display = 'none'; }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <ImageIcon size={32} className="text-stone-300" />
                  </div>
                )}
                <div className="absolute top-2 left-2 flex gap-1">
                  <span className="text-xs font-semibold bg-white/90 backdrop-blur-sm text-[#C1622F] px-2 py-0.5 rounded-full border border-[#C1622F]/20">
                    {item.tag}
                  </span>
                  {item.isLive && (
                    <span className="text-xs font-semibold bg-green-500 text-white px-2 py-0.5 rounded-full">
                      Live
                    </span>
                  )}
                </div>
              </div>
              <div className="p-4">
                <h3 className="font-bold text-gray-900 text-sm mb-1">{item.name}</h3>
                <div className="flex flex-wrap gap-1 mb-2">
                  {[item.material, item.style, item.pattern].map(t => (
                    <span key={t} className="text-xs bg-stone-100 text-gray-500 px-2 py-0.5 rounded-full">{t}</span>
                  ))}
                </div>
                <div className="flex items-center justify-between mt-3">
                  <span className="text-xs text-gray-400">₹{item.budget}</span>
                  <button onClick={() => onCustomize(item)}
                    className="flex items-center gap-1 text-xs font-semibold text-[#C1622F] hover:text-[#A8522A] transition-colors">
                    Customize <ArrowRight size={11} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── View 2: Request Pottery Design Form ───────────────────────────────────
function RequestView({ prefill, onSuccess }) {
  const [form, setForm] = useState({ ...EMPTY_FORM, ...prefill });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (prefill && Object.keys(prefill).length > 0)
      setForm(f => ({ ...f, ...prefill }));
  }, [prefill]);

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { notes, ...rest } = form;
      await api.post('/customer/requirements', {
        ...rest,
        budget_inr: Number(form.budget_inr),
        notes
      });
      setForm(EMPTY_FORM);
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Request Pottery Design</h2>
        <p className="text-sm text-gray-500 mt-1">Describe your custom pottery and our artisans will craft it for you</p>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-6">
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Product Type *</label>
              <select name="product_type" value={form.product_type} onChange={handle} required className={inputCls}>
                <option value="">Select product…</option>
                {PRODUCT_TYPES.map(p => <option key={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Material *</label>
              <select name="material" value={form.material} onChange={handle} required className={inputCls}>
                <option value="">Select material…</option>
                {MATERIALS.map(m => <option key={m}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Colour</label>
              <input name="colour" placeholder="e.g. Cobalt Blue, Terracotta" value={form.colour} onChange={handle} className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Pattern</label>
              <select name="pattern" value={form.pattern} onChange={handle} className={inputCls}>
                <option value="">Select pattern…</option>
                {PATTERNS.map(p => <option key={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Style</label>
              <select name="style" value={form.style} onChange={handle} className={inputCls}>
                <option value="">Select style…</option>
                {STYLES.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Size</label>
              <select name="size" value={form.size} onChange={handle} className={inputCls}>
                <option value="">Select size…</option>
                {SIZES.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Budget (₹) *</label>
              <input name="budget_inr" type="number" placeholder="e.g. 1500" value={form.budget_inr} onChange={handle} required className={inputCls} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Custom Design Notes</label>
            <textarea name="notes" value={form.notes} onChange={handle}
              placeholder="Describe any specific design details, dimensions, occasion, or special requirements…"
              className={`${inputCls} resize-none`} rows={3} />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 text-xs px-3 py-2.5 rounded-xl">{error}</div>
          )}

          <div className="flex gap-3 pt-1">
            <button type="submit" disabled={loading}
              className="flex items-center gap-2 bg-[#C1622F] text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-[#A8522A] disabled:opacity-50 transition-colors shadow-sm">
              {loading
                ? <><Loader2 size={14} className="animate-spin" /> Submitting…</>
                : <><PlusCircle size={14} /> Submit Request</>}
            </button>
            <button type="button" onClick={() => setForm(EMPTY_FORM)}
              className="border border-stone-200 px-6 py-2.5 rounded-xl text-sm text-gray-600 hover:bg-stone-50 transition-colors">
              Clear
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── View 3: My Requests & Analysis Feed ───────────────────────────────────
function RequestsView({ searchQuery }) {
  const [requirements, setRequirements] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [expanded, setExpanded] = useState({});

  const fetchRequirements = async () => {
    try {
      const { data } = await api.get('/customer/requirements');
      setRequirements(data);
    } catch {} finally { setFetching(false); }
  };

  useEffect(() => { fetchRequirements(); }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase();
    if (!q) return requirements;
    return requirements.filter(r =>
      [r.craft_type, r.product_type, r.material, r.colour, r.pattern, r.style]
        .some(v => v?.toLowerCase().includes(q))
    );
  }, [requirements, searchQuery]);

  const toggleExpand = id => setExpanded(e => ({ ...e, [id]: !e[id] }));

  if (fetching) return (
    <div className="flex justify-center py-20"><Loader2 size={28} className="animate-spin text-stone-300" /></div>
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">My Requests & Analysis</h2>
          <p className="text-sm text-gray-500 mt-0.5">{requirements.length} request{requirements.length !== 1 ? 's' : ''} submitted</p>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <Clock size={44} className="mx-auto mb-3 opacity-20" />
          <p className="font-medium">{requirements.length === 0 ? 'No requests yet' : 'No matching requests'}</p>
          <p className="text-sm mt-1">{requirements.length === 0 ? 'Submit your first pottery request to get started' : 'Try a different search term'}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(r => (
            <div key={r._id} className="bg-white rounded-2xl border border-stone-100 shadow-sm overflow-hidden">
              <div className="p-5">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-gray-900">{r.product_type || r.craft_type}</span>
                      {r.material && <span className="text-xs bg-stone-100 text-gray-500 px-2 py-0.5 rounded-full">{r.material}</span>}
                    </div>
                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>

                <div className="flex flex-wrap gap-x-5 gap-y-1">
                  {[['Colour', r.colour], ['Pattern', r.pattern], ['Style', r.style],
                    ['Size', r.size], ['Budget', r.budget_inr ? `₹${Number(r.budget_inr).toLocaleString('en-IN')}` : null]]
                    .filter(([, v]) => v)
                    .map(([k, v]) => (
                      <span key={k} className="text-xs text-gray-500">
                        <span className="text-gray-400">{k}:</span> <span className="font-medium text-gray-700">{v}</span>
                      </span>
                    ))}
                </div>

                {r.analysis && (
                  <>
                    <button onClick={() => toggleExpand(r._id)}
                      className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-[#C1622F] hover:text-[#A8522A] transition-colors">
                      {expanded[r._id]
                        ? <><ChevronUp size={13} /> Hide Analysis</>
                        : <><ChevronDown size={13} /> View AI Analysis Report</>}
                    </button>
                    {expanded[r._id] && <AnalysisCard analysis={r.analysis} />}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Main CustomerDashboard ─────────────────────────────────────────────────
export default function CustomerDashboard() {
  const [view, setView] = useState('explore');
  const [searchQuery, setSearchQuery] = useState('');
  const [prefillForm, setPrefillForm] = useState({});
  const [notifications, setNotifications] = useState([]);

  // Poll for status changes to drive notifications
  useEffect(() => {
    const poll = async () => {
      try {
        const { data } = await api.get('/customer/requirements');
        const newNotifs = [];
        data.forEach(r => {
          if (r.status === 'In Progress')
            newNotifs.push({ message: `Your ${r.product_type || r.craft_type} request is In Progress`, time: 'Just now', read: false });
          if (r.status === 'Analysed')
            newNotifs.push({ message: `Analysis ready for your ${r.product_type || r.craft_type}`, time: 'Just now', read: false });
        });
        setNotifications(newNotifs.slice(0, 5));
      } catch {}
    };
    poll();
    const id = setInterval(poll, 30000);
    return () => clearInterval(id);
  }, []);

  const handleCustomize = (item) => {
    setPrefillForm({
      craft_type: 'Pottery',
      product_type: item.name.split(' ').pop(),
      material: item.material,
      colour: item.colour,
      pattern: item.pattern,
      style: item.style,
      size: item.size,
    });
    setView('request');
  };

  const handleRequestSuccess = () => {
    setView('requests');
  };

  return (
    <div className="min-h-screen bg-stone-50">
      <CustomerNavbar
        activeView={view}
        onViewChange={v => { setView(v); setSearchQuery(''); }}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        notifications={notifications}
      />
      <main className="max-w-7xl mx-auto px-4 py-8">
        {view === 'explore'   && <ExploreView  searchQuery={searchQuery} onCustomize={handleCustomize} />}
        {view === 'request'   && <RequestView  prefill={prefillForm} onSuccess={handleRequestSuccess} />}
        {view === 'requests'  && <RequestsView searchQuery={searchQuery} />}
      </main>
    </div>
  );
}
