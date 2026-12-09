/**
 * PROVISIONAL helmet layer — not final artwork.
 *
 * The repository has no standalone helmet image, and no helmet asset with an
 * alpha channel: every appearance of the helmet is baked into the opaque
 * `docs/IDENTIDAD-.../ENCABEZADO FB` composites, together with the star field,
 * the symbol and the wordmark. Cutting it out of a 1.56 MB composite would look
 * worse than this drawing and would still not be the original.
 *
 * So this is a deliberate line-art stand-in that preserves the composition the
 * dossier asks for (helmet, visor, warm light leaving the visor), drawn from
 * the same palette. It is:
 *   - labelled `data-provisional="helmet"` in the DOM,
 *   - reported by `npm run check:launch` as a launch blocker,
 *   - replaced by an editorial asset as soon as `home.helmetUrl` exists.
 *
 * Do not describe it as final artwork anywhere.
 */
export function ProvisionalHelmet({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 300 340"
      className={className}
      data-provisional="helmet"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="pc-helmet-shell" x1="0.2" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#1a1f2b" />
          <stop offset="55%" stopColor="#0b0e16" />
          <stop offset="100%" stopColor="#04050a" />
        </linearGradient>
        <radialGradient id="pc-helmet-visor" cx="40%" cy="34%" r="78%">
          <stop offset="0%" stopColor="#fdf3dd" stopOpacity="0.78" />
          <stop offset="38%" stopColor="#f0dcb2" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#c9a86a" stopOpacity="0.04" />
        </radialGradient>
        <radialGradient id="pc-helmet-spill" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#f7e8c6" stopOpacity="0.26" />
          <stop offset="55%" stopColor="#f0dcb2" stopOpacity="0.07" />
          <stop offset="100%" stopColor="#f0dcb2" stopOpacity="0" />
        </radialGradient>
        <filter id="pc-helmet-soft" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>

      {/* light spilled around the visor */}
      <circle cx="150" cy="176" r="132" fill="url(#pc-helmet-spill)" />

      {/* shell */}
      <path
        d="M150 24c-59 0-97 43-97 101 0 57 12 102 28 131 10 19 30 30 69 30s59-11 69-30c16-29 28-74 28-131C247 67 209 24 150 24Z"
        fill="url(#pc-helmet-shell)"
        stroke="#f3f5fa"
        strokeOpacity="0.55"
        strokeWidth="1.6"
      />
      {/* side seams, so the shell reads as a helmet and not an egg */}
      <path d="M62 148c-4 44 4 84 16 112" fill="none" stroke="#f3f5fa" strokeOpacity="0.16" strokeWidth="1.2" />
      <path d="M238 148c4 44-4 84-16 112" fill="none" stroke="#f3f5fa" strokeOpacity="0.16" strokeWidth="1.2" />

      {/* neck ring */}
      <path
        d="M74 250c16 16 44 24 76 24s60-8 76-24"
        fill="none"
        stroke="#f3f5fa"
        strokeOpacity="0.28"
        strokeWidth="1.2"
      />
      <path
        d="M84 268c14 12 38 18 66 18s52-6 66-18"
        fill="none"
        stroke="#f3f5fa"
        strokeOpacity="0.16"
        strokeWidth="1.2"
      />

      {/* visor */}
      <rect
        x="88"
        y="132"
        width="124"
        height="88"
        rx="44"
        fill="url(#pc-helmet-visor)"
        stroke="#f3f5fa"
        strokeOpacity="0.62"
        strokeWidth="1.6"
      />
      <rect
        x="88"
        y="132"
        width="124"
        height="88"
        rx="44"
        fill="none"
        stroke="#f0dcb2"
        strokeOpacity="0.28"
        strokeWidth="5"
        filter="url(#pc-helmet-soft)"
      />

      {/* reflections */}
      <path
        d="M112 158c12-11 30-14 44-11"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.5"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M184 200c-7 8-17 12-27 13"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.18"
        strokeWidth="1.8"
        strokeLinecap="round"
      />

      {/* vents */}
      <path d="M126 296h48" stroke="#f3f5fa" strokeOpacity="0.18" strokeWidth="2" strokeLinecap="round" />
      <path d="M134 306h32" stroke="#f3f5fa" strokeOpacity="0.12" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
