// Navbar profile button, its dropdown card, and the "Complete / Edit Profile" drawer.
// Used by both the customer and artisan navbars.
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Pencil, X, Loader2, Camera } from 'lucide-react';
import { useAuth } from '../AuthContext';
import api from '../api';
import { TranslatedText } from '../LanguageContext';

const INPUT = 'w-full bg-white border border-stone-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#C1622F]/40 focus:border-[#C1622F] transition-all disabled:bg-stone-50 disabled:text-gray-400';
const SPECIALTIES = ['Terracotta & Pottery', 'Blue Pottery', 'Black Clay', 'Stoneware', 'Ceramic', 'Clay & Earthenware'];

function initials(name) {
  return (name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
}

// Photo if one loads, otherwise initials. A broken image falls back to initials.
export function Avatar({ src, name, className = 'w-7 h-7 rounded-lg' }) {
  const [failedSrc, setFailedSrc] = useState(null);
  if (src && failedSrc !== src) {
    return (
      <img src={src} alt="" referrerPolicy="no-referrer" onError={() => setFailedSrc(src)}
        className={`object-cover shrink-0 ${className}`} />
    );
  }
  return (
    <div className={`bg-[#C1622F]/15 text-[#C1622F] font-bold flex items-center justify-center shrink-0 ${className}`}>
      <span className="text-[11px] leading-none">{initials(name)}</span>
    </div>
  );
}

export default function ProfileMenu() {
  const { auth, logout, updateProfile } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  // Refresh the navbar from the server (photo, completeness) when the dashboard loads.
  useEffect(() => {
    api.get('/profile/me').then(({ data }) => updateProfile(data)).catch(() => {});
  }, []);

  if (!auth) return null;

  const isArtisan = auth.role === 'artisan';
  const roleBadge = isArtisan
    ? 'bg-purple-100 text-purple-700'
    : 'bg-amber-100 text-amber-700';

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <>
      <div className="relative" ref={ref}>
        <button onClick={() => setOpen(v => !v)}
          className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl hover:bg-stone-100 transition-colors">
          <div className="relative">
            <Avatar src={auth.picture} name={auth.name} />
            {!auth.isProfileComplete && (
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-amber-500 ring-2 ring-white"
                aria-label="Profile incomplete" />
            )}
          </div>
          <span className="text-sm font-medium text-gray-700 hidden sm:block max-w-[100px] truncate">{auth.name}</span>
          <ChevronDown size={12} className={`text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>

        {open && (
          <div className="absolute right-0 top-11 w-72 bg-white rounded-2xl shadow-xl border border-stone-200 overflow-hidden z-50">
            <div className="px-4 py-4 flex items-center gap-3 border-b border-stone-100">
              <Avatar src={auth.picture} name={auth.name} className="w-12 h-12 rounded-xl text-sm" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-900 truncate">{auth.name}</p>
                <p className="text-xs text-gray-500 truncate">{auth.email}</p>
                <span className={`inline-block mt-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${roleBadge}`}>
                  <TranslatedText text={isArtisan ? 'Artisan' : 'Customer'} />
                </span>
              </div>
            </div>

            {!auth.isProfileComplete && (
              <div className="mx-3 mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
                <p className="text-xs font-semibold text-amber-800"><TranslatedText text="Complete Your Profile" /></p>
                <p className="text-[11px] text-amber-700/80 mt-0.5 leading-relaxed">
                  <TranslatedText text="Add your photo, phone & workshop/address details" />
                </p>
                <button onClick={() => { setOpen(false); setDrawerOpen(true); }}
                  className="mt-2 text-xs font-semibold text-white bg-[#C1622F] hover:bg-[#A8522A] px-3 py-1.5 rounded-lg transition-colors">
                  <TranslatedText text="Complete profile" />
                </button>
              </div>
            )}

            <div className="p-2">
              <button onClick={() => { setOpen(false); setDrawerOpen(true); }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-gray-700 hover:bg-stone-50 transition-colors">
                <Pencil size={14} className="text-gray-400" /> <TranslatedText text="Edit Profile Details" />
              </button>
              <button onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-red-500 hover:bg-red-50 transition-colors">
                <LogOut size={14} /> <TranslatedText text="Logout" />
              </button>
            </div>
          </div>
        )}
      </div>

      {drawerOpen && <ProfileDrawer onClose={() => setDrawerOpen(false)} />}
    </>
  );
}

function ProfileDrawer({ onClose }) {
  const { auth, updateProfile } = useAuth();
  const isArtisan = auth.role === 'artisan';

  const [profile, setProfile] = useState(null);   // server copy, for Google photo and completeness
  const [form, setForm] = useState(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [useGoogle, setUseGoogle] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  useEffect(() => {
    api.get('/profile/me').then(({ data }) => {
      setProfile(data);
      setForm({
        fullName: data.fullName || '',
        phone: data.phone || '',
        city: data.city || '',
        state: data.state || '',
        address: data.address || '',
        bio: data.bio || '',
        workshopName: data.workshopName || '',
        craftSpecialty: data.craftSpecialty || SPECIALTIES[0],
        experienceYears: String(data.experienceYears ?? 0),
        preferredPotteryStyle: data.preferredPotteryStyle || '',
      });
    }).catch(() => setError('Could not load your profile. Please try again.'));
  }, []);

  // Release the preview URL when it changes or the drawer closes.
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }));

  const pickFile = (e) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    if (!picked.type.startsWith('image/')) { setError('Please choose an image file'); return; }
    setError('');
    setFile(picked);
    setUseGoogle(false);
    setPreview(URL.createObjectURL(picked));
  };

  const switchToGooglePhoto = () => {
    setFile(null);
    setPreview('');
    setUseGoogle(true);
  };

  const canUseGooglePhoto = !!profile?.googlePhoto && !file && !useGoogle && profile.profilePhoto !== profile.googlePhoto;
  const shownPhoto = preview || (useGoogle ? profile?.googlePhoto : profile?.profilePhoto) || '';

  const save = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.fullName.trim()) { setError('Full name is required'); return; }
    setSaving(true);
    try {
      const body = new FormData();
      Object.entries(form).forEach(([k, v]) => body.append(k, v));
      if (file) body.append('profilePhoto', file);
      if (useGoogle) body.append('useGooglePhoto', 'true');
      const { data } = await api.put('/profile/me', body);
      updateProfile(data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save your profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60]">
      <div className="absolute inset-0 bg-stone-900/40 backdrop-blur-sm" onClick={onClose} />
      <aside role="dialog" aria-modal="true" aria-label="Profile details"
        className="absolute right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              <TranslatedText text={auth.isProfileComplete ? 'Edit Profile' : 'Complete Your Profile'} />
            </h2>
            <p className="text-xs text-gray-500 mt-0.5"><TranslatedText text="Your details help customers and artisans trust each other" /></p>
          </div>
          <button onClick={onClose} aria-label="Close" className="p-2 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-stone-100">
            <X size={18} />
          </button>
        </div>

        {!form ? (
          <div className="flex-1 flex items-center justify-center">
            {error
              ? <p className="text-sm text-red-600 px-6 text-center">{error}</p>
              : <Loader2 size={22} className="animate-spin text-gray-300" />}
          </div>
        ) : (
          <form id="profile-form" onSubmit={save} className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
            {/* Photo */}
            <section>
              <p className="text-sm font-semibold text-gray-900 mb-3"><TranslatedText text="Profile photo" /></p>
              <div className="flex items-center gap-4">
                <Avatar src={shownPhoto} name={form.fullName} className="w-20 h-20 rounded-2xl text-xl" />
                <div className="space-y-2">
                  <button type="button" onClick={() => fileRef.current?.click()}
                    className="flex items-center gap-2 text-xs font-semibold text-gray-700 border border-stone-200 bg-white hover:bg-stone-50 px-3 py-2 rounded-lg transition-colors">
                    <Camera size={13} /> <TranslatedText text="Upload / Change Profile Photo" />
                  </button>
                  {canUseGooglePhoto && (
                    <button type="button" onClick={switchToGooglePhoto}
                      className="block text-xs font-semibold text-[#C1622F] hover:underline">
                      <TranslatedText text="Use Google Profile Photo" />
                    </button>
                  )}
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={pickFile} />
                  <p className="text-[11px] text-gray-400"><TranslatedText text="JPG, PNG, WEBP or GIF, up to 5 MB" /></p>
                </div>
              </div>
            </section>

            {/* Personal */}
            <section className="space-y-3">
              <p className="text-sm font-semibold text-gray-900"><TranslatedText text="Personal details" /></p>
              <Field label="Full Name"><input className={INPUT} value={form.fullName} onChange={set('fullName')} required /></Field>
              <Field label="Email"><input className={INPUT} value={profile?.email || auth.email} disabled /></Field>
              <Field label="Role"><input className={INPUT} value={isArtisan ? 'Artisan' : 'Customer'} disabled /></Field>
              <Field label="Phone Number"><input className={INPUT} value={form.phone} onChange={set('phone')} placeholder="e.g. 9876543210" /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="City"><input className={INPUT} value={form.city} onChange={set('city')} /></Field>
                <Field label="State"><input className={INPUT} value={form.state} onChange={set('state')} /></Field>
              </div>
              <Field label="Address"><textarea rows={2} className={INPUT} value={form.address} onChange={set('address')} /></Field>
              <Field label="Short Bio"><textarea rows={3} maxLength={300} className={INPUT} value={form.bio} onChange={set('bio')} /></Field>
            </section>

            {/* Role-specific */}
            <section className="space-y-3">
              <p className="text-sm font-semibold text-gray-900">
                <TranslatedText text={isArtisan ? 'Workshop details' : 'Preferences'} />
              </p>
              {isArtisan ? (
                <>
                  <Field label="Workshop / Studio Name"><input className={INPUT} value={form.workshopName} onChange={set('workshopName')} /></Field>
                  <Field label="Pottery Specialization">
                    <input className={INPUT} list="craft-specialties" value={form.craftSpecialty} onChange={set('craftSpecialty')} />
                    <datalist id="craft-specialties">
                      {SPECIALTIES.map(s => <option key={s} value={s} />)}
                    </datalist>
                  </Field>
                  <Field label="Years of Experience">
                    <input type="number" min="0" max="80" className={INPUT} value={form.experienceYears} onChange={set('experienceYears')} />
                  </Field>
                </>
              ) : (
                <Field label="Preferred Pottery Style">
                  <input className={INPUT} value={form.preferredPotteryStyle} onChange={set('preferredPotteryStyle')} placeholder="e.g. Rustic, Traditional, Minimalist" />
                </Field>
              )}
            </section>

            {error && <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">{error}</p>}
          </form>
        )}

        {form && (
          <div className="px-6 py-4 border-t border-stone-200 flex gap-3">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-gray-600 border border-stone-200 hover:bg-stone-50 transition-colors">
              <TranslatedText text="Cancel" />
            </button>
            <button type="submit" form="profile-form" disabled={saving}
              className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#C1622F] hover:bg-[#A8522A] disabled:opacity-50 transition-colors flex items-center justify-center gap-2">
              {saving && <Loader2 size={14} className="animate-spin" />}
              <TranslatedText text="Save Profile" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-gray-600 mb-1"><TranslatedText text={label} /></span>
      {children}
    </label>
  );
}
