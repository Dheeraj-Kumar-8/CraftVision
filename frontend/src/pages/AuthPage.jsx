import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../AuthContext';
import api from '../api';
import { Loader2, Zap, ArrowLeft, Palette, ShoppingBag } from 'lucide-react';
import { Avatar } from '../components/ProfileMenu';
import PotteryLogo from '../components/PotteryLogo';

// Login background using provided login-bg.avif
function PotteryBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      <img src="/login-bg.avif" alt="" className="absolute inset-0 w-full h-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-black/20" />
      <div className="absolute inset-0 bg-[#8B3A2A]/30" />
    </div>
  );
}

const ROLE_OPTIONS = [
  {
    key: 'customer',
    title: 'Customer',
    desc: 'Explore handcrafted pottery, request custom designs & view AI quality reports',
    Icon: ShoppingBag,
  },
  {
    key: 'artisan',
    title: 'Artisan',
    desc: 'Showcase pottery, receive custom orders, run YOLO defect analysis & CraftAI',
    Icon: Palette,
  },
];

// Sign-up asks for these three only (plus the role). Profile details are added later from the profile menu.
const EMPTY_REGISTER = { fullName: '', email: '', password: '' };

const INPUT = "w-full bg-white/80 border border-stone-200 rounded-xl px-4 py-3 text-base text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#C1622F]/50 focus:border-[#C1622F] transition-all";

// Role overlay: used for a new email ("How will you use CraftVision?") and for a new Google
// account ("Are you an Artisan or a Customer?", with the Google photo and name).
function RoleModal({ title, subtitle, notice, profile, error, busy, onPick, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-sm">
      <div role="dialog" aria-modal="true" aria-labelledby="role-modal-title"
        className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-stone-200 p-6 sm:p-8">
        {profile && (
          <div className="flex items-center gap-3 mb-5 p-3 rounded-2xl bg-stone-50 border border-stone-200">
            <Avatar src={profile.picture} name={profile.name} className="w-11 h-11 rounded-xl text-sm" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-gray-900 truncate">{profile.name}</p>
              <p className="text-xs text-gray-500 truncate">{profile.email}</p>
            </div>
          </div>
        )}
        {notice && (
          <p className="mb-4 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">{notice}</p>
        )}
        <h2 id="role-modal-title" className="text-xl font-bold text-gray-900">{title}</h2>
        <p className="text-sm text-gray-500 mt-1 mb-5">{subtitle}</p>

        <div className="grid sm:grid-cols-2 gap-4">
          {ROLE_OPTIONS.map(({ key, title: label, desc, Icon }) => (
            <button key={key} type="button" disabled={busy} onClick={() => onPick(key)}
              className="text-left p-5 rounded-2xl border-2 border-stone-200 hover:border-[#C1622F] hover:bg-[#C1622F]/5 transition-all disabled:opacity-50">
              <Icon size={22} className="text-[#C1622F]" />
              <p className="mt-3 font-semibold text-gray-900">{label}</p>
              <p className="mt-1 text-xs text-gray-500 leading-relaxed">{desc}</p>
            </button>
          ))}
        </div>

        {error && <p className="mt-4 text-xs text-red-600">{error}</p>}
        <button type="button" onClick={onClose} className="mt-5 w-full text-sm text-gray-500 hover:text-gray-700">
          Cancel
        </button>
      </div>
    </div>
  );
}

