import { useEffect, useState } from 'react';
import api from '../../api';
import { TranslatedText } from '../../LanguageContext';
import OrderStatus from './OrderStatus';
import { addressText, dateText, money, orderNumber } from './format';

// Must match NEXT_STATUS in backend/routes/orders.js. The server is the one that enforces it.
const NEXT_STATUS = {
  Placed:    ['Confirmed', 'Cancelled'],
  Confirmed: ['Packed', 'Cancelled'],
  Packed:    ['Shipped', 'Cancelled'],
  Shipped:   ['Delivered'],
  Delivered: [],
  Cancelled: [],
};

// Orders that contain this artisan's products. Refreshes every 15 s and on window focus.
export default function ArtisanOrdersTab() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [choice, setChoice] = useState({});   // orderId -> status picked in the dropdown
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const load = () => api.get('/orders/artisan')
      .then(({ data }) => { if (!cancelled) setOrders(data); })
      .catch(() => { if (!cancelled) setError('Could not load orders.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    load();
    const timer = setInterval(load, 15000);
    window.addEventListener('focus', load);
    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener('focus', load);
    };
  }, []);

  const update = async (order) => {
    const status = choice[order._id];
    if (!status) return;
    setBusyId(order._id);
    setError('');
    try {
      const { data } = await api.patch(`/orders/${order._id}/status`, { status });
      setOrders(prev => prev.map(o => (o._id === data._id ? data : o)));
      setChoice(c => { const next = { ...c }; delete next[order._id]; return next; });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update the order');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="mb-5">
        <h2 className="text-xl font-bold text-gray-900"><TranslatedText text="Orders" /></h2>
        <p className="text-sm text-gray-500"><TranslatedText text="Orders for your products. Update the status as you pack and ship." /></p>
      </div>

      {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      {loading ? (
        <p className="py-10 text-center text-sm text-gray-500"><TranslatedText text="Loading orders…" /></p>
      ) : orders.length === 0 ? (
        <p className="py-10 text-center text-sm text-gray-500"><TranslatedText text="No orders yet." /></p>
      ) : (
        <div className="space-y-4">
          {orders.map(order => {
            const next = NEXT_STATUS[order.status] || [];
            return (
              <article key={order._id} className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-stone-100 pb-3">
                  <div>
                    <p className="text-sm font-semibold text-gray-900"><TranslatedText text="Order" /> {orderNumber(order)}</p>
                    <p className="text-xs text-gray-500"><TranslatedText text="Placed on" /> {dateText(order.createdAt)}</p>
                  </div>
                  <p className="text-base font-bold text-gray-900">{money(order.total)}</p>
                </div>

                <div className="mt-4 space-y-1">
                  {order.items.map((item, i) => (
                    <p key={`${item.productId}-${i}`} className="text-sm text-gray-800">
                      {item.title} <span className="text-gray-500">× {item.quantity} · {money(item.unitPrice)} <TranslatedText text="each" /></span>
                    </p>
                  ))}
                </div>

                <div className="mt-3 rounded-xl bg-stone-50 p-3 text-sm text-gray-700">
                  <p className="font-semibold text-gray-900">{order.delivery.fullName} · {order.delivery.phone}</p>
                  <p className="mt-0.5 text-xs text-gray-600">{addressText(order.delivery)}</p>
                </div>

                <div className="mt-4"><OrderStatus status={order.status} /></div>

                {next.length > 0 ? (
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <select aria-label="Next status"
                      value={choice[order._id] || ''}
                      onChange={(e) => setChoice(c => ({ ...c, [order._id]: e.target.value }))}
                      className="min-h-10 rounded-xl border border-stone-200 bg-white px-3 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#C1622F]/40">
                      <option value="">{'Change status…'}</option>
                      {next.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <button type="button" onClick={() => update(order)}
                      disabled={!choice[order._id] || busyId === order._id}
                      className="min-h-10 rounded-xl bg-[#C1622F] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#A8522A] disabled:opacity-50">
                      {busyId === order._id ? 'Saving…' : 'Update'}
                    </button>
                  </div>
                ) : (
                  <p className="mt-4 text-xs text-gray-500"><TranslatedText text="No further updates for this order." /></p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
