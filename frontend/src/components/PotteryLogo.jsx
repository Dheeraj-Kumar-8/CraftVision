// CraftVision pottery vessel mark: rim, shoulders, belly, glaze band and foot.
// Drawn with currentColor, so the parent sets the colour. Used by the login page and the portal navbars.
export default function PotteryLogo({ size = 40, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <ellipse cx="24" cy="42.5" rx="10" ry="1.6" fill="currentColor" opacity="0.25" />
      <path d="M17 13.5C17 17.5 16.2 19.2 13.6 21.8C10.6 24.8 10.2 29.5 11.2 33C12.2 36.6 14.4 39.5 18 39.5H30C33.6 39.5 35.8 36.6 36.8 33C37.8 29.5 37.4 24.8 34.4 21.8C31.8 19.2 31 17.5 31 13.5Z"
        fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <rect x="14.5" y="11.6" width="19" height="3.6" rx="1.8" fill="currentColor" />
      <path d="M11.4 27.2C15.2 29.4 19.4 29.4 24 27.2S32.8 25 36.6 27.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M16.2 21.5C14.9 23.2 14.3 25.2 14.4 27" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.55" />
    </svg>
  );
}
