import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGoogleLogin } from '@react-oauth/google';
import { useAuth } from '../AuthContext';
import api from '../api';
import { ArrowRight, Hammer, Loader2, Palette, ShoppingBag, Sparkles, Zap } from 'lucide-react';
import BackgroundVideo from '../components/BackgroundVideo';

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

const ROLES = [
  { key: 'customer', label: 'Customer', Icon: ShoppingBag },
  { key: 'artisan',  label: 'Artisan',  Icon: Palette },
];

const DEMOS = [
  { key: 'customer', Icon: ShoppingBag, title: 'Explore as Customer', text: 'Discover pottery collections and personalize your designs.' },
  { key: 'artisan',  Icon: Hammer,      title: 'Explore as Artisan',  text: 'Manage customer requests, analyze pottery quality, and showcase your craft.' },
];

// Facts that can be checked against the app: catalogue size, craft types and UI languages.
const HIGHLIGHTS = [
  { value: '28', label: 'Pottery Designs' },
  { value: '7',  label: 'Craft Types' },
  { value: '7',  label: 'Languages' },
];

export default function AuthPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState('customer');
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoRole, setDemoRole] = useState(null);
  const roleRefs = useRef({});

  const onRoleKey = (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    const next = role === 'customer' ? 'artisan' : 'customer';
    setRole(next);
    roleRefs.current[next]?.focus();
  };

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
    setDemoRole(demoRole);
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
      setDemoRole(null);
    }
  };

  const handleGoogleLogin = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setLoading(true); setError('');
      try {
        // The server checks this token with Google and reads the profile itself.
        const { data } = await api.post('/auth/google', {
          credential: tokenResponse.access_token,
          role
        });
        login(data);
        navigate(`/${data.role}/dashboard`);
      } catch (err) {
        setError(err.response?.data?.message || 'Google login failed');
      } finally { setLoading(false); }
    },
    onError: () => setError('Google sign-in was cancelled or failed'),
  });

  return (
    <div className="min-h-screen flex">
      {/* ── LEFT PANEL — Pottery Artisan Showcase ── */}
      <div className="relative hidden flex-col justify-between gap-6 overflow-hidden p-12 lg:flex lg:w-[55%]">
        <BackgroundVideo contained src="/videos/auth-clay-transformation.mp4" poster="/images/video-posters/auth-poster.webp"
          overlayClassName="bg-gradient-to-t from-[#1c100a]/80 via-[#1c100a]/35 to-[#1c100a]/30" />

        {/* Brand */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-white/15 backdrop-blur-sm">
            <PotteryIcon size={24} className="text-amber-200" />
          </div>
          <span className="text-xl font-bold tracking-tight text-white">CraftVision</span>
        </div>

        <div className="relative z-10 flex flex-1 items-center justify-center">
          <div className="cv-enter w-full max-w-md rounded-3xl border border-white/20 bg-[#1c100a]/55 p-8 shadow-2xl backdrop-blur-md">
            <div className="mb-4 flex items-center gap-2">
              <Sparkles size={16} className="text-[#E5BC66]" />
              <span className="text-xs font-semibold uppercase tracking-widest text-[#E5BC66]">AI-Powered Platform</span>
            </div>
            <h2 className="mb-3 text-3xl font-bold leading-tight text-white">
              Where Tradition Meets Artificial Intelligence
            </h2>
            <p className="mb-6 text-sm leading-relaxed text-white/85">
              Discover handcrafted pottery, connect with skilled artisans, personalize your designs, and experience AI-powered craftsmanship.
            </p>
            <div className="grid grid-cols-3 gap-3">
              {HIGHLIGHTS.map(({ label, value }) => (
                <div key={label} className="rounded-xl border border-white/10 bg-white/10 p-3 text-center">
                  <p className="text-lg font-bold text-white">{value}</p>
                  <p className="mt-0.5 text-xs text-white/75">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom pottery types (left padding keeps them clear of the video control) */}
        <div className="relative z-10 flex flex-wrap justify-end gap-2 pl-12">
          {['Terracotta', 'Stoneware', 'Blue Pottery', 'Black Clay', 'Ceramic'].map(t => (
            <span key={t} className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs text-white/80 backdrop-blur-sm">
              {t}
            </span>
          ))}
        </div>
      </div>

      {/* ── RIGHT PANEL — Auth Card ── */}
      <div className="flex flex-1 items-center justify-center bg-[#FAF7F2] p-6 lg:p-10">
        <div className="cv-enter w-full max-w-md">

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

          {/* Role selector */}
          <div role="radiogroup" aria-label="Choose your role" className="relative mb-5 grid grid-cols-2 rounded-2xl border border-[#E8D9C8] bg-white p-1">
            <span aria-hidden="true" className={`absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-xl bg-[#B85C38] shadow-sm transition-transform duration-300 ${role === 'artisan' ? 'translate-x-full' : ''}`} />
            {ROLES.map(({ key, label, Icon }) => (
              <button key={key} type="button" role="radio" aria-checked={role === key} tabIndex={role === key ? 0 : -1}
                ref={(el) => { roleRefs.current[key] = el; }} onClick={() => setRole(key)} onKeyDown={onRoleKey}
                className={`relative z-10 flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7C3F25] ${role === key ? 'text-white' : 'text-[#57534E] hover:text-[#7C3F25]'}`}>
                <Icon size={16} aria-hidden="true" /> {label}
              </button>
            ))}
          </div>

          {/* Mode Tabs */}
          <div className="flex gap-5 mb-5 border-b border-stone-200">
            {[['login', 'Sign In'], ['register', 'Create Account']].map(([m, label]) => (
              <button key={m} onClick={() => { setMode(m); setError(''); }}
                className={`cursor-pointer pb-3 text-sm font-semibold border-b-2 -mb-px transition-colors focus-visible:outline-2 focus-visible:outline-[#7C3F25] ${
                  mode === m
                    ? 'border-[#B85C38] text-[#7C3F25]'
                    : 'border-transparent text-gray-400 hover:text-gray-600'
                }`}>
                {label}
              </button>
            ))}
          </div>

          {/* Google Button */}
          <button onClick={() => handleGoogleLogin()} disabled={loading}
            className="cv-btn cv-btn-secondary mb-4 w-full !gap-3 shadow-sm">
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
              <input name="name" aria-label="Full Name" autoComplete="name" placeholder="Full Name" value={form.name} onChange={handle} required className="cv-input" />
            )}
            <input name="email" type="email" aria-label="Email address" autoComplete="email" placeholder="Email address" value={form.email} onChange={handle} required className="cv-input" />
            <input name="password" type="password" aria-label="Password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="Password" value={form.password} onChange={handle} required className="cv-input" />

            {error && (
              <div role="alert" className="bg-red-50 border border-red-200 text-red-700 text-xs px-3 py-2.5 rounded-xl">
                {error}
              </div>
            )}

            <button type="submit" disabled={loading}
              className="cv-btn cv-btn-primary w-full">
              {loading && !demoRole
                ? <><Loader2 size={15} className="animate-spin" /> Please wait…</>
                : mode === 'login' ? 'Sign In' : 'Create Account'
              }
            </button>
          </form>

          {/* Demo Logins */}
          <div className="mt-5 border-t border-[#E8D9C8] pt-4">
            <p className="mb-3 flex items-center justify-center gap-1.5 text-center text-xs text-[#78716C]">
              <Zap size={11} className="text-[#D4A64A]" /> Quick Demo Login
            </p>
            <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
              {DEMOS.map(({ key, Icon, title, text }) => (
                <button key={key} type="button" onClick={() => demoLogin(key)} disabled={loading} aria-busy={demoRole === key}
                  className="group flex cursor-pointer flex-col items-start rounded-2xl border border-[#E8D9C8] bg-white p-3 text-left transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-[#B85C38]/60 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7C3F25] disabled:pointer-events-none disabled:opacity-60">
                  <span className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-[#B85C38]/10 text-[#7C3F25] transition-colors group-hover:bg-[#B85C38] group-hover:text-white">
                    <Icon size={18} aria-hidden="true" />
                  </span>
                  <span className="text-sm font-bold text-[#292524]">{title}</span>
                  <span className="mt-0.5 text-xs leading-snug text-[#78716C]">{text}</span>
                  <span className="mt-2 flex items-center gap-1 text-xs font-semibold text-[#7C3F25]">
                    {demoRole === key
                      ? <><Loader2 size={13} className="animate-spin" /> Signing in…</>
                      : <>Try demo <ArrowRight size={13} className="transition-transform group-hover:translate-x-1" /></>}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