export default function AuthPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  // login → (new email) role → register     and     login → (new Google account) googleRole
  const [step, setStep] = useState('login');
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [notice, setNotice] = useState('');
  const [regRole, setRegRole] = useState('customer');
  const [regForm, setRegForm] = useState(EMPTY_REGISTER);
  const [google, setGoogle] = useState(null);     // { credential, profile } for a new Google account
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Signing in only needs email and password; the dashboard opens right away.
  const finish = (data) => {
    login(data);
    navigate(`/${data.user.role}/dashboard`);
  };

  const openCreate = (email, message = '') => {
    setRegForm(f => ({ ...f, email }));
    setNotice(message);
    setError('');
    setStep('role');
  };

  const submitLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', loginForm);
      finish(data);
    } catch (err) {
      const body = err.response?.data;
      if (body?.code === 'ACCOUNT_NOT_FOUND') {
        openCreate(loginForm.email, "We couldn't find an account for this email — create one below");
      } else {
        setError(body?.message || 'Sign in failed. Is the backend running?');
      }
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
        password: 'password123',
      });
      finish(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Demo login failed — ensure backend is running on port 5000');
    } finally {
      setLoading(false);
    }
  };

  // role is only sent for a brand-new Google account, after the role overlay.
  const handleGoogle = async (credential, role) => {
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/google', role ? { credential, role } : { credential });
      if (data.status === 'ROLE_REQUIRED') {
        setGoogle({ credential, profile: data.googleProfile });
        setStep('googleRole');
      } else {
        finish(data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Google sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  const submitRegister = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', { ...regForm, role: regRole });
      finish(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create your account');
    } finally {
      setLoading(false);
    }
  };

  const pickRegisterRole = (role) => {
    setRegRole(role);
    setError('');
    setStep('register');
  };

  const setReg = (key) => (e) => setRegForm(f => ({ ...f, [key]: e.target.value }));

  return (
    <div className="min-h-screen flex">
      {/* ── LEFT PANEL — Pottery Artisan Showcase ── */}
      <div className="hidden lg:flex lg:w-[55%] relative flex-col p-12">
        <PotteryBackground />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/20 bg-white/10 backdrop-blur-sm">
            <PotteryLogo size={32} className="text-amber-200" />
          </div>
          <span className="text-2xl font-bold tracking-tight text-white">CraftVision</span>
        </div>

        <div className="relative z-10 mt-12 max-w-md">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-300">AI-Powered Platform</p>
          <h2 className="mt-3 text-4xl font-bold leading-tight text-white">
            Pottery Quality &<br />Design Vision
          </h2>
        </div>
      </div>

      {/* ── RIGHT PANEL ── */}
      <div className="flex-1 flex items-center justify-center bg-stone-50 p-6 lg:p-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2 mb-8 justify-center">
            <PotteryLogo size={28} className="text-[#C1622F]" />
            <span className="text-2xl font-bold text-gray-900">CraftVision</span>
          </div>

          {step === 'register' ? (
            <form onSubmit={submitRegister} className="space-y-3">
              <div className="flex items-center justify-between mb-2">
                <button type="button" onClick={() => setStep('login')}
                  className="flex items-center gap-1 text-sm text-gray-500 hover:text-[#C1622F]">
                  <ArrowLeft size={12} /> Back to sign in
                </button>
                <button type="button" onClick={() => setStep('role')}
                  className="text-sm font-semibold text-[#C1622F] hover:underline capitalize">
                  {regRole} · change
                </button>
              </div>
              <div className="mb-4">
                <h1 className="text-3xl font-bold tracking-tight text-gray-900">Create your account</h1>
                <p className="mt-1.5 text-base text-gray-500">
                  {regRole === 'artisan' ? 'Join the artisan community today' : 'Start exploring handcrafted pottery'}
                </p>
              </div>

              <input className={INPUT} placeholder="Full Name *" value={regForm.fullName} onChange={setReg('fullName')} required />
              <input className={INPUT} type="email" placeholder="Email address *" value={regForm.email} onChange={setReg('email')} required />
              <input className={INPUT} type="password" minLength={6} placeholder="Password (min 6 characters) *" value={regForm.password} onChange={setReg('password')} required />

              {error && <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-3 py-2.5 rounded-xl">{error}</div>}

              <button type="submit" disabled={loading}
                className="w-full bg-[#C1622F] text-white py-3 rounded-xl font-semibold hover:bg-[#A8522A] disabled:opacity-50 transition-colors text-base flex items-center justify-center gap-2 shadow-sm">
                {loading ? <><Loader2 size={15} className="animate-spin" /> Please wait…</> : 'Create Account'}
              </button>
            </form>
          ) : (
            <>
              <div className="mb-6">
                <h1 className="text-3xl font-bold tracking-tight text-gray-900">Welcome back</h1>
                <p className="mt-1.5 text-base text-gray-500">Sign in to your CraftVision account</p>
              </div>

              <div className="flex justify-center mb-5">
                <GoogleLogin
                  onSuccess={(res) => handleGoogle(res.credential)}
                  onError={() => setError('Google sign-in was cancelled or failed')}
                  text="continue_with"
                  shape="rectangular"
                  size="large"
                  width={360}
                />
              </div>

              <div className="flex items-center gap-3 mb-5">
                <div className="flex-1 h-px bg-stone-200" />
                <span className="text-sm text-gray-400">or continue with email</span>
                <div className="flex-1 h-px bg-stone-200" />
              </div>

              <form onSubmit={submitLogin} className="space-y-3">
                <input type="email" placeholder="Email address" value={loginForm.email} required
                  onChange={e => setLoginForm(f => ({ ...f, email: e.target.value }))} className={INPUT} />
                <input type="password" placeholder="Password" value={loginForm.password} required
                  onChange={e => setLoginForm(f => ({ ...f, password: e.target.value }))} className={INPUT} />

                {error && <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-3 py-2.5 rounded-xl">{error}</div>}

                <button type="submit" disabled={loading}
                  className="w-full bg-[#C1622F] text-white py-3 rounded-xl font-semibold hover:bg-[#A8522A] disabled:opacity-50 transition-colors text-base flex items-center justify-center gap-2 shadow-sm">
                  {loading ? <><Loader2 size={15} className="animate-spin" /> Please wait…</> : 'Sign In'}
                </button>
              </form>

              <p className="mt-5 text-center text-sm text-gray-500">
                New to CraftVision?{' '}
                <button type="button" onClick={() => openCreate(loginForm.email)}
                  className="font-semibold text-[#C1622F] hover:underline">
                  Create Account
                </button>
              </p>

              <details className="mt-6 pt-5 border-t border-stone-200">
                <summary className="cursor-pointer text-center text-sm text-gray-400 flex items-center gap-1.5 justify-center list-none">
                  <Zap size={11} className="text-amber-500" /> Quick demo login
                </summary>
                <div className="grid grid-cols-2 gap-2.5 mt-3">
                  {[['customer', 'Demo Customer'], ['artisan', 'Demo Artisan']].map(([r, label]) => (
                    <button key={r} type="button" onClick={() => demoLogin(r)} disabled={loading}
                      className="border border-stone-200 bg-white text-gray-700 py-2.5 rounded-xl text-sm font-semibold hover:bg-stone-50 hover:border-[#C1622F]/40 disabled:opacity-50 transition-all">
                      {label}
                    </button>
                  ))}
                </div>
              </details>
            </>
          )}
        </div>
      </div>

      {step === 'role' && (
        <RoleModal
          title="How will you use CraftVision?"
          subtitle="Pick the portal that fits you. Your choice is saved to your account and can't be changed later."
          notice={notice}
          onPick={pickRegisterRole}
          onClose={() => setStep('login')}
        />
      )}

      {step === 'googleRole' && google && (
        <RoleModal
          title="Are you an Artisan or a Customer?"
          subtitle="Your choice is saved to your account and can't be changed later."
          profile={{ ...google.profile, name: google.profile.name || google.profile.email }}
          error={error}
          busy={loading}
          onPick={(role) => handleGoogle(google.credential, role)}
          onClose={() => { setError(''); setStep('login'); }}
        />
      )}
    </div>
  );
}
