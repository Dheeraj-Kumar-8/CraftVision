import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, ImageIcon, Lock, MapPin, X } from 'lucide-react';
import api from '../../api';
import { TranslatedText } from '../../LanguageContext';

// Reference images are private, so they are fetched with the auth token and shown from memory.
function useImageUrls(requestId, images) {
  const [urls, setUrls] = useState({});
  const key = images.map(i => i.id).join(',');
  useEffect(() => {
    let alive = true;
    const made = [];
    key.split(',').filter(Boolean).forEach(async (id) => {
      try {
        const { data } = await api.get(`/requests/${requestId}/images/${id}`, { responseType: 'blob' });
        if (!alive) return;
        const url = URL.createObjectURL(data);
        made.push(url);
        setUrls(u => ({ ...u, [id]: url }));
      } catch {
        if (alive) setUrls(u => ({ ...u, [id]: null }));
      }
    });
    return () => { alive = false; made.forEach(u => URL.revokeObjectURL(u)); };
  }, [requestId, key]);
  return urls;
}

const viewerBtn = 'absolute flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/30 focus-visible:outline-2 focus-visible:outline-white';

function Viewer({ sources, index, onIndex, onClose }) {
  const closeRef = useRef(null);
  const n = sources.length;
  useEffect(() => {
    const opener = document.activeElement;
    closeRef.current?.focus();
    return () => opener?.focus?.();
  }, []);
  const onKeyDown = (e) => {
    if (e.key === 'Escape') onClose();
    else if (e.key === 'ArrowLeft') onIndex((index - 1 + n) % n);
    else if (e.key === 'ArrowRight') onIndex((index + 1) % n);
    else if (e.key === 'Tab') {
      const nodes = [...e.currentTarget.querySelectorAll('button')];
      const at = nodes.indexOf(document.activeElement);
      e.preventDefault();
      nodes[(at + (e.shiftKey ? -1 : 1) + nodes.length) % nodes.length].focus();
    }
  };
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Reference image" onKeyDown={onKeyDown}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="cv-enter fixed inset-0 z-[80] flex items-center justify-center bg-black/90 p-4">
      <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className={`${viewerBtn} right-3 top-3`}><X size={22} /></button>
      <img src={sources[index]} alt={`Reference ${index + 1} of ${n}`} className="max-h-[85vh] max-w-full rounded-xl object-contain" />
      {n > 1 && <button type="button" aria-label="Previous image" onClick={() => onIndex((index - 1 + n) % n)} className={`${viewerBtn} left-3 top-1/2`}><ChevronLeft /></button>}
      {n > 1 && <button type="button" aria-label="Next image" onClick={() => onIndex((index + 1) % n)} className={`${viewerBtn} right-3 top-1/2`}><ChevronRight /></button>}
    </div>,
    document.body
  );
}

export function ReferenceImages({ requestId, images = [] }) {
  const urls = useImageUrls(requestId, images);
  const [open, setOpen] = useState(null);
  if (!images.length) return null;
  const sources = images.map(i => urls[i.id]).filter(Boolean);
  return (
    <div className="mt-3">
      <p className="mb-1.5 text-xs text-[#78716C]"><TranslatedText text="Reference images" /> ({images.length})</p>
      <div className="flex flex-wrap gap-2">
        {images.map((img, n) => urls[img.id] ? (
          <button key={img.id} type="button" onClick={() => setOpen(sources.indexOf(urls[img.id]))} aria-label={`Enlarge reference image ${n + 1}`}
            className="h-20 w-20 cursor-zoom-in overflow-hidden rounded-xl border border-[#E8D9C8] transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7C3F25]">
            <img src={urls[img.id]} alt={`Reference ${n + 1}`} className="h-full w-full object-cover" />
          </button>
        ) : (
          <div key={img.id} className="flex h-20 w-20 flex-col items-center justify-center rounded-xl border border-dashed border-[#D9C3AC] text-[10px] text-[#78716C]">
            <ImageIcon size={18} aria-hidden="true" />{urls[img.id] === null ? 'Unavailable' : 'Loading…'}
          </div>
        ))}
      </div>
      {open !== null && sources[open] && <Viewer sources={sources} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </div>
  );
}

export function DesignNotes({ notes }) {
  if (!notes) return null;
  return (
    <div className="mt-3 rounded-xl border border-[#E8D9C8] bg-[#FAF7F2] px-3 py-2">
      <p className="text-xs text-[#78716C]"><TranslatedText text="Custom Design Notes" /></p>
      <p className="whitespace-pre-wrap break-words text-sm text-[#292524]">{notes}</p>
    </div>
  );
}

export function ContactDetails({ contact, locked }) {
  if (locked) {
    return (
      <p className="mt-3 flex items-center gap-1.5 text-xs text-[#78716C]">
        <Lock size={13} aria-hidden="true" /> <TranslatedText text="Contact and delivery details are shown to the artisan who accepts this request." />
      </p>
    );
  }
  if (!contact?.phone) return null;
  const a = contact.address || {};
  return (
    <div className="mt-3 rounded-xl border border-[#E8D9C8] bg-white px-3 py-2 text-sm text-[#292524]">
      <p className="flex items-center gap-1.5 text-xs text-[#78716C]"><MapPin size={13} aria-hidden="true" /> <TranslatedText text="Contact and delivery" /></p>
      <p className="font-medium">{contact.fullName} · <a href={`tel:${contact.phone}`} className="text-[#7C3F25] underline">{contact.phone}</a></p>
      <p className="break-words text-xs text-[#57534E]">{[a.line1, a.line2, a.city, a.state, a.postalCode, a.country].filter(Boolean).join(', ')}</p>
    </div>
  );
}
