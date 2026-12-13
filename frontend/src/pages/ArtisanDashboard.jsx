import { useState, useEffect, useRef } from 'react';
import api from '../api';
import ArtisanNavbar from '../components/ArtisanNavbar';
import CraftAIPanel from '../components/CraftAIPanel';
import BackgroundVideo from '../components/BackgroundVideo';
import { ReferenceImages, DesignNotes, ContactDetails } from '../components/request/RequestExtras';
import { LanguageProvider, useLanguage, TranslatedText, useT, useTOptions } from '../LanguageContext';
import {
  ScanLine, TrendingUp, Upload, Loader2, CheckCircle2,
  ImageIcon, RotateCcw, IndianRupee, Bot, Wrench, Volume2,
  PlusCircle, Package, Inbox
} from 'lucide-react';

// ── Static option lists (English values — sent to backend unchanged) ──────────
const CRAFT_TYPES   = ['Pottery','Basket','Weaving','Painting','Wood Craft','Jewellery','Sculpture'];
const PRODUCT_TYPES = ['Pot','Vase','Diya','Planter','Pitcher','Bowl','Wall Plate','Cup Set'];
const SIZES         = ['Small','Medium','Large','Extra Large'];
const COMPLEXITIES  = ['Low','Medium','High','Intricate'];
const MATERIALS     = ['Clay','Terracotta','Ceramic','Stoneware','Black Clay'];
const PATTERNS      = ['Floral','Geometric','Tribal','Mandala','Carved','Plain'];
const STYLES        = ['Traditional','Modern','Rustic','Minimalist','Decorative'];

const STATUS_META = {
  Pending:       { color: 'bg-yellow-100 text-yellow-700 border-yellow-200', dot: 'bg-yellow-400' },
  'In Progress': { color: 'bg-blue-100 text-blue-700 border-blue-200',       dot: 'bg-blue-400'   },
  Analysed:      { color: 'bg-green-100 text-green-700 border-green-200',    dot: 'bg-green-500'  },
};

const DEFECT_META = {
  Normal:         { color: 'bg-green-100 text-green-700 border-green-200'   },
  Crack:          { color: 'bg-red-100 text-red-700 border-red-200'         },
  Scratch:        { color: 'bg-amber-100 text-amber-700 border-amber-200'   },
  'Broken Edge':  { color: 'bg-red-100 text-red-800 border-red-300'         },
  'Glaze Defect': { color: 'bg-purple-100 text-purple-700 border-purple-200'},
};

const EMPTY_PRICE = {
  craft_type: '', product_type: '', material: '', size: '',
  design_complexity: 'Medium', labour_cost_inr: '', production_cost_inr: '', quality_score: ''
};

const EMPTY_PRODUCT = {
  title: '', product_type: '', material: '', colour: '',
  pattern: '', style: '', size: '', price_inr: '', description: ''
};

const inputCls = 'border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent w-full';

// ── Shared small components ───────────────────────────────────────────────────

function StatusBadge({ status }) {
  const m = STATUS_META[status] || STATUS_META.Pending;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${m.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${m.dot}`} />
      <TranslatedText text={status} />
    </span>
  );
}

function DefectBadge({ status }) {
  const m = DEFECT_META[status] || DEFECT_META.Normal;
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-bold px-3 py-1.5 rounded-xl border ${m.color}`}>
      <TranslatedText text={status} />
    </span>
  );
}

