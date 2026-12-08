import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import api from '../api';
import { Palette, Zap } from 'lucide-react';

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
