import { useEffect, useState } from 'react';
import { PackageOpen } from 'lucide-react';
import api from '../../api';
import { TranslatedText } from '../../LanguageContext';
import SafeImage from '../explore/SafeImage';
import OrderStatus from './OrderStatus';
import { addressText, dateText, imageSrc, money, orderNumber } from './format';

// The customer's purchases with live status. Refreshes every 15 s and on window focus.
export default function CustomerOrdersView() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const load = () => api.get('/orders/mine')
      .then(({ data }) => { if (!cancelled) { setOrders(data); setError(''); } })
      .catch(() => { if (!cancelled) setError('Could not load your orders.'); })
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

  return (
    <div className="cv-surface cv-enter">
      <div className="mb-5">
        <h2 className="text-xl font-bold text-[#292524]"><TranslatedText text="My Orders" /></h2>
        <p className="text-sm text-[#78716C]"><TranslatedText text="Track your purchases and their delivery status." /></p>
      </div>

      {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      {loading ? (
        <p className="py-10 text-center text-sm text-[#78716C]"><TranslatedText text="Loading your orders…" /></p>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E8D9C8] bg-white px-6 py-12 text-center">
          <PackageOpen size={36} className="mx-auto text-[#B85C38]/60" aria-hidden="true" />
          <h3 className="mt-3 text-lg font-bold text-[#292524]"><TranslatedText text="No orders yet" /></h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-[#78716C]">
            <TranslatedText text="When you buy a piece from Explore Pottery, it will show up here." />
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map(order => <OrderCard key={order._id} order={order} />)}
        </div>
      )}
    </div>
  );
}

function OrderCard({ order }) {
  return (
    <article className="rounded-2xl border border-[#E8D9C8] bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#F3EBDF] pb-3">
        <div>
          <p className="text-sm font-semibold text-[#292524]">
            <TranslatedText text="Order" /> {orderNumber(order)}
          </p>
          <p className="text-xs text-[#78716C]"><TranslatedText text="Placed on" /> {dateText(order.createdAt)}</p>
        </div>
        <p className="text-base font-bold text-[#292524]">{money(order.total)}</p>
      </div>

      <div className="mt-4 space-y-3">
        {order.items.map((item, i) => (
          <div key={`${item.productId}-${i}`} className="flex gap-3">
            <SafeImage src={imageSrc(item.image_url)} alt={item.title} width="64" height="64"
              className="h-16 w-16 shrink-0 rounded-lg border border-[#E8D9C8] bg-white object-contain" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#292524]">{item.title}</p>
              <p className="text-xs text-[#78716C]">
                <TranslatedText text="By" /> {item.artisanName || 'CraftVision artisan'} · <TranslatedText text="Qty" /> {item.quantity} · {money(item.unitPrice)} <TranslatedText text="each" />
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5"><OrderStatus status={order.status} /></div>

      <p className="mt-4 text-xs text-[#78716C]">
        <TranslatedText text="Delivering to" />: {order.delivery.fullName}, {addressText(order.delivery)}
      </p>
      <p className="mt-1 text-xs text-[#78716C]">
        <TranslatedText text="Payment" />: <TranslatedText text={order.payment?.status === 'paid' ? 'Paid' : 'Pending'} />
      </p>
    </article>
  );
}
