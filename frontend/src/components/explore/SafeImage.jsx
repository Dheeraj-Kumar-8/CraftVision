import { useState } from 'react';
import { ImageIcon } from 'lucide-react';

// <img> with lazy loading, async decoding, fixed intrinsic box (no layout shift) and a
// graceful fallback when the file is missing or fails to load.
export default function SafeImage({ src, alt, className = '', eager = false, fallbackLabel = 'Image unavailable', ...rest }) {
  const [failedSrc, setFailedSrc] = useState(null); // remembers which src failed, so a new src retries

  if (!src || failedSrc === src) {
    return (
      <div role="img" aria-label={alt}
        className={`flex flex-col items-center justify-center gap-1 bg-[#E8D9C8]/50 text-[#78716C] ${className}`}>
        <ImageIcon size={28} aria-hidden="true" />
        <span className="text-xs">{fallbackLabel}</span>
      </div>
    );
  }
  return (
    <img
      src={src} alt={alt} className={className}
      loading={eager ? 'eager' : 'lazy'} decoding="async"
      onError={() => setFailedSrc(src)} {...rest}
    />
  );
}
