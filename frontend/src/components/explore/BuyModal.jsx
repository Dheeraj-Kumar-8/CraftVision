import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Minus, Plus, X } from 'lucide-react';
import api from '../../api';
import { TranslatedText } from '../../LanguageContext';
import OrderStatus from '../orders/OrderStatus';
import { money, orderNumber } from '../orders/format';
import SafeImage from './SafeImage';

const MAX_QTY = 10;
const INPUT = 'w-full rounded-xl border border-[#E8D9C8] bg-white px-3.5 py-2.5 text-sm text-[#292524] placeholder:text-[#A8A29E] focus:outline-none focus:ring-2 focus:ring-[#B85C38]/30 focus:border-[#B85C38]';
const EMPTY = { fullName: '', phone: '', addressLine1: '', addressLine2: '', city: '', state: '', postalCode: '' };

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-[#57534E]"><TranslatedText text={label} /></span>
      {children}
    </label>
  );
}

// Checkout for one artisan product: quantity, delivery details, then the payment placeholder.
// Razorpay replaces the placeholder later; the order itself is already saved on the server.
export default function BuyModal({ item, onClose, onGoToOrders }) {
  const [qty, setQty] = useState(1);
  const [form, setForm] = useState(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState(null);

  // Prefill delivery details from the customer's profile; the customer can still edit them.
  useEffect(() => {
    let cancelled = false;
    api.get('/profile/me').then(({ data }) => {
      if (cancelled) return;
      setForm(f => ({
        ...f,
        fullName: f.fullName || data.fullName || '',
        phone: f.phone || data.phone || '',
        addressLine1: f.addressLine1 || data.address || '',
        city: f.city || data.city || '',
        state: f.state || data.state || '',
      }));
    }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  // Lock page scroll while open. Restored once, on unmount.
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prevOverflow; };
  }, []);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }));
  const total = item.priceInr * qty;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/orders', { productId: item.id, quantity: qty, delivery: form });
      setOrder(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not place your order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-[#292524]/60 sm:items-center sm:p-6"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby="buy-title"
        className="cv-enter relative flex max-h-[94vh] w-full max-w-2xl flex-col overflow-y-auto rounded-t-3xl bg-[#FAF7F2] shadow-xl sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-[#E8D9C8] bg-white px-5 py-4 sm:rounded-t-3xl">
          <h2 id="buy-title" className="text-lg font-bold text-[#292524]">
            {order ? <TranslatedText text="Order placed" /> : <TranslatedText text="Checkout" />}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#57534E] hover:bg-[#F3EBDF]">
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {order ? (
          <div className="space-y-5 p-5">
            <div className="flex items-start gap-3 rounded-2xl border border-green-200 bg-green-50 p-4">
              <CheckCircle2 size={22} className="mt-0.5 shrink-0 text-green-700" aria-hidden="true" />
              <div>
                <p className="font-semibold text-green-900"><TranslatedText text="Thank you! Your order is saved." /></p>
                <p className="mt-0.5 text-sm text-green-800">{orderNumber(order)} · {money(order.total)}</p>
              </div>
            </div>
            <OrderStatus status={order.status} />
            <p className="text-xs text-[#78716C]">
              <TranslatedText text="Payment is pending. Online payment will be enabled soon." />
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={onClose} className="cv-btn cv-btn-secondary flex-1">
                <TranslatedText text="Keep browsing" />
              </button>
              <button type="button" onClick={onGoToOrders} className="cv-btn cv-btn-primary flex-1">
                <TranslatedText text="Track my order" />
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-5 p-5">
            {/* Product summary and quantity */}
            <div className="flex gap-4 rounded-2xl border border-[#E8D9C8] bg-white p-3">
              <SafeImage src={item.primaryImage} alt={item.name} width="80" height="80"
                className="h-20 w-20 shrink-0 rounded-xl border border-[#E8D9C8] bg-white object-contain" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-[#292524]">{item.name}</p>
                <p className="text-xs text-[#78716C]"><TranslatedText text="By" /> {item.artisanName || 'CraftVision artisan'}</p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center overflow-hidden rounded-lg border border-[#E8D9C8] bg-white">
                    <button type="button" aria-label="Decrease quantity" disabled={qty <= 1}
                      onClick={() => setQty(q => Math.max(1, q - 1))}
                      className="flex h-9 w-9 items-center justify-center text-[#57534E] hover:bg-[#F3EBDF] disabled:opacity-40">
                      <Minus size={14} aria-hidden="true" />
                    </button>
                    <span className="w-10 text-center text-sm font-semibold text-[#292524]" aria-live="polite">{qty}</span>
                    <button type="button" aria-label="Increase quantity" disabled={qty >= MAX_QTY}
                      onClick={() => setQty(q => Math.min(MAX_QTY, q + 1))}
                      className="flex h-9 w-9 items-center justify-center text-[#57534E] hover:bg-[#F3EBDF] disabled:opacity-40">
                      <Plus size={14} aria-hidden="true" />
                    </button>
                  </div>
                  <p className="font-bold text-[#292524]">{money(total)}</p>
                </div>
              </div>
            </div>

            {/* Delivery details */}
            <fieldset className="space-y-3">
              <legend className="mb-2 text-sm font-semibold text-[#292524]"><TranslatedText text="Delivery details" /></legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Full name">
                  <input required className={INPUT} value={form.fullName} onChange={set('fullName')} autoComplete="name" />
                </Field>
                <Field label="Phone number">
                  <input required type="tel" className={INPUT} value={form.phone} onChange={set('phone')}
                    placeholder="10-digit mobile number" autoComplete="tel" />
                </Field>
              </div>
              <Field label="Address line 1">
                <input required className={INPUT} value={form.addressLine1} onChange={set('addressLine1')}
                  placeholder="House no., street, area" autoComplete="address-line1" />
              </Field>
              <Field label="Address line 2 (optional)">
                <input className={INPUT} value={form.addressLine2} onChange={set('addressLine2')}
                  placeholder="Landmark" autoComplete="address-line2" />
              </Field>
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="City">
                  <input required className={INPUT} value={form.city} onChange={set('city')} autoComplete="address-level2" />
                </Field>
                <Field label="State">
                  <input required className={INPUT} value={form.state} onChange={set('state')} autoComplete="address-level1" />
                </Field>
                <Field label="PIN code">
                  <input required inputMode="numeric" maxLength={6} className={INPUT} value={form.postalCode}
                    onChange={set('postalCode')} autoComplete="postal-code" />
                </Field>
              </div>
            </fieldset>

            {/* Payment placeholder: Razorpay checkout goes here later */}
            <div className="rounded-2xl border border-dashed border-[#D6C4B0] bg-white p-4">
              <p className="text-sm font-semibold text-[#292524]"><TranslatedText text="Payment" /></p>
              <p className="mt-1 text-xs text-[#78716C]">
                <TranslatedText text="Online payment (Razorpay) will be added here. For now your order is saved with payment pending." />
              </p>
            </div>

            {error && (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
            )}

            <div className="flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={onClose} className="cv-btn cv-btn-secondary flex-1">
                <TranslatedText text="Cancel" />
              </button>
              <button type="submit" disabled={submitting} className="cv-btn cv-btn-primary flex-1 disabled:opacity-60">
                {submitting ? 'Placing order…' : `Place order · ${money(total)}`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}
