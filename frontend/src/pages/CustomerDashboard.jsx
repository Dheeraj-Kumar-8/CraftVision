import { useState, useEffect, useMemo } from 'react';
import api from '../api';
import CustomerNavbar from '../components/CustomerNavbar';
import CustomerAIPanel from '../components/CustomerAIPanel';
import ExploreView from '../components/explore/ExploreView';
import BackgroundVideo from '../components/BackgroundVideo';
import RequestView from '../components/request/RequestView';
import { ReferenceImages, DesignNotes, ContactDetails } from '../components/request/RequestExtras';
import { LanguageProvider, TranslatedText, useTOptions } from '../LanguageContext';
import {
  Clock, CheckCircle2, Loader2,
  ChevronDown, ChevronUp, ImageIcon, Bot
} from 'lucide-react';

const STATUS_META = {
  Pending:       { color: 'bg-yellow-100 text-yellow-700 border-yellow-200', dot: 'bg-yellow-400' },
  'In Progress': { color: 'bg-blue-100 text-blue-700 border-blue-200',       dot: 'bg-blue-400'   },
  Analysed:      { color: 'bg-green-100 text-green-700 border-green-200',    dot: 'bg-green-500'  },
};

function StatusBadge({ status }) {
  const m = STATUS_META[status] || STATUS_META.Pending;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${m.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${m.dot}`} />
      <TranslatedText text={status} />
    </span>
  );
}

function AnalysisCard({ analysis }) {
  const defectColor = {
    Normal:        'text-green-600 bg-green-50 border-green-200',
    Crack:         'text-red-600 bg-red-50 border-red-200',
    Scratch:       'text-orange-600 bg-orange-50 border-orange-200',
    'Broken Edge': 'text-red-700 bg-red-50 border-red-200',
    'Glaze Defect':'text-purple-600 bg-purple-50 border-purple-200',
  }[analysis.defect_status] || 'text-gray-600 bg-gray-50 border-gray-200';

  return (
    <div className="mt-4 pt-4 border-t border-stone-100">
      <p className="text-xs font-bold text-green-700 flex items-center gap-1.5 mb-4">
        <CheckCircle2 size={14} /> <TranslatedText text="AI Pottery Analysis Report" />
      </p>
      <div className="flex gap-4 flex-wrap items-start">
        {analysis.image_url ? (
          <img src={analysis.image_url} alt="pottery"
            className="w-32 h-32 object-cover rounded-2xl border border-stone-200 shadow-sm" />
        ) : (
          <div className="w-32 h-32 rounded-2xl border-2 border-dashed border-stone-200 flex flex-col items-center justify-center text-stone-300 gap-1">
            <ImageIcon size={24} />
            <span className="text-xs"><TranslatedText text="No image" /></span>
          </div>
        )}
        <div className="flex-1 grid grid-cols-2 gap-3 min-w-0">
          <div>
            <p className="text-xs text-gray-400 mb-1"><TranslatedText text="Defect Check" /></p>
            <span className={`inline-block text-xs font-bold px-2.5 py-1 rounded-lg border ${defectColor}`}>
              <TranslatedText text={analysis.defect_status} />
            </span>
            <p className="text-xs text-gray-400 mt-1">
              <TranslatedText text="Confidence" />: {(analysis.defect_confidence * 100).toFixed(0)}%
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-400 mb-1"><TranslatedText text="Quality Score" /></p>
            <div className="flex items-end gap-1">
              <span className="text-2xl font-bold text-[#C1622F]">{analysis.quality_score}</span>
              <span className="text-xs text-gray-400 mb-1">/ 10</span>
            </div>
          </div>
          <div className="col-span-2">
            <p className="text-xs text-gray-400 mb-1.5"><TranslatedText text="Requirement Match" /></p>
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
              <p className="text-xs text-gray-500 mb-0.5"><TranslatedText text="Artisan Notes" /></p>
              <p className="text-xs text-gray-700 italic">"{analysis.notes}"</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function RequestsView({ searchQuery }) {
  const [requirements, setRequirements] = useState([]);
  const [fetching, setFetching]         = useState(true);
  const [expanded, setExpanded]         = useState({});

  const fieldLabels = ['Colour','Pattern','Style','Size','Budget'];
  const tLabels     = useTOptions(fieldLabels);
  const labelMap    = Object.fromEntries(fieldLabels.map((k, i) => [k, tLabels[i]]));

  useEffect(() => {
    api.get('/customer/requirements')
      .then(({ data }) => setRequirements(data))
      .catch(() => {})
      .finally(() => setFetching(false));
  }, []);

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
    <div className="cv-surface flex justify-center py-20">
      <Loader2 size={28} className="animate-spin text-stone-300" />
    </div>
  );

  return (
    <div className="cv-surface cv-enter">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            <TranslatedText text="My Requests & Analysis" />
          </h2>
          <p className="text-sm text-gray-500 mt-0.5">
            {requirements.length} <TranslatedText text={requirements.length !== 1 ? 'requests submitted' : 'request submitted'} />
          </p>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <Clock size={44} className="mx-auto mb-3 opacity-20" />
          <p className="font-medium">
            <TranslatedText text={requirements.length === 0 ? 'No requests yet' : 'No matching requests'} />
          </p>
          <p className="text-sm mt-1">
            <TranslatedText text={requirements.length === 0
              ? 'Submit your first pottery request to get started'
              : 'Try a different search term'} />
          </p>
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
                      {r.material && (
                        <span className="text-xs bg-stone-100 text-gray-500 px-2 py-0.5 rounded-full">{r.material}</span>
                      )}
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
                        <span className="text-gray-400">{labelMap[k] ?? k}:</span>{' '}
                        <span className="font-medium text-gray-700">{v}</span>
                      </span>
                    ))}
                </div>

                <DesignNotes notes={r.notes} />
                <ReferenceImages requestId={r._id} images={r.referenceImages} />
                <ContactDetails contact={r.contact} />

                {r.analysis && (
                  <>
                    <button onClick={() => toggleExpand(r._id)}
                      className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-[#C1622F] hover:text-[#A8522A] transition-colors">
                      {expanded[r._id]
                        ? <><ChevronUp size={13} /> <TranslatedText text="Hide Analysis" /></>
                        : <><ChevronDown size={13} /> <TranslatedText text="View AI Analysis Report" /></>}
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

// ── Inner shell (needs LanguageProvider above it) ─────────────────────────────
function CustomerDashboardInner() {
  const [view, setView]               = useState('explore');
  const [searchQuery, setSearchQuery] = useState('');
  const [prefillForm, setPrefillForm] = useState({});
  const [notifications, setNotifications] = useState([]);
  const [aiOpen, setAiOpen]           = useState(false);
  const [aiPrefill, setAiPrefill]     = useState('');

  useEffect(() => {
    const poll = async () => {
      try {
        const { data } = await api.get('/customer/requirements');
        const notifs = [];
        data.forEach(r => {
          if (r.status === 'In Progress')
            notifs.push({ message: `Your ${r.product_type || r.craft_type} request is In Progress`, time: 'Just now', read: false });
          if (r.status === 'Analysed')
            notifs.push({ message: `Analysis ready for your ${r.product_type || r.craft_type}`, time: 'Just now', read: false });
        });
        setNotifications(notifs.slice(0, 5));
      } catch {}
    };
    poll();
    const id = setInterval(poll, 30000);
    return () => clearInterval(id);
  }, []);

  const handleCustomize = (item) => {
    // Pre-fill the AI panel with the item details so customer can ask about it
    const details = [item.material, item.style && `${item.style} style`, item.pattern && `${item.pattern} pattern`, item.size && `${item.size} size`].filter(Boolean);
    setAiPrefill(`I want a ${item.name} — ${details.join(', ')}.`);
    setPrefillForm({
      craft_type: 'Pottery',
      product_type: item.product_type ?? item.name.split(' ').pop(),
      material: item.material,
      colour: item.colour,
      pattern: item.pattern,
      style: item.style,
      size: item.size,
      ...(item.notes ? { notes: item.notes } : {}),
    });
    setView('request');
  };

  return (
    <div className="min-h-screen">
      {/* Mounted once at layout level, so it keeps playing across all customer sections. */}
      <BackgroundVideo src="/videos/customer-pottery-showcase.mp4" poster="/images/video-posters/customer-poster.webp" />
      <CustomerNavbar
        activeView={view}
        onViewChange={v => { setView(v); setSearchQuery(''); }}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        notifications={notifications}
      />
      <main className="max-w-7xl mx-auto px-4 pt-6 pb-24">
        {view === 'explore'  && <ExploreView  searchQuery={searchQuery} onSearchChange={setSearchQuery} onCustomize={handleCustomize} />}
        {view === 'request'  && <RequestView  prefill={prefillForm} onSuccess={() => setView('requests')} />}
        {view === 'requests' && <RequestsView searchQuery={searchQuery} />}
      </main>

      {/* CraftAI FAB — identical style to artisan portal */}
      <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3">
        {!aiOpen && (
          <div className="flex items-center gap-2 bg-gray-900 text-white text-xs font-semibold px-3 py-1.5 rounded-full shadow-lg animate-fade-in">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            Ask CraftAI
          </div>
        )}
        <button
          onClick={() => { setAiPrefill(''); setAiOpen(v => !v); }}
          aria-label="Open CraftAI Assistant"
          className="relative w-14 h-14 rounded-full shadow-2xl flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95"
          style={{
            background: aiOpen
              ? 'linear-gradient(135deg, #374151, #1f2937)'
              : 'linear-gradient(135deg, #C1622F, #8B3A1E)',
            boxShadow: aiOpen
              ? '0 8px 32px rgba(55,65,81,0.5)'
              : '0 8px 32px rgba(193,98,47,0.55)'
          }}>
          {!aiOpen && (
            <span className="absolute inset-0 rounded-full animate-ping opacity-30"
              style={{ background: 'rgba(193,98,47,0.6)' }} />
          )}
          {aiOpen
            ? <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            : <Bot size={24} color="white" />
          }
        </button>
      </div>

      <CustomerAIPanel
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        prefillText={aiPrefill}
      />
    </div>
  );
}

// ── Default export wraps with LanguageProvider — THIS is the missing piece ────
export default function CustomerDashboard() {
  return (
    <LanguageProvider initialLang="en">
      <CustomerDashboardInner />
    </LanguageProvider>
  );
}
