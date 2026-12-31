/**
 * The logo: a route climbing from one point to the next. Plain shapes and fixed
 * colours, because the browser tab icon is rendered from this same drawing
 * (scripts/render-brand-icon.tsx).
 */
export default function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="bola-mark" x1="0" y1="32" x2="32" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#1D4ED8" />
          <stop offset="1" stopColor="#22B8E6" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="url(#bola-mark)" />
      <path d="M8.5 23h6.5v-7h6v-7" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="8.5" cy="23" r="3" fill="#fff" />
      <circle cx="21" cy="9" r="4" fill="#fff" />
    </svg>
  );
}
