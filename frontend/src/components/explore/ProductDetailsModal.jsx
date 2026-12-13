import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, X } from 'lucide-react';
import { TranslatedText, useT } from '../../LanguageContext';
import { formatPrice } from '../../data/potteryCatalogue';
import PotteryGallery from './PotteryGallery';

const FOCUSABLE = 'a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])';

function Detail({ label, children }) {
  if (!children || (Array.isArray(children) && !children.length)) return null;
  return (
    <div>
      <dt className="text-xs text-[#78716C]"><TranslatedText text={label} /></dt>
      <dd className="text-sm font-medium text-[#292524]">{children}</dd>
    </div>
  );
}

export default function ProductDetailsModal({ item, onClose, onCustomize, onBuy }) {
  const [index, setIndex] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const dialogRef = useRef(null);
  const n = item.images.length;
  const tClose = useT('Close');
  const tCustomize = useT('Customize this design');
  const tBuy = useT('Buy now');
  const price = item.isLive ? (item.budget ? `₹${item.budget}` : null) : formatPrice(item);
  const canBuy = item.isLive && item.priceInr > 0;

  // Lock page scroll and restore focus to the opener when the dialog closes.
  useEffect(() => {
    const opener = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.querySelector('[data-autofocus]')?.focus();
    return () => {
      document.body.style.overflow = prevOverflow;
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, []);

  const onKeyDown = useCallback((e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      if (lightbox) setLightbox(false); else onClose();
    } else if (e.key === 'ArrowLeft' && n > 1) {
      setIndex(i => (i - 1 + n) % n);
    } else if (e.key === 'ArrowRight' && n > 1) {
      setIndex(i => (i + 1) % n);
    } else if (e.key === 'Tab') {
      // Keep keyboard focus inside the topmost dialog.
      const root = dialogRef.current?.querySelector('[data-lightbox]') || dialogRef.current;
      const nodes = [...root.querySelectorAll(FOCUSABLE)].filter(el => el.offsetParent !== null || el === document.activeElement);
      if (!nodes.length) return;
      const first = nodes[0], last = nodes[nodes.length - 1];
      if (e.shiftKey && (document.activeElement === first || !root.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || !root.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
    }
  }, [lightbox, n, onClose]);

  return createPortal(
    <div ref={dialogRef} onKeyDown={onKeyDown}
      className="fixed inset-0 z-[60] flex items-end justify-center bg-[#292524]/60 sm:items-center sm:p-6"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby="pottery-modal-title"
        className="cv-enter relative flex max-h-[94vh] w-full max-w-4xl flex-col overflow-y-auto rounded-t-3xl bg-[#FAF7F2] shadow-xl sm:rounded-3xl">
        <button type="button" onClick={onClose} aria-label={tClose} data-autofocus
          className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#292524] border border-[#E8D9C8] hover:bg-[#F3EBDF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7C3F25]">
          <X size={20} aria-hidden="true" />
        </button>

        <div className="grid gap-6 p-4 pt-14 sm:p-6 sm:pt-6 md:grid-cols-2">
          <PotteryGallery item={item} index={index} onIndex={setIndex} lightbox={lightbox} onLightbox={setLightbox} />

          <div className="flex min-w-0 flex-col md:pr-10">
            <span className="w-fit rounded-full border border-[#E8D9C8] bg-white px-2.5 py-0.5 text-xs font-semibold text-[#7C3F25]">
              <TranslatedText text={item.category} />
            </span>
            <h2 id="pottery-modal-title" className="mt-2 text-2xl font-bold leading-tight text-[#292524]">
              <TranslatedText text={item.name} />
            </h2>
            {item.description && (
              <p className="mt-2 text-sm leading-relaxed text-[#57534E]"><TranslatedText text={item.description} /></p>
            )}

            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
              <Detail label="Type"><TranslatedText text={item.productType} /></Detail>
              <Detail label="Material"><TranslatedText text={item.material} /></Detail>
              <Detail label="Style">{item.style && <TranslatedText text={item.style} />}</Detail>
              <Detail label="Colour">{item.colour}</Detail>
              <Detail label="Patterns">{item.patterns?.join(', ')}</Detail>
            </dl>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {item.tags.map(t => (
                <span key={t} className="rounded-full border border-[#E8D9C8] bg-white px-2.5 py-0.5 text-xs text-[#57534E]">{t}</span>
              ))}
            </div>

            <div className="mt-5 rounded-xl border border-[#E8D9C8] bg-white p-3">
              <p className="text-xs text-[#78716C]"><TranslatedText text="Price" /></p>
              <p className="text-base font-bold text-[#292524]">{price ?? <TranslatedText text="Request Quote" />}</p>
              {!price && (
                <p className="mt-0.5 text-xs text-[#78716C]">
                  <TranslatedText text="Pricing is confirmed by our artisans after you submit a customization request." />
                </p>
              )}
            </div>

            {item.inferred && n > 1 && (
              <p className="mt-3 text-xs text-[#78716C]">
                <TranslatedText text="The photos show different design variations of this style, not rotating views of one piece. Details are inferred from the photos." />
              </p>
            )}

            <div className="mt-5 flex flex-col gap-2 md:mt-auto">
              {canBuy && (
                <button type="button" onClick={() => onBuy(item)}
                  className="cv-btn cv-btn-primary w-full !min-h-11">
                  {tBuy} · ₹{Number(item.priceInr).toLocaleString('en-IN')}
                </button>
              )}
              <button type="button" onClick={() => onCustomize(item)}
                className={`inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7C3F25] ${
                  canBuy
                    ? 'border border-[#E8D9C8] bg-white text-[#292524] hover:bg-[#F3EBDF]'
                    : 'bg-[#B85C38] text-white hover:bg-[#7C3F25]'}`}>
                {tCustomize} <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
