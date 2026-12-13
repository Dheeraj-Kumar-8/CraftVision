import { Check, XCircle } from 'lucide-react';
import { TranslatedText } from '../../LanguageContext';

export const ORDER_STEPS = ['Placed', 'Confirmed', 'Packed', 'Shipped', 'Delivered'];

// Step tracker for one order. A cancelled order shows a single cancelled state instead.
export default function OrderStatus({ status }) {
  if (status === 'Cancelled') {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
        <XCircle size={16} aria-hidden="true" /> <TranslatedText text="Order cancelled" />
      </div>
    );
  }

  const current = ORDER_STEPS.indexOf(status);
  return (
    <ol className="flex w-full items-start" aria-label={`Order status: ${status}`}>
      {ORDER_STEPS.map((step, i) => {
        const done = i <= current;
        const lineBefore = i === 0 ? 'invisible' : i <= current ? 'bg-[#B85C38]' : 'bg-[#E8D9C8]';
        const lineAfter = i === ORDER_STEPS.length - 1 ? 'invisible' : i < current ? 'bg-[#B85C38]' : 'bg-[#E8D9C8]';
        return (
          <li key={step} className="flex min-w-0 flex-1 flex-col items-center">
            <div className="flex w-full items-center">
              <span className={`h-px flex-1 ${lineBefore}`} />
              <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                done ? 'bg-[#B85C38] text-white' : 'bg-[#F3EBDF] text-[#78716C]'}`}>
                {done ? <Check size={12} aria-hidden="true" /> : i + 1}
              </span>
              <span className={`h-px flex-1 ${lineAfter}`} />
            </div>
            <span className={`mt-1.5 text-center text-[11px] font-medium ${done ? 'text-[#292524]' : 'text-[#78716C]'}`}>
              <TranslatedText text={step} />
            </span>
          </li>
        );
      })}
    </ol>
  );
}
