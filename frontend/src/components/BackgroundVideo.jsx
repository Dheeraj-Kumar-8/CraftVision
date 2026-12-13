import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';

const PREF_KEY = 'cv-background-video-paused';
const WIDE = '(min-width: 1024px)';

// Don't download video for people who asked for less motion or less data.
const prefersStill = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
  navigator.connection?.saveData === true ||
  /(^|-)2g$/.test(navigator.connection?.effectiveType || '');

/**
 * Decorative, muted, looping background video with a poster fallback and a pause/play button.
 *  - default: fixed behind the whole page
 *  - contained: fills its (positioned) parent, e.g. the login branding panel
 */
export default function BackgroundVideo({ src, poster, overlayClassName = 'bg-[#2a1810]/40', contained = false }) {
  const videoRef = useRef(null);
  const [paused, setPaused] = useState(() => {
    const saved = localStorage.getItem(PREF_KEY);
    return saved === null ? prefersStill() : saved === 'true';
  });
  // The file is only requested once playback has been wanted at least once.
  const [wanted, setWanted] = useState(() => !paused);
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
      if (paused || document.hidden) video.pause();
      else video.play().catch(() => {}); // autoplay blocked: the poster stays
    };
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, [paused, wanted, visible, failed]);

  const toggle = () => {
    const next = !paused;
    localStorage.setItem(PREF_KEY, String(next));
    setPaused(next);
    if (!next) setWanted(true);
  };

  const position = contained ? 'absolute' : 'fixed';
  const label = paused ? 'Play background video' : 'Pause background video';
  return (
    <>
      <div className={`${position} inset-0 ${contained ? '' : '-z-10'} overflow-hidden pointer-events-none bg-[#3a241a]`} aria-hidden="true">
        <img src={poster} alt="" className="absolute inset-0 h-full w-full object-cover" />
        {wanted && visible && !failed && (
          <video ref={videoRef} src={src} poster={poster} muted loop playsInline preload="auto" tabIndex={-1}
            disablePictureInPicture onError={() => setFailed(true)}
            className="absolute inset-0 h-full w-full object-cover" />
        )}
        <div className={`absolute inset-0 ${overlayClassName}`} />
      </div>
      {!failed && (
        <button type="button" onClick={toggle} aria-label={label} title={label}
          className={`${position} bottom-4 left-4 z-30 flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-[#292524]/70 text-white transition-colors hover:bg-[#292524] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white`}>
          {paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
        </button>
      )}
    </>
  );
}
