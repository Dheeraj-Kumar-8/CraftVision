import { useEffect, useRef, useState } from 'react';
import { Lightbulb, Loader2, Palette, PlusCircle, RotateCcw, UserRound } from 'lucide-react';
import api from '../../api';
import { useAuth } from '../../AuthContext';
import { TranslatedText, useT, useTOptions } from '../../LanguageContext';
import ReferenceUpload from './ReferenceUpload';
import { COUNTRY_CODES, validateRequest } from './contactValidation';

const PRODUCT_TYPES = ['Pot','Vase','Diya','Planter','Pitcher','Bowl','Wall Plate','Cup Set'];
const MATERIALS     = ['Clay','Terracotta','Ceramic','Stoneware','Black Clay'];
const SIZES         = ['Small','Medium','Large','Extra Large'];
const PATTERNS      = ['Floral','Geometric','Tribal','Mandala','Carved','Plain'];
const STYLES        = ['Traditional','Modern','Rustic','Minimalist','Decorative'];

const EMPTY_FORM = {
  fullName: '', countryCode: '+91', phone: '',
  addressLine1: '', addressLine2: '', city: '', state: '', postalCode: '', country: 'India',
  craft_type: 'Pottery', product_type: '', colour: '', material: '',
  pattern: '', style: '', size: '', budget_inr: '', notes: ''
};

function Field({ name, label, required, error, children, className = '' }) {
  return (
    <div className={className}>
      <label htmlFor={`rq-${name}`} className="cv-label">
        <TranslatedText text={label} />{required && <span className="text-red-700" aria-hidden="true"> *</span>}
      </label>
      {children}
      {error && <p id={`rq-${name}-error`} className="cv-error mt-1"><TranslatedText text={error} /></p>}
    </div>
  );
}

