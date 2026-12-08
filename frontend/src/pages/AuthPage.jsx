import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import api from '../api';
import { Loader2, Zap, Sparkles } from 'lucide-react';

// Pottery wheel SVG icon
function PotteryIcon({ size = 40, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className}>
      <ellipse cx="32" cy="52" rx="18" ry="5" fill="currentColor" opacity="0.3" />
      <path d="M20 48 C16 40 14 30 16 20 C18 12 24 8 32 8 C40 8 46 12 48 20 C50 30 48 40 44 48 Z" fill="currentColor" opacity="0.15" />
      <path d="M22 46 C18 38 17 28 19 20 C21 13 26 10 32 10 C38 10 43 13 45 20 C47 28 46 38 42 46 Z" stroke="currentColor" strokeWidth="2" fill="none" />
      <ellipse cx="32" cy="20" rx="10" ry="4" stroke="currentColor" strokeWidth="1.5" fill="none" />
      <ellipse cx="32" cy="30" rx="13" ry="4" stroke="currentColor" strokeWidth="1.5" fill="none" />
      <ellipse cx="32" cy="40" rx="11" ry="3.5" stroke="currentColor" strokeWidth="1.5" fill="none" />
      <line x1="32" y1="8" x2="32" y2="52" stroke="currentColor" strokeWidth="1" opacity="0.4" />
      <circle cx="32" cy="52" r="3" fill="currentColor" opacity="0.5" />
    </svg>
  );
}

// Official Google G SVG
function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18">
      <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" />
      <path fill="#FBBC05" d="M3.964 10.707A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.707V4.961H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.039l3.007-2.332z" />
      <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.961L3.964 7.293C4.672 5.163 6.656 3.58 9 3.58z" />
    </svg>
  );
}

// Pottery background — rich terracotta gradient with kiln texture overlay
function PotteryBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Base terracotta gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#8B3A2A] via-[#C1622F] to-[#6B2D1A]" />
      {/* Warm overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
      {/* Decorative pottery circles — kiln rings */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full border border-white/5" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] rounded-full border border-white/8" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[260px] h-[260px] rounded-full border border-white/10" />
      {/* Floating pottery silhouettes */}
      <div className="absolute top-16 right-16 opacity-10">
        <PotteryIcon size={120} className="text-amber-200" />
      </div>
      <div className="absolute bottom-24 left-12 opacity-8">
        <PotteryIcon size={80} className="text-orange-200" />
      </div>
      <div className="absolute top-1/3 left-8 opacity-6">
        <PotteryIcon size={60} className="text-amber-100" />
      </div>
      {/* Grain texture overlay */}
      <div className="absolute inset-0 opacity-20"
        style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 256 256\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'noise\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.9\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23noise)\' opacity=\'0.4\'/%3E%3C/svg%3E")', backgroundSize: '200px' }} />
    </div>
  );
}

