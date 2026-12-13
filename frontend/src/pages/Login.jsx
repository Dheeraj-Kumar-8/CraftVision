import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import api from '../api';
import axios from 'axios';
import { Palette, Zap } from 'lucide-react';
import { useGoogleLogin } from '@react-oauth/google';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState('customer');
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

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
      setError(err.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const googleLogin = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setError('');
      setLoading(true);
      try {
        const { data: userInfo } = await axios.get(
          'https://www.googleapis.com/oauth2/v3/userinfo',
          { headers: { Authorization: `Bearer ${tokenResponse.access_token}` } }
        );
        const { data } = await api.post('/auth/google', { googleUserInfo: userInfo, role });
        login(data);
        navigate(`/${data.role}/dashboard`);
      } catch (err) {
        console.error('Google login error:', err.response || err);
        setError(err.response?.data?.message || 'Google login failed');
      } finally {
        setLoading(false);
      }
    },
    onError: (err) => { console.error('Google OAuth error:', err); setError('Google login failed: ' + (err?.error || 'popup blocked or cancelled')); },
  });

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
      setError(err.response?.data?.message || 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Brand */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-amber-600 rounded-2xl mb-4 shadow-lg">
            <Palette size={28} className="text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">CraftVision</h1>
          <p className="text-gray-500 mt-1 text-sm">Connecting Artisans & Customers</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8">
          {/* Role Tabs */}
          <div className="flex rounded-xl bg-gray-100 p-1 mb-6">
            {['customer', 'artisan'].map(r => (
              <button key={r} onClick={() => setRole(r)}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold capitalize transition-all ${
                  role === r ? 'bg-white shadow text-amber-700' : 'text-gray-500 hover:text-gray-700'
                }`}>
                {r}
              </button>
            ))}
          </div>

          {/* Mode Toggle */}
          <div className="flex gap-6 mb-6 border-b border-gray-100">
            {[['login', 'Sign In'], ['register', 'Create Account']].map(([m, label]) => (
              <button key={m} onClick={() => setMode(m)}
                className={`pb-3 text-sm font-semibold border-b-2 transition-colors ${
                  mode === m ? 'border-amber-600 text-amber-700' : 'border-transparent text-gray-400 hover:text-gray-600'
                }`}>
                {label}
              </button>
            ))}
          </div>

          <button type="button" onClick={() => googleLogin()} disabled={loading}
            className="w-full flex items-center justify-center gap-3 border border-gray-200 rounded-xl py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition-colors mb-4">
            <svg width="18" height="18" viewBox="0 0 48 48">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.31-8.16 2.31-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
            </svg>
            Continue with Google
          </button>
          <div className="flex items-center gap-3 mb-4">
            <div className="flex-1 h-px bg-gray-100" />
            <span className="text-xs text-gray-400">or</span>
            <div className="flex-1 h-px bg-gray-100" />
          </div>
          <form onSubmit={submit} className="space-y-4">
            {mode === 'register' && (
              <input name="name" placeholder="Full Name" value={form.name} onChange={handle} required
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent" />
            )}
            <input name="email" type="email" placeholder="Email address" value={form.email} onChange={handle} required
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent" />
            <input name="password" type="password" placeholder="Password" value={form.password} onChange={handle} required
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent" />
            {error && (
              <p className="text-red-500 text-xs bg-red-50 px-3 py-2 rounded-lg">{error}</p>
            )}
            <button type="submit" disabled={loading}
              className="w-full bg-amber-600 text-white py-2.5 rounded-xl font-semibold hover:bg-amber-700 disabled:opacity-50 transition-colors text-sm">
              {loading ? 'Please wait…' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          {/* Demo Logins */}
          <div className="mt-6 pt-5 border-t border-gray-100">
            <p className="text-center text-xs text-gray-400 mb-3 flex items-center gap-2 justify-center">
              <Zap size={12} /> Quick Demo Login
            </p>
            <div className="grid grid-cols-2 gap-3">
              {['customer', 'artisan'].map(r => (
                <button key={r} onClick={() => demoLogin(r)} disabled={loading}
                  className="border border-amber-200 text-amber-700 py-2 rounded-xl text-xs font-semibold hover:bg-amber-50 disabled:opacity-50 transition-colors capitalize">
                  Demo {r}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
