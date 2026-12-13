import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X, ZoomIn } from 'lucide-react';
import SafeImage from './SafeImage';

const SWIPE_PX = 40;

// Horizontal swipe detection for touch screens.
function useSwipe(onPrev, onNext) {
  const start = useRef(null);
  return {
    onTouchStart: (e) => { start.current = e.touches[0].clientX; },
    onTouchEnd: (e) => {
      if (start.current == null) return;
      const dx = e.changedTouches[0].clientX - start.current;
      start.current = null;
      if (Math.abs(dx) > SWIPE_PX) (dx > 0 ? onPrev : onNext)();
    },
  };
}

const altFor = (item, i, n) => `${item.name} — photo ${i + 1} of ${n}`;

function NavButton({ dir, onClick, className = '' }) {
  const Icon = dir === 'prev' ? ChevronLeft : ChevronRight;
  return (
    <button type="button" onClick={onClick} aria-label={dir === 'prev' ? 'Previous image' : 'Next image'}
      className={`absolute top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-[#292524] shadow transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7C3F25] ${dir === 'prev' ? 'left-2' : 'right-2'} ${className}`}>
      <Icon size={22} aria-hidden="true" />
    </button>
  );
}

// Fullscreen inspection view: click / tap the image to toggle zoom, move the pointer to pan.
function Lightbox({ item, index, onIndex, onClose }) {
  const n = item.images.length;
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState('50% 50%');
  const prev = () => { setZoom(false); onIndex((index - 1 + n) % n); };
  const next = () => { setZoom(false); onIndex((index + 1) % n); };
  const swipe = useSwipe(() => !zoom && n > 1 && prev(), () => !zoom && n > 1 && next());

  const track = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90" role="dialog" aria-modal="true"
      aria-label={`${item.name} — enlarged photo`} data-lightbox {...swipe}>
      <button type="button" onClick={onClose} aria-label="Close enlarged image" data-autofocus
        className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-white">
        <X size={22} aria-hidden="true" />
      </button>
      <div className="absolute left-3 top-4 z-10 rounded-full bg-white/15 px-3 py-1 text-sm font-medium text-white" aria-live="polite">
        {index + 1}/{n}
      </div>
      <div className="max-h-[85vh] max-w-[92vw] overflow-hidden rounded-xl"
        onMouseMove={zoom ? track : undefined}>
        <button type="button" onClick={(e) => { track(e); setZoom(z => !z); }}
          aria-label={zoom ? 'Zoom out' : 'Zoom in'}
          className={`block ${zoom ? 'cursor-zoom-out' : 'cursor-zoom-in'}`}>
          <SafeImage src={item.images[index]} alt={altFor(item, index, n)} eager
            style={{ transform: zoom ? 'scale(2.5)' : 'scale(1)', transformOrigin: origin }}
            className="block h-[min(85vh,92vw,640px)] w-[min(85vh,92vw,640px)] bg-[#E8D9C8] object-contain transition-transform duration-200 motion-reduce:transition-none" />
        </button>
      </div>
      {n > 1 && <NavButton dir="prev" onClick={prev} className="!left-3" />}
      {n > 1 && <NavButton dir="next" onClick={next} className="!right-3" />}
    </div>
  );
}

export default function PotteryGallery({ item, index, onIndex, lightbox, onLightbox }) {
  const n = item.images.length;
  const prev = () => onIndex((index - 1 + n) % n);
  const next = () => onIndex((index + 1) % n);
  const swipe = useSwipe(() => n > 1 && prev(), () => n > 1 && next());

  // Warm the browser cache for the neighbouring photos so switching feels instant.
  useEffect(() => {
    [index + 1, index - 1].forEach(i => {
      const src = item.images[(i + n) % n];
      if (src) { const im = new Image(); im.src = src; }
    });
  }, [index, item, n]);

  return (
    <div>
      <div className="relative aspect-square w-full touch-pan-y overflow-hidden rounded-2xl bg-[#F3EBDF] border border-[#E8D9C8]" {...swipe}>
        <button type="button" onClick={() => onLightbox(true)} aria-label="Enlarge image"
          className="group absolute inset-0 cursor-zoom-in focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#7C3F25]">
          <SafeImage src={item.images[index]} alt={altFor(item, index, n)} eager
            width="180" height="180" className="h-full w-full object-cover" />
          <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-[#292524]/80 px-2.5 py-1 text-xs font-medium text-white">
            <ZoomIn size={12} aria-hidden="true" /> Enlarge
          </span>
        </button>
        {n > 1 && <NavButton dir="prev" onClick={prev} />}
        {n > 1 && <NavButton dir="next" onClick={next} />}
        <span className="absolute left-2 top-2 rounded-full bg-[#292524]/80 px-2.5 py-1 text-xs font-medium text-white" aria-live="polite">
          {index + 1}/{n}
        </span>
      </div>

      {n > 1 && (
        <ul className="mt-3 grid grid-cols-5 gap-2" aria-label="Choose photo">
          {item.images.map((src, i) => (
            <li key={src}>
              <button type="button" onClick={() => onIndex(i)} aria-label={`Show photo ${i + 1} of ${n}`}
                aria-current={i === index ? 'true' : undefined}
                className={`block aspect-square w-full overflow-hidden rounded-lg border-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7C3F25] ${i === index ? 'border-[#B85C38]' : 'border-transparent opacity-75 hover:opacity-100'}`}>
                <SafeImage src={src} alt="" width="90" height="90" className="h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {lightbox && <Lightbox item={item} index={index} onIndex={onIndex} onClose={() => onLightbox(false)} />}
    </div>
  );
}
