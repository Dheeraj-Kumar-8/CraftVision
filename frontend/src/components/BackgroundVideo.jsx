import { useEffect, useRef, useState } from 'react';

const WIDE = '(min-width: 1024px)';

/**
 * Decorative, muted, looping background video with a poster image behind it. It plays
 * continuously and has no on-screen control; it only pauses while the browser tab is hidden.
 *  - default: fixed behind the whole page
 *  - contained: fills its (positioned) parent, e.g. the login branding panel
 */
export default function BackgroundVideo({ src, poster, overlayClassName = 'bg-[#2a1810]/40', contained = false }) {
  const videoRef = useRef(null);
  const [failed, setFailed] = useState(false);
  // In contained mode the parent is hidden on small screens; don't load a video nobody can see.
  const [visible, setVisible] = useState(() => !contained || window.matchMedia(WIDE).matches);

  useEffect(() => {
    if (!contained) return undefined;
    const mq = window.matchMedia(WIDE);
    const onChange = () => setVisible(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [contained]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;
    video.muted = true; // React does not reliably set the attribute; autoplay requires it
    const sync = () => {
      if (document.hidden) video.pause();
      else video.play().catch(() => {}); // autoplay blocked: the poster stays
    };
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, [visible, failed]);

  const position = contained ? 'absolute' : 'fixed';
  return (
    <div className={`${position} inset-0 ${contained ? '' : '-z-10'} overflow-hidden pointer-events-none bg-[#3a241a]`} aria-hidden="true">
      <img src={poster} alt="" className="absolute inset-0 h-full w-full object-cover" />
      {visible && !failed && (
        <video ref={videoRef} src={src} poster={poster} muted loop autoPlay playsInline preload="auto" tabIndex={-1}
          disablePictureInPicture onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover" />
      )}
      <div className={`absolute inset-0 ${overlayClassName}`} />
    </div>
  );
}
