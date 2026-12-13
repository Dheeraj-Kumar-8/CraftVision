import { useEffect, useRef, useState } from 'react';
import { ImagePlus, RefreshCw, Trash2, Upload } from 'lucide-react';
import { TranslatedText, useT } from '../../LanguageContext';

const MAX_FILES = 5;
const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// Rejects renamed non-images before they are ever uploaded (the server checks the bytes too).
const decodes = (url) => new Promise((resolve) => {
  const img = new Image();
  img.onload = () => resolve(true);
  img.onerror = () => resolve(false);
  img.src = url;
});

const iconBtn = 'flex h-9 items-center justify-center focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#7C3F25]';

/** `items` is [{ id, file, url }]; the parent owns it so it can be submitted and cleared. */
export default function ReferenceUpload({ items, onChange, progress }) {
  const inputRef = useRef(null);
  const replaceId = useRef(null);
  const latest = useRef(items);
  const [dragging, setDragging] = useState(false);
  const [messages, setMessages] = useState([]);
  const tReplace = useT('Replace');
  const tRemove = useT('Remove');

  useEffect(() => { latest.current = items; }, [items]);
  // Free preview memory when the form is left.
  useEffect(() => () => latest.current.forEach(i => URL.revokeObjectURL(i.url)), []);

  const add = async (fileList) => {
    const target = replaceId.current;
    replaceId.current = null;
    const problems = [];
    const accepted = [];
    for (const file of Array.from(fileList)) {
      if (!TYPES.includes(file.type)) { problems.push(`${file.name}: only JPEG, PNG or WebP images are allowed`); continue; }
      if (file.size > MAX_BYTES) { problems.push(`${file.name}: larger than 5 MB`); continue; }
      const url = URL.createObjectURL(file);
      if (!(await decodes(url))) { URL.revokeObjectURL(url); problems.push(`${file.name}: not a readable image`); continue; }
      accepted.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, file, url });
    }
    let next = latest.current;
    if (target && accepted.length) {
      const old = next.find(i => i.id === target);
      if (old) URL.revokeObjectURL(old.url);
      next = next.map(i => (i.id === target ? accepted[0] : i));
      accepted.slice(1).forEach(a => URL.revokeObjectURL(a.url));
    } else if (accepted.length) {
      const room = MAX_FILES - next.length;
      if (accepted.length > room) problems.push(`Only ${MAX_FILES} reference images are allowed`);
      accepted.slice(room).forEach(a => URL.revokeObjectURL(a.url));
      next = [...next, ...accepted.slice(0, room)];
    }
    latest.current = next;
    setMessages(problems);
    onChange(next);
  };

  const browse = (id = null) => { replaceId.current = id; inputRef.current?.click(); };
  const remove = (item) => { URL.revokeObjectURL(item.url); setMessages([]); onChange(items.filter(i => i.id !== item.id)); };
  const full = items.length >= MAX_FILES;

  return (
    <fieldset className="min-w-0">
      <legend className="cv-label">
        <TranslatedText text="Upload Reference Images" /> <span className="font-normal text-[#78716C]">(<TranslatedText text="optional" />)</span>
      </legend>
      <p className="mb-2 text-xs text-[#78716C]">
        <TranslatedText text="Have a pottery design in mind? Upload reference images to help our artisans understand your requirements." />
      </p>
      <div
        onDragOver={(e) => { e.preventDefault(); if (!full) setDragging(true); }}
        onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false); }}
        onDrop={(e) => { e.preventDefault(); setDragging(false); if (!full) add(e.dataTransfer.files); }}
        className={`flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-colors ${dragging ? 'border-[#B85C38] bg-[#F3EBDF]' : 'border-[#D9C3AC] bg-white'}`}>
        <ImagePlus size={26} className="text-[#B85C38]" aria-hidden="true" />
        <p className="text-sm font-medium text-[#292524]"><TranslatedText text="Drag and drop images here" /></p>
        <p className="text-xs text-[#78716C]">JPEG, PNG, WebP · <TranslatedText text="up to 5 MB each" /></p>
        <button type="button" onClick={() => browse()} disabled={full} className="cv-btn cv-btn-primary !min-h-10 !text-xs">
          <Upload size={14} aria-hidden="true" /> <TranslatedText text="Browse Files" />
        </button>
        <input ref={inputRef} type="file" multiple accept={TYPES.join(',')} className="hidden"
          onChange={(e) => { if (e.target.files.length) add(e.target.files); e.target.value = ''; }} />
      </div>

      <p className="mt-2 text-xs font-semibold text-[#7C3F25]" role="status">
        {items.length} <TranslatedText text="of" /> {MAX_FILES} <TranslatedText text="reference images added" />
      </p>
      {messages.length > 0 && (
        <ul className="mt-1 space-y-0.5" role="alert">{messages.map(m => <li key={m} className="cv-error">{m}</li>)}</ul>
      )}

      {items.length > 0 && (
        <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
          {items.map((item, n) => (
            <li key={item.id} className="cv-enter overflow-hidden rounded-xl border border-[#E8D9C8] bg-white">
              <img src={item.url} alt={`Reference ${n + 1}: ${item.file.name}`} className="aspect-square w-full object-cover" />
              <div className="grid grid-cols-2 divide-x divide-[#E8D9C8] border-t border-[#E8D9C8]">
                <button type="button" onClick={() => browse(item.id)} aria-label={`${tReplace} ${item.file.name}`} title={tReplace} className={`${iconBtn} text-[#57534E] hover:bg-[#F3EBDF]`}><RefreshCw size={14} /></button>
                <button type="button" onClick={() => remove(item)} aria-label={`${tRemove} ${item.file.name}`} title={tRemove} className={`${iconBtn} text-red-700 hover:bg-red-50`}><Trash2 size={14} /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {progress !== null && items.length > 0 && (
        <div className="mt-3" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Upload progress">
          <div className="h-2 overflow-hidden rounded-full bg-[#E8D9C8]"><div className="h-2 bg-[#B85C38] transition-[width]" style={{ width: `${progress}%` }} /></div>
          <p className="mt-1 text-xs text-[#78716C]"><TranslatedText text="Uploading" /> {progress}%</p>
        </div>
      )}
    </fieldset>
  );
}