function Section({ icon: Icon, title, hint, children }) {
  return (
    <section className="rounded-2xl border border-[#E8D9C8] bg-[#FAF7F2]/95 p-4 shadow-sm sm:p-6">
      <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-[#292524]">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#B85C38]/10 text-[#7C3F25]"><Icon size={17} aria-hidden="true" /></span>
        <TranslatedText text={title} />
      </h3>
      {hint && <p className="-mt-2 mb-4 text-xs text-[#78716C]"><TranslatedText text={hint} /></p>}
      {children}
    </section>
  );
}

export default function RequestView({ prefill, onSuccess }) {
  const { auth } = useAuth();
  const initial = () => ({ ...EMPTY_FORM, fullName: auth?.name || '' });
  const [form, setForm]         = useState(() => ({ ...initial(), ...prefill }));
  const [images, setImages]     = useState([]);
  const [errors, setErrors]     = useState({});
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);
  const [progress, setProgress] = useState(null);
  const formRef = useRef(null);

  const tProductTypes = useTOptions(PRODUCT_TYPES);
  const tMaterials    = useTOptions(MATERIALS);
  const tPatterns     = useTOptions(PATTERNS);
  const tStyles       = useTOptions(STYLES);
  const tSizes        = useTOptions(SIZES);
  const phSelectProd  = useT('Select product…');
  const phSelectMat   = useT('Select material…');
  const phSelectPat   = useT('Select pattern…');
  const phSelectStyle = useT('Select style…');
  const phSelectSize  = useT('Select size…');
  const phColour      = useT('e.g. Cobalt Blue, Terracotta');
  const phBudget      = useT('e.g. 1500');
  const phNotes       = useT('Describe any specific design details, dimensions, occasion, or special requirements…');

  // Customize on a pottery model pre-fills the design fields.
  useEffect(() => {
    if (prefill && Object.keys(prefill).length > 0) setForm(f => ({ ...f, ...prefill }));
  }, [prefill]);

  const handle = (e) => {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: value }));
    if (errors[name]) setErrors(current => { const next = { ...current }; delete next[name]; return next; });
  };

  const props = (name, extra = {}) => ({
    id: `rq-${name}`, name, value: form[name], onChange: handle, className: 'cv-input',
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? `rq-${name}-error` : undefined,
    ...extra,
  });

  const showErrors = (found) => {
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) requestAnimationFrame(() => formRef.current?.querySelector(`[name="${first}"]`)?.focus());
  };

  const clear = () => {
    images.forEach(i => URL.revokeObjectURL(i.url));
    setImages([]); setForm(initial()); setErrors({}); setError('');
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const found = validateRequest(form);
    if (Object.keys(found).length) { showErrors(found); return; }
    setErrors({});
    const body = new FormData();
    Object.entries(form).forEach(([k, v]) => body.append(k, v ?? ''));
    images.forEach(i => body.append('referenceImages', i.file));
    setLoading(true); setProgress(images.length ? 0 : null);
    try {
      await api.post('/customer/requirements', body, {
        onUploadProgress: (ev) => { if (images.length && ev.total) setProgress(Math.round((ev.loaded / ev.total) * 100)); },
      });
      clear();
      onSuccess();
    } catch (err) {
      if (err.response?.data?.errors) showErrors(err.response.data.errors);
      setError(err.response?.data?.message || 'Failed to submit');
    } finally { setLoading(false); setProgress(null); }
  };

  const select = (name, label, options, translated, placeholder, required) => (
    <Field name={name} label={label} required={required} error={errors[name]}>
      <select {...props(name, { 'aria-required': required })}>
        <option value="">{placeholder}</option>
        {options.map((o, i) => <option key={o} value={o}>{translated[i]}</option>)}
      </select>
    </Field>
  );

  const input = (name, label, extra = {}, required = false, className = '') => (
    <Field name={name} label={label} required={required} error={errors[name]} className={className}>
      <input {...props(name, { 'aria-required': required || undefined, ...extra })} />
    </Field>
  );

  const knownCode = COUNTRY_CODES.some(([c]) => c === form.countryCode);

  return (
    <div className="cv-enter mx-auto max-w-5xl">
      <div className="mb-4 rounded-2xl bg-[#1c100a]/80 px-5 py-5 sm:px-7">
        <h2 className="text-2xl font-bold text-white"><TranslatedText text="Request Pottery Design" /></h2>
        <p className="mt-1 text-sm text-[#F3EBDF]"><TranslatedText text="Describe your custom pottery and our artisans will craft it for you" /></p>
      </div>

      <form ref={formRef} onSubmit={submit} noValidate className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
        <Section icon={UserRound} title="Customer Information" hint="Your phone number and address are shown only to the artisan who accepts your request.">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {input('fullName', 'Full Name', { autoComplete: 'name', maxLength: 100 }, true, 'sm:col-span-2')}
            <Field name="phone" label="Contact Number" required error={errors.phone} className="sm:col-span-2">
              <div className="flex gap-2">
                <select aria-label="Country code" value={knownCode ? form.countryCode : 'other'} className="cv-input !w-28 shrink-0"
                  onChange={(e) => setForm(f => ({ ...f, countryCode: e.target.value === 'other' ? '+' : e.target.value }))}>
                  {COUNTRY_CODES.map(([c, n]) => <option key={c} value={c}>{c} {n}</option>)}
                  <option value="other">Other…</option>
                </select>
                {!knownCode && <input aria-label="Custom country code" name="countryCode" value={form.countryCode} onChange={handle} inputMode="tel" maxLength={5} className="cv-input !w-20 shrink-0" />}
                <input {...props('phone', { type: 'tel', inputMode: 'numeric', autoComplete: 'tel-national', maxLength: 16, 'aria-required': true })} />
              </div>
            </Field>
            {input('addressLine1', 'Address Line 1', { autoComplete: 'address-line1', maxLength: 200 }, true, 'sm:col-span-2')}
            {input('addressLine2', 'Address Line 2 (optional)', { autoComplete: 'address-line2', maxLength: 200 }, false, 'sm:col-span-2')}
            {input('city', 'City or Town', { autoComplete: 'address-level2', maxLength: 100 }, true)}
            {input('state', 'State', { autoComplete: 'address-level1', maxLength: 100 }, true)}
            {input('postalCode', 'PIN / Postal Code', { autoComplete: 'postal-code', maxLength: 12 }, true)}
            {input('country', 'Country', { autoComplete: 'country-name', maxLength: 60 }, true)}
          </div>
        </Section>

        <Section icon={Palette} title="Pottery Specifications">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {select('product_type', 'Product Type', PRODUCT_TYPES, tProductTypes, phSelectProd, true)}
            {select('material', 'Material', MATERIALS, tMaterials, phSelectMat, true)}
            {input('colour', 'Colour', { placeholder: phColour, maxLength: 100 })}
            {select('pattern', 'Pattern', PATTERNS, tPatterns, phSelectPat)}
            {select('style', 'Style', STYLES, tStyles, phSelectStyle)}
            {select('size', 'Size', SIZES, tSizes, phSelectSize)}
            {input('budget_inr', 'Budget (₹)', { type: 'number', min: 0, inputMode: 'numeric', placeholder: phBudget }, true, 'sm:col-span-2')}
          </div>
        </Section>

        <div className="min-w-0 lg:col-span-2">
          <Section icon={Lightbulb} title="Design Inspiration">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <ReferenceUpload items={images} onChange={setImages} progress={progress} />
              <Field name="notes" label="Custom Design Notes" error={errors.notes} className="flex flex-col">
                <textarea {...props('notes', { rows: 8, maxLength: 2000, placeholder: phNotes })} className="cv-input min-h-40 flex-1 resize-y" />
              </Field>
            </div>
          </Section>
        </div>

        <div className="rounded-2xl border border-[#E8D9C8] bg-[#FAF7F2]/95 p-4 lg:col-span-2">
          {(error || Object.keys(errors).length > 0) && (
            <p role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
              <TranslatedText text={error || 'Please correct the highlighted fields'} />
            </p>
          )}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <button type="submit" disabled={loading} className="cv-btn cv-btn-primary sm:min-w-52">
              {loading
                ? <><Loader2 size={15} className="animate-spin" /> <TranslatedText text="Submitting…" /></>
                : <><PlusCircle size={15} /> <TranslatedText text="Submit Request" /></>}
            </button>
            <button type="button" onClick={clear} disabled={loading} className="cv-btn cv-btn-secondary">
              <RotateCcw size={14} /> <TranslatedText text="Clear Form" />
            </button>
            <p className="text-xs text-[#78716C] sm:ml-auto"><span className="text-red-700">*</span> <TranslatedText text="Required field" /></p>
          </div>
        </div>
      </form>
    </div>
  );
}