function RepairCard({ suggestions, defectStatus }) {
  const { lang } = useLanguage();
  const [speaking, setSpeaking] = useState(false);
  const isNormal = defectStatus === 'Normal';

  const speak = () => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.cancel();
    const utter = new SpeechSynthesisUtterance(suggestions.join('. '));
    utter.lang = lang === 'en' ? 'en-IN' : `${lang}-IN`;
    utter.rate = 0.9;
    utter.onstart = () => setSpeaking(true);
    utter.onend   = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    synth.speak(utter);
  };

  const stop = () => { window.speechSynthesis?.cancel(); setSpeaking(false); };

  if (!suggestions || suggestions.length === 0) return null;

  return (
    <div className={`rounded-xl p-4 border mt-4 ${isNormal ? 'bg-green-50 border-green-200' : 'bg-amber-50 border-amber-200'}`}>
      <div className="flex items-center justify-between mb-3">
        <p className={`text-xs font-bold uppercase tracking-wide flex items-center gap-1.5 ${isNormal ? 'text-green-700' : 'text-amber-700'}`}>
          <Wrench size={13} />
          <TranslatedText text={isNormal ? 'Quality Checklist' : 'AI Repair & Kiln Suggestions'} />
        </p>
        <button
          onClick={speaking ? stop : speak}
          className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-lg transition-colors ${
            speaking ? 'bg-gray-700 text-white' : 'bg-white border border-stone-200 text-gray-600 hover:border-amber-400'
          }`}>
          <Volume2 size={12} />
          <TranslatedText text={speaking ? 'Stop' : 'Listen'} />
        </button>
      </div>
      <ul className="space-y-1.5">
        {suggestions.map((s, i) => (
          <li key={i} className="flex gap-2 text-xs text-gray-700 leading-relaxed">
            <span className={`shrink-0 w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center mt-0.5 ${isNormal ? 'bg-green-200 text-green-800' : 'bg-amber-200 text-amber-800'}`}>{i + 1}</span>
            {s}
          </li>
        ))}
      </ul>
    </div>
  );
}

// ── Tab 1: Customer Requests ──────────────────────────────────────────────────
function RequestsTab({ requirements, fetching, statusError, onStatusChange, onOpenCraftAI, onGoAnalysis }) {
  const fieldLabels = ['Colour', 'Material', 'Size', 'Pattern', 'Style', 'Budget'];
  const tLabels = useTOptions(fieldLabels);
  const labelMap = Object.fromEntries(fieldLabels.map((k, i) => [k, tLabels[i]]));

  return (
    <div>
      <h2 className="text-lg font-bold text-gray-900 mb-4">
        <TranslatedText text="Customer Requests" />
      </h2>
      {statusError && <p role="alert" className="cv-error mb-3 rounded-xl bg-red-50 px-3 py-2">{statusError}</p>}
      {fetching ? (
        <div className="flex justify-center py-20"><Loader2 size={24} className="animate-spin text-gray-300" /></div>
      ) : requirements.length === 0 ? (
        <div className="mx-auto my-8 max-w-md rounded-2xl border border-dashed border-[#D9C3AC] bg-white px-6 py-10 text-center">
          <Inbox size={34} className="mx-auto text-[#B85C38]" aria-hidden="true" />
          <h3 className="mt-3 text-base font-bold text-[#292524]"><TranslatedText text="No customer requests yet" /></h3>
          <p className="mt-1 text-sm text-[#78716C]"><TranslatedText text="New custom pottery requests from customers will appear here." /></p>
        </div>
      ) : (
        <div className="space-y-3">
          {requirements.map(r => (
            <div key={r._id} className="bg-white rounded-2xl border border-stone-100 shadow-sm p-5">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                  <p className="font-bold text-gray-900">{r.craft_type} — {r.product_type}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {r.customerName} · {new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  </p>
                </div>
                <StatusBadge status={r.status} />
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 mb-4">
                {[['Colour', r.colour], ['Material', r.material], ['Size', r.size],
                  ['Pattern', r.pattern], ['Style', r.style],
                  ['Budget', r.budget_inr ? `₹${Number(r.budget_inr).toLocaleString('en-IN')}` : null]]
                  .filter(([, v]) => v)
                  .map(([k, v]) => (
                    <span key={k} className="text-xs text-gray-500">
                      <span className="text-gray-400">{labelMap[k] ?? k}:</span>{' '}
                      <span className="font-medium text-gray-700">{v}</span>
                    </span>
                  ))}
              </div>
              <div className="mb-4 [&>*:first-child]:mt-0">
                <DesignNotes notes={r.notes} />
                <ReferenceImages requestId={r._id} images={r.referenceImages} />
                <ContactDetails contact={r.contact} locked={r.contactLocked} />
                {r.restricted === 'demo' && <p className="mt-3 text-xs text-[#78716C]"><TranslatedText text="Private details are hidden from the demo account." /></p>}
                {r.restricted === 'assigned' && <p className="mt-3 text-xs text-[#78716C]"><TranslatedText text="Accepted by another artisan." /></p>}
              </div>
              <div className="flex gap-2 flex-wrap">
                <button
                  onClick={() => onOpenCraftAI(r)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-50 text-[#C1622F] border border-amber-200 hover:bg-amber-100 transition-colors">
                  <Bot size={12} /> <TranslatedText text="Simplify & Translate with CraftAI" />
                </button>
                <button
                  onClick={() => onGoAnalysis(r)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-stone-100 text-gray-700 border border-stone-200 hover:bg-stone-200 transition-colors">
                  <ScanLine size={12} /> <TranslatedText text="Inspect & Analyse Craft" />
                </button>
                {r.status === 'Pending' && r.restricted !== 'demo' && (
                  <button
                    onClick={() => onStatusChange(r._id, 'In Progress')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors">
                    <TranslatedText text="Mark In Progress" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Tab 2: Add Made Craft ─────────────────────────────────────────────────────
function CatalogTab() {
  const [form, setForm]       = useState(EMPTY_PRODUCT);
  const [image, setImage]     = useState(null);
  const [preview, setPreview] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading]   = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError]       = useState('');
  const [success, setSuccess]   = useState('');
  const fileRef = useRef();

  // Translated placeholders / option labels
  const tProductTypes = useTOptions(PRODUCT_TYPES);
  const tMaterials    = useTOptions(MATERIALS);
  const tPatterns     = useTOptions(PATTERNS);
  const tStyles       = useTOptions(STYLES);
  const tSizes        = useTOptions(SIZES);

  const phTitle       = useT('Title *');
  const phColour      = useT('Colour');
  const phPrice       = useT('Price (₹) *');
  const phDesc        = useT('Story / Description');
  const phPotType     = useT('Pottery Type *');
  const phMaterial    = useT('Material');
  const phPattern     = useT('Pattern');
  const phStyle       = useT('Style');
  const phSize        = useT('Size');
  const tRemove       = useT('Remove');

  const fetchProducts = async () => {
    try { const { data } = await api.get('/artisan/products'); setProducts(data); }
    catch {} finally { setFetching(false); }
  };

  useEffect(() => { fetchProducts(); }, []);

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleImage = (file) => {
    if (!file) return;
    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true); setError(''); setSuccess('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (image) fd.append('image', image);
      await api.post('/artisan/products', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setForm(EMPTY_PRODUCT); setImage(null); setPreview(null);
      setSuccess('Craft published to storefront!');
      fetchProducts();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to publish');
    } finally { setLoading(false); }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Form */}
      <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
          <Package size={18} /> <TranslatedText text="Publish New Craft" />
        </h2>
        <form onSubmit={submit} className="space-y-3">
          {/* Image upload */}
          <div
            onClick={() => fileRef.current?.click()}
            className="border-2 border-dashed border-gray-200 rounded-xl p-4 text-center cursor-pointer hover:border-amber-400 hover:bg-amber-50 transition-colors">
            {preview ? (
              <div className="flex flex-col items-center gap-2">
                <img src={preview} alt="preview" className="w-28 h-28 object-cover rounded-xl shadow" />
                <button type="button"
                  onClick={e => { e.stopPropagation(); setImage(null); setPreview(null); }}
                  className="text-xs text-red-400 hover:text-red-600 flex items-center gap-1">
                  <RotateCcw size={11} /> {tRemove}
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-1 text-gray-400 py-2">
                <Upload size={24} className="opacity-40" />
                <p className="text-xs"><TranslatedText text="Upload pottery photo" /></p>
              </div>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/*" className="hidden"
            onChange={e => handleImage(e.target.files[0])} />

          <input name="title" placeholder={phTitle} value={form.title}
            onChange={handle} required className={inputCls} />

          <div className="grid grid-cols-2 gap-3">
            {/* value stays English for backend; label shown to user is translated */}
            <select name="product_type" value={form.product_type} onChange={handle} required className={inputCls}>
              <option value="">{phPotType}</option>
              {PRODUCT_TYPES.map((p, i) => <option key={p} value={p}>{tProductTypes[i]}</option>)}
            </select>
            <select name="material" value={form.material} onChange={handle} className={inputCls}>
              <option value="">{phMaterial}</option>
              {MATERIALS.map((m, i) => <option key={m} value={m}>{tMaterials[i]}</option>)}
            </select>
            <input name="colour" placeholder={phColour} value={form.colour}
              onChange={handle} className={inputCls} />
            <select name="pattern" value={form.pattern} onChange={handle} className={inputCls}>
              <option value="">{phPattern}</option>
              {PATTERNS.map((p, i) => <option key={p} value={p}>{tPatterns[i]}</option>)}
            </select>
            <select name="style" value={form.style} onChange={handle} className={inputCls}>
              <option value="">{phStyle}</option>
              {STYLES.map((s, i) => <option key={s} value={s}>{tStyles[i]}</option>)}
            </select>
            <select name="size" value={form.size} onChange={handle} className={inputCls}>
              <option value="">{phSize}</option>
              {SIZES.map((s, i) => <option key={s} value={s}>{tSizes[i]}</option>)}
            </select>
          </div>

          <input name="price_inr" type="number" placeholder={phPrice}
            value={form.price_inr} onChange={handle} required className={inputCls} />
          <textarea name="description" placeholder={phDesc} value={form.description}
            onChange={handle} className={`${inputCls} resize-none`} rows={3} />

          {error   && <p className="text-red-500 text-xs bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
          {success && <p className="text-green-600 text-xs bg-green-50 px-3 py-2 rounded-lg">
            <TranslatedText text="Craft published to storefront!" />
          </p>}

          <button type="submit" disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-[#C1622F] text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-[#A8522A] disabled:opacity-50 transition-colors">
            {loading
              ? <><Loader2 size={14} className="animate-spin" /> <TranslatedText text="Publishing…" /></>
              : <><PlusCircle size={14} /> <TranslatedText text="Publish to Storefront" /></>}
          </button>
        </form>
      </div>

      {/* Published grid */}
      <div>
        <h3 className="text-sm font-bold text-gray-700 mb-3">
          <TranslatedText text="Your Published Crafts" /> ({products.length})
        </h3>
        {fetching ? (
          <div className="flex justify-center py-10"><Loader2 size={20} className="animate-spin text-gray-300" /></div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D9C3AC] bg-white px-6 py-14 text-center">
            <ImageIcon size={34} className="mx-auto mb-3 text-[#B85C38]" aria-hidden="true" />
            <p className="text-sm font-bold text-[#292524]"><TranslatedText text="No crafts published yet" /></p>
            <p className="mt-1 text-sm text-[#78716C]"><TranslatedText text="Publish your first craft and it will appear here for customers to see." /></p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 max-h-[600px] overflow-y-auto pr-1">
            {products.map(p => (
              <div key={p._id} className="bg-white rounded-2xl border border-stone-100 shadow-sm overflow-hidden">
                {p.image_url
                  ? <img src={p.image_url} alt={p.title} className="w-full h-32 object-cover" />
                  : <div className="w-full h-32 bg-stone-100 flex items-center justify-center">
                      <ImageIcon size={24} className="text-stone-300" />
                    </div>}
                <div className="p-3">
                  <p className="text-sm font-bold text-gray-900 truncate">{p.title}</p>
                  <p className="text-xs text-gray-500">{p.product_type} · {p.material}</p>
                  <p className="text-sm font-bold text-[#C1622F] mt-1">₹{Number(p.price_inr).toLocaleString('en-IN')}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Tab 3: Pottery Analysis ───────────────────────────────────────────────────
function AnalysisTab({ requirements, prefillReq, onClearPrefill }) {
  const [selectedReq, setSelectedReq] = useState(prefillReq || null);
  const [image, setImage]     = useState(null);
  const [preview, setPreview] = useState(null);
  const [notes, setNotes]     = useState('');
  const [result, setResult]   = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const fileRef = useRef();

  const phSelectReq  = useT('Select a request…');
  const phNotes      = useT("Artisan notes (optional) — e.g. 'Fired at cone 6, slight warping noticed'");
  const tRemove      = useT('Remove');
  const tConfidence  = useT('Confidence');

  useEffect(() => {
    if (prefillReq) { setSelectedReq(prefillReq); onClearPrefill(); }
  }, [prefillReq]);

  const handleImage = (file) => {
    if (!file) return;
    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  const reset = () => { setImage(null); setPreview(null); setNotes(''); setResult(null); setError(''); };

  const submit = async (e) => {
    e.preventDefault();
    if (!selectedReq) return setError('Select a customer request first');
    setLoading(true); setError(''); setResult(null);
    try {
      const fd = new FormData();
      if (image) fd.append('image', image);
      fd.append('notes', notes);
      const { data } = await api.post(`/artisan/analyze/${selectedReq._id}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Analysis failed');
    } finally { setLoading(false); }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
          <ScanLine size={18} /> <TranslatedText text="Inspect & Analyse Craft" />
        </h2>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">
              <TranslatedText text="Customer Request" /> *
            </label>
            <select
              value={selectedReq?._id || ''}
              onChange={e => setSelectedReq(requirements.find(r => r._id === e.target.value) || null)}
              className={inputCls}>
              <option value="">{phSelectReq}</option>
              {requirements.map(r => (
                <option key={r._id} value={r._id}>
                  {r.craft_type} — {r.product_type} ({r.customerName})
                </option>
              ))}
            </select>
          </div>

          <div
            onClick={() => fileRef.current?.click()}
            className="border-2 border-dashed border-gray-200 rounded-xl p-4 text-center cursor-pointer hover:border-amber-400 hover:bg-amber-50 transition-colors">
            {preview ? (
              <div className="flex flex-col items-center gap-2">
                <img src={preview} alt="craft" className="w-36 h-36 object-cover rounded-xl shadow" />
                <button type="button"
                  onClick={e => { e.stopPropagation(); setImage(null); setPreview(null); }}
                  className="text-xs text-red-400 hover:text-red-600 flex items-center gap-1">
                  <RotateCcw size={11} /> {tRemove}
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-1 text-gray-400 py-4">
                <Upload size={28} className="opacity-40" />
                <p className="text-sm font-medium"><TranslatedText text="Upload craft photo for AI analysis" /></p>
                <p className="text-xs">JPG, PNG up to 10MB</p>
              </div>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/*" className="hidden"
            onChange={e => handleImage(e.target.files[0])} />

          <textarea value={notes} onChange={e => setNotes(e.target.value)}
            placeholder={phNotes}
            className={`${inputCls} resize-none`} rows={3} />

          {error && <p className="text-red-500 text-xs bg-red-50 px-3 py-2 rounded-lg">{error}</p>}

          <div className="flex gap-2">
            <button type="submit" disabled={loading}
              className="flex-1 flex items-center justify-center gap-2 bg-[#C1622F] text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-[#A8522A] disabled:opacity-50 transition-colors">
              {loading
                ? <><Loader2 size={14} className="animate-spin" /> <TranslatedText text="Analysing…" /></>
                : <><ScanLine size={14} /> <TranslatedText text="Run AI Analysis" /></>}
            </button>
            <button type="button" onClick={reset}
              className="px-4 py-2.5 rounded-xl border border-stone-200 text-sm text-gray-600 hover:bg-stone-50 transition-colors">
              <RotateCcw size={14} />
            </button>
          </div>
        </form>
      </div>

      <div>
        {result ? (
          <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-6 space-y-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={18} className="text-green-500" />
              <h3 className="text-base font-bold text-gray-900"><TranslatedText text="Analysis Complete" /></h3>
            </div>
            {result.image_url && (
              <img src={result.image_url} alt="analysed craft"
                className="w-full h-48 object-cover rounded-xl border border-stone-100" />
            )}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-stone-50 rounded-xl p-3">
                <p className="text-xs text-gray-400 mb-1"><TranslatedText text="Defect Status" /></p>
                <DefectBadge status={result.defect_status} />
                <p className="text-xs text-gray-400 mt-1.5">
                  {tConfidence}: {(result.defect_confidence * 100).toFixed(0)}%
                </p>
              </div>
              <div className="bg-stone-50 rounded-xl p-3">
                <p className="text-xs text-gray-400 mb-1"><TranslatedText text="Quality Score" /></p>
                <div className="flex items-end gap-1">
                  <span className="text-3xl font-bold text-[#C1622F]">{result.quality_score}</span>
                  <span className="text-sm text-gray-400 mb-1">/ 10</span>
                </div>
              </div>
              <div className="col-span-2 bg-stone-50 rounded-xl p-3">
                <p className="text-xs text-gray-400 mb-2"><TranslatedText text="Requirement Match" /></p>
                <div className="flex items-center gap-3">
                  <div className="flex-1 bg-stone-200 rounded-full h-3 overflow-hidden">
                    <div className="bg-gradient-to-r from-[#C1622F] to-amber-400 h-3 rounded-full transition-all"
                      style={{ width: `${result.requirement_match_pct}%` }} />
                  </div>
                  <span className="text-sm font-bold text-gray-700">{result.requirement_match_pct}%</span>
                </div>
              </div>
            </div>
            <RepairCard suggestions={result.repair_suggestions} defectStatus={result.defect_status} />
          </div>
        ) : (
          <div className="h-full min-h-[300px] flex flex-col items-center justify-center text-gray-300 bg-white rounded-2xl border border-stone-100">
            <ScanLine size={48} className="opacity-20 mb-3" />
            <p className="text-sm"><TranslatedText text="Analysis results will appear here" /></p>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Tab 4: Price Prediction ───────────────────────────────────────────────────
function PriceTab() {
  const [form, setForm]       = useState(EMPTY_PRICE);
  const [result, setResult]   = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError]     = useState('');

  const tCraftTypes   = useTOptions(CRAFT_TYPES);
  const tProductTypes = useTOptions(PRODUCT_TYPES);
  const tMaterials    = useTOptions(MATERIALS);
  const tSizes        = useTOptions(SIZES);
  const tComplexities = useTOptions(COMPLEXITIES);

  const phCraftType   = useT('Craft Type');
  const phProductType = useT('Product Type');
  const phMaterial    = useT('Material');
  const phSize        = useT('Size');
  const phQuality     = useT('Quality Score (1–10) *');
  const phLabour      = useT('Labour Cost (₹) *');
  const phProduction  = useT('Production Cost (₹) *');
  const tProfit       = useT('Profit');

  const fetchHistory = async () => {
    try { const { data } = await api.get('/artisan/price-history'); setHistory(data); }
    catch {} finally { setFetching(false); }
  };

  useEffect(() => { fetchHistory(); }, []);

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true); setError(''); setResult(null);
    try {
      const { data } = await api.post('/artisan/predict-price', form);
      setResult(data);
      fetchHistory();
    } catch (err) {
      setError(err.response?.data?.message || 'Prediction failed');
    } finally { setLoading(false); }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-white rounded-2xl border border-stone-100 shadow-sm p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
          <TrendingUp size={18} /> <TranslatedText text="Price Prediction" />
        </h2>
        <form onSubmit={submit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <select name="craft_type" value={form.craft_type} onChange={handle} className={inputCls}>
              <option value="">{phCraftType}</option>
              {CRAFT_TYPES.map((c, i) => <option key={c} value={c}>{tCraftTypes[i]}</option>)}
            </select>
            <select name="product_type" value={form.product_type} onChange={handle} className={inputCls}>
              <option value="">{phProductType}</option>
              {PRODUCT_TYPES.map((p, i) => <option key={p} value={p}>{tProductTypes[i]}</option>)}
            </select>
            <select name="material" value={form.material} onChange={handle} className={inputCls}>
              <option value="">{phMaterial}</option>
              {MATERIALS.map((m, i) => <option key={m} value={m}>{tMaterials[i]}</option>)}
            </select>
            <select name="size" value={form.size} onChange={handle} className={inputCls}>
              <option value="">{phSize}</option>
              {SIZES.map((s, i) => <option key={s} value={s}>{tSizes[i]}</option>)}
            </select>
            <select name="design_complexity" value={form.design_complexity} onChange={handle} className={inputCls}>
              {COMPLEXITIES.map((c, i) => <option key={c} value={c}>{tComplexities[i]}</option>)}
            </select>
            <input name="quality_score" type="number" min="1" max="10" step="0.1"
              placeholder={phQuality} value={form.quality_score}
              onChange={handle} required className={inputCls} />
          </div>
          <input name="labour_cost_inr" type="number" placeholder={phLabour}
            value={form.labour_cost_inr} onChange={handle} required className={inputCls} />
          <input name="production_cost_inr" type="number" placeholder={phProduction}
            value={form.production_cost_inr} onChange={handle} required className={inputCls} />

          {error && <p className="text-red-500 text-xs bg-red-50 px-3 py-2 rounded-lg">{error}</p>}

          <button type="submit" disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-[#C1622F] text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-[#A8522A] disabled:opacity-50 transition-colors">
            {loading
              ? <><Loader2 size={14} className="animate-spin" /> <TranslatedText text="Predicting…" /></>
              : <><IndianRupee size={14} /> <TranslatedText text="Predict Market Price" /></>}
          </button>
        </form>

        {result && (
          <div className="mt-5 bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-5">
            <p className="text-xs font-bold text-amber-700 uppercase tracking-wide mb-3 flex items-center gap-1.5">
              <CheckCircle2 size={13} /> <TranslatedText text="Prediction Result" />
            </p>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-gray-500 mb-1"><TranslatedText text="Suggested Market Price" /></p>
                <p className="text-2xl font-bold text-[#C1622F]">
                  ₹{Number(result.predicted_market_price_inr).toLocaleString('en-IN')}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500 mb-1"><TranslatedText text="Estimated Profit" /></p>
                <p className={`text-2xl font-bold ${result.estimated_profit_inr >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                  ₹{Number(result.estimated_profit_inr).toLocaleString('en-IN')}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      <div>
        <h3 className="text-sm font-bold text-gray-700 mb-3">
          <TranslatedText text="Prediction History" /> ({history.length})
        </h3>
        {fetching ? (
          <div className="flex justify-center py-10"><Loader2 size={20} className="animate-spin text-gray-300" /></div>
        ) : history.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D9C3AC] bg-white px-6 py-14 text-center">
            <TrendingUp size={34} className="mx-auto mb-3 text-[#B85C38]" aria-hidden="true" />
            <p className="text-sm font-bold text-[#292524]"><TranslatedText text="No predictions yet" /></p>
            <p className="mt-1 text-sm text-[#78716C]"><TranslatedText text="Fill in the craft details to get your first market price estimate." /></p>
          </div>
        ) : (
          <div className="space-y-2 max-h-[560px] overflow-y-auto pr-1">
            {history.map(h => (
              <div key={h._id} className="bg-white rounded-xl border border-stone-100 shadow-sm p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-gray-900">{h.product_type || h.craft_type}</p>
                    <p className="text-xs text-gray-400">{h.material} · {h.size} · {h.design_complexity}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-[#C1622F]">
                      ₹{Number(h.predicted_market_price_inr).toLocaleString('en-IN')}
                    </p>
                    <p className={`text-xs font-semibold ${h.estimated_profit_inr >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                      {tProfit}: ₹{Number(h.estimated_profit_inr).toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-gray-400 mt-1.5">
                  {new Date(h.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main dashboard shell ──────────────────────────────────────────────────────
function ArtisanDashboardInner() {
  const { lang, setLang } = useLanguage();

  const [activeTab, setActiveTab]       = useState('requests');
  const [craftAIOpen, setCraftAIOpen]   = useState(false);
  const [craftAIPrefill, setCraftAIPrefill] = useState('');
  const [requirements, setRequirements] = useState([]);
  const [fetching, setFetching]         = useState(true);
  const [analysisPrefill, setAnalysisPrefill] = useState(null);
  const [statusError, setStatusError] = useState('');

  const fetchRequirements = async () => {
    try { const { data } = await api.get('/artisan/requirements'); setRequirements(data); }
    catch {} finally { setFetching(false); }
  };

  useEffect(() => { fetchRequirements(); }, []);

  const handleStatusChange = async (id, status) => {
    setStatusError('');
    try {
      // The response carries the contact details this artisan is now allowed to see.
      const { data } = await api.patch(`/artisan/requirements/${id}/status`, { status });
      setRequirements(prev => prev.map(r => r._id === id ? data : r));
    } catch (err) {
      setStatusError(err.response?.data?.message || 'Could not update the request');
    }
  };

  const handleOpenCraftAI = (req) => {
    const text = [
      req.craft_type, req.product_type,
      req.colour   && `Colour: ${req.colour}`,
      req.material && `Material: ${req.material}`,
      req.size     && `Size: ${req.size}`,
      req.pattern  && `Pattern: ${req.pattern}`,
      req.style    && `Style: ${req.style}`,
      req.budget_inr && `Budget: ₹${req.budget_inr}`,
    ].filter(Boolean).join(', ');
    setCraftAIPrefill(text);
    setCraftAIOpen(true);
  };

  const handleGoAnalysis = (req) => {
    setAnalysisPrefill(req);
    setActiveTab('analysis');
  };

  const pendingCount = requirements.filter(r => r.status === 'Pending').length;

  return (
    <div className="min-h-screen relative overflow-x-hidden">
      {/* Mounted once at layout level, so it keeps playing across all artisan sections. */}
      <BackgroundVideo src="/videos/artisan-pottery-craftsmanship.mp4" poster="/images/video-posters/artisan-poster.webp" overlayClassName="bg-[#1f140e]/55" />

      {/* Navbar reads/writes lang directly from context — no props needed */}
      <ArtisanNavbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        pendingCount={pendingCount}
      />

      <main className="relative max-w-7xl mx-auto px-4 pt-6 pb-24">
        <div key={activeTab} className="cv-surface cv-enter">
        {activeTab === 'requests' && (
          <RequestsTab
            requirements={requirements}
            fetching={fetching}
            statusError={statusError}
            onStatusChange={handleStatusChange}
            onOpenCraftAI={handleOpenCraftAI}
            onGoAnalysis={handleGoAnalysis}
          />
        )}
        {activeTab === 'catalog'  && <CatalogTab />}
        {activeTab === 'analysis' && (
          <AnalysisTab
            requirements={requirements}
            prefillReq={analysisPrefill}
            onClearPrefill={() => setAnalysisPrefill(null)}
          />
        )}
        {activeTab === 'price' && <PriceTab />}
        </div>
      </main>

      {/* CraftAI FAB */}
      <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3">
        {!craftAIOpen && (
          <div className="flex items-center gap-2 bg-gray-900 text-white text-xs font-semibold px-3 py-1.5 rounded-full shadow-lg animate-fade-in">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            Ask CraftAI
          </div>
        )}
        <button
          onClick={() => { setCraftAIPrefill(''); setCraftAIOpen(v => !v); }}
          aria-label="Open CraftAI Assistant"
          className="relative w-14 h-14 rounded-full shadow-2xl flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95"
          style={{
            background: craftAIOpen
              ? 'linear-gradient(135deg, #374151, #1f2937)'
              : 'linear-gradient(135deg, #C1622F, #8B3A1E)',
            boxShadow: craftAIOpen
              ? '0 8px 32px rgba(55,65,81,0.5)'
              : '0 8px 32px rgba(193,98,47,0.55)'
          }}>
          {!craftAIOpen && (
            <span className="absolute inset-0 rounded-full animate-ping opacity-30"
              style={{ background: 'rgba(193,98,47,0.6)' }} />
          )}
          {craftAIOpen
            ? <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            : <Bot size={24} color="white" />
          }
        </button>
      </div>

      <CraftAIPanel
        open={craftAIOpen}
        onClose={() => setCraftAIOpen(false)}
        prefillText={craftAIPrefill}
      />
    </div>
  );
}

export default function ArtisanDashboard() {
  return (
    <LanguageProvider initialLang="en">
      <ArtisanDashboardInner />
    </LanguageProvider>
  );
}