export default function AuthPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState('customer');
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [loading, setLoading] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = mode === 'login'
        ? { email: form.email, password: form.password }
        : { name: form.name, email: form.email, password: form.password, role };
      const { data } = await api.post(`/auth/${mode === 'login' ? 'login' : 'register'}`, payload);
      login(data);
      navigate(`/${data.role}/dashboard`);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong. Is the backend running?');
    } finally {
      setLoading(false);
    }
  };

  const demoLogin = async (demoRole) => {
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', {
        email: `${demoRole}@craftvision.in`,
        password: 'password123'
      });
      login(data);
      navigate(`/${data.role}/dashboard`);
    } catch (err) {
      setError(err.response?.data?.message || 'Demo login failed — ensure backend is running on port 5000');
    } finally {
      setLoading(false);
    }
  };

  // Google OAuth placeholder — wire VITE_GOOGLE_CLIENT_ID to activate
  const handleGoogleAuthPlaceholder = () => {
    console.log('[CraftVision] Google OAuth triggered for role:', role);
    showToast('Google OAuth ready — connect VITE_GOOGLE_CLIENT_ID in .env to activate');
  };

  const inputCls = "w-full bg-white/80 border border-stone-200 rounded-xl px-4 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#C1622F]/50 focus:border-[#C1622F] transition-all";

  return (
    <div className="min-h-screen flex">
      {/* ── LEFT PANEL — Pottery Artisan Showcase ── */}
      <div className="hidden lg:flex lg:w-[55%] relative flex-col justify-between p-12">
        <PotteryBackground />

        {/* Brand */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-sm border border-white/20 flex items-center justify-center">
            <PotteryIcon size={24} className="text-amber-200" />
          </div>
          <span className="text-white font-bold text-xl tracking-tight">CraftVision</span>
        </div>

        {/* Center glassmorphism card */}
        <div className="relative z-10 flex-1 flex items-center justify-center">
          <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-3xl p-8 max-w-sm w-full shadow-2xl">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles size={16} className="text-amber-300" />
              <span className="text-amber-300 text-xs font-semibold uppercase tracking-widest">AI-Powered Platform</span>
            </div>
            <h2 className="text-white text-3xl font-bold leading-tight mb-3">
              Pottery Quality &<br />Design Vision
            </h2>
            <p className="text-white/70 text-sm leading-relaxed mb-6">
              Connect with master artisans. Submit custom pottery requirements, track real-time AI defect analysis, and receive quality-scored craft reports — all in one platform.
            </p>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Craft Types', value: '7+' },
                { label: 'AI Analysis', value: 'YOLO11' },
                { label: 'Quality Score', value: '/10' },
              ].map(({ label, value }) => (
                <div key={label} className="bg-white/10 rounded-xl p-3 text-center border border-white/10">
                  <p className="text-white font-bold text-lg">{value}</p>
                  <p className="text-white/60 text-xs mt-0.5">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom pottery types */}
        <div className="relative z-10 flex flex-wrap gap-2">
          {['Terracotta', 'Stoneware', 'Blue Pottery', 'Black Clay', 'Ceramic'].map(t => (
            <span key={t} className="text-xs text-white/60 bg-white/10 border border-white/15 px-3 py-1 rounded-full backdrop-blur-sm">
              {t}
            </span>
          ))}
        </div>
      </div>

      {/* ── RIGHT PANEL — Auth Card ── */}
      <div className="flex-1 flex items-center justify-center bg-stone-50 p-6 lg:p-12">
        <div className="w-full max-w-md">

          {/* Mobile brand */}
          <div className="lg:hidden flex items-center gap-2 mb-8 justify-center">
            <PotteryIcon size={28} className="text-[#C1622F]" />
            <span className="text-2xl font-bold text-gray-900">CraftVision</span>
          </div>

          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900">
              {mode === 'login' ? 'Welcome back' : 'Create your account'}
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              {mode === 'login' ? 'Sign in to your CraftVision account' : 'Join the artisan community today'}
            </p>
          </div>

          {/* Toast */}
          {toast && (
            <div className="mb-4 bg-amber-50 border border-amber-200 text-amber-800 text-xs px-4 py-3 rounded-xl flex items-start gap-2">
              <Sparkles size={13} className="mt-0.5 shrink-0 text-amber-500" />
              {toast}
            </div>
          )}

          {/* Role Pills */}
          <div className="flex gap-2 mb-5">
            {[
              { key: 'customer', label: '🏺 Customer' },
              { key: 'artisan',  label: '🎨 Artisan'  }
            ].map(({ key, label }) => (
              <button key={key} onClick={() => setRole(key)}
                className={`flex-1 py-2 rounded-xl text-sm font-semibold border transition-all ${
                  role === key
                    ? 'bg-[#C1622F] text-white border-[#C1622F] shadow-sm'
                    : 'bg-white text-gray-500 border-stone-200 hover:border-[#C1622F]/40 hover:text-[#C1622F]'
                }`}>
                {label}
              </button>
            ))}
          </div>

          {/* Mode Tabs */}
          <div className="flex gap-5 mb-5 border-b border-stone-200">
            {[['login', 'Sign In'], ['register', 'Create Account']].map(([m, label]) => (
              <button key={m} onClick={() => { setMode(m); setError(''); }}
                className={`pb-3 text-sm font-semibold border-b-2 -mb-px transition-colors ${
                  mode === m
                    ? 'border-[#C1622F] text-[#C1622F]'
                    : 'border-transparent text-gray-400 hover:text-gray-600'
                }`}>
                {label}
              </button>
            ))}
          </div>

          {/* Google Button */}
          <button onClick={handleGoogleAuthPlaceholder}
            className="w-full flex items-center justify-center gap-3 bg-white border border-stone-200 rounded-xl py-2.5 text-sm font-medium text-gray-700 hover:bg-stone-50 hover:border-stone-300 transition-all shadow-sm mb-4">
            <GoogleIcon />
            Sign in with Google
          </button>

          {/* Divider */}
          <div className="flex items-center gap-3 mb-4">
            <div className="flex-1 h-px bg-stone-200" />
            <span className="text-xs text-gray-400">or continue with email</span>
            <div className="flex-1 h-px bg-stone-200" />
          </div>

          {/* Email Form */}
          <form onSubmit={submit} className="space-y-3">
            {mode === 'register' && (
              <input name="name" placeholder="Full Name" value={form.name} onChange={handle} required className={inputCls} />
            )}
            <input name="email" type="email" placeholder="Email address" value={form.email} onChange={handle} required className={inputCls} />
            <input name="password" type="password" placeholder="Password" value={form.password} onChange={handle} required className={inputCls} />

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 text-xs px-3 py-2.5 rounded-xl">
                {error}
              </div>
            )}

            <button type="submit" disabled={loading}
              className="w-full bg-[#C1622F] text-white py-2.5 rounded-xl font-semibold hover:bg-[#A8522A] disabled:opacity-50 transition-colors text-sm flex items-center justify-center gap-2 shadow-sm">
              {loading
                ? <><Loader2 size={15} className="animate-spin" /> Please wait…</>
                : mode === 'login' ? 'Sign In' : 'Create Account'
              }
            </button>
          </form>

          {/* Demo Logins */}
          <div className="mt-5 pt-5 border-t border-stone-200">
            <p className="text-center text-xs text-gray-400 mb-3 flex items-center gap-1.5 justify-center">
              <Zap size={11} className="text-amber-500" /> Quick Demo Login
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {[['customer', '🏺 Demo Customer'], ['artisan', '🎨 Demo Artisan']].map(([r, label]) => (
                <button key={r} onClick={() => demoLogin(r)} disabled={loading}
                  className="border border-stone-200 bg-white text-gray-700 py-2 rounded-xl text-xs font-semibold hover:bg-stone-50 hover:border-[#C1622F]/40 disabled:opacity-50 transition-all">
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
