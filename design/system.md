# Post-Cronos — sistema de diseño

Sincronizado desde el código del proyecto. Fuentes leídas: `src/app/(site)/globals.css`,
`src/app/(site)/layout.tsx`, `src/lib/newsletter/tokens.ts`.

## Colores

| Token | Valor | Uso | Fuente |
| --- | --- | --- | --- |
| `--color-void` | `#04050a` | Fondo base del sitio y de los correos | `src/app/(site)/globals.css` |
| `--color-night` | `#080a12` | Fondo del pie de página y bloques oscuros | `src/app/(site)/globals.css` |
| `--color-dust` | `#10131d` | Superficie de tarjetas y celdas | `src/app/(site)/globals.css` |
| `--color-line` | `#232735` | Hairlines y bordes (por defecto en `*`) | `src/app/(site)/globals.css` |
| `--color-starlight` | `#f3f5fa` | Texto principal | `src/app/(site)/globals.css` |
| `--color-muted` | `#98a1b1` | Texto secundario y cuerpo (`prose-pc`) | `src/app/(site)/globals.css` |
| `--color-ember` | `#f0dcb2` | Acento, foco y selección | `src/app/(site)/globals.css` |
| `--color-dystopia` | `#8e7cc3` | Sala La Distopía | `src/app/(site)/globals.css` |
| `--color-solar` | `#7fd1ae` | Sala La Utopía | `src/app/(site)/globals.css` |
| `--color-desire` | `#e4a45b` | Sala La Tienda de los Deseos | `src/app/(site)/globals.css` |
| `--color-warning` | `#e8b06a` | Avisos | `src/app/(site)/globals.css` |

## Tipografía

- Familias: `--font-display` y `--font-sans` = `"sol-pro", "Sol Pro", ui-sans-serif, system-ui, sans-serif`
  (`src/app/(site)/globals.css`). Sol Pro se carga con Adobe Fonts / Typekit en `src/app/(site)/layout.tsx`.
- `--tracking-meta`: `0.22em` (`src/app/(site)/globals.css`) — se usa en `.eyebrow`.
- `h1..h4`: weight 700, `text-transform: uppercase`, `line-height: 1.02`, `letter-spacing: -0.01em`.
- `.eyebrow`: `0.6875rem`, weight 500, tracking `0.22em`, uppercase, color muted.
- `.display-xl`: `clamp(3.2rem, 13vw, 11rem)`; `.display-lg`: `clamp(2.4rem, 6.5vw, 4.75rem)`;
  `.display-md`: `clamp(1.9rem, 4vw, 3rem)`; `.prose-pc`: `1.0625rem` / `1.75` / muted, máx. `42rem`.

## Espaciado y layout

- `.container-pc`: `max-width: 78rem`, `margin-inline: auto`, `padding-inline: 1.25rem`
  (≥ 48rem: `2.5rem`; ≥ 90rem: `3.5rem`) (`src/app/(site)/globals.css`).
- `--site-header-height`: `4rem` (`src/app/(site)/globals.css`).
- Correos: columna de 600 px, padding lateral de 32 px.

## Radio

- Sin tokens de radio propios en `globals.css`; el layout usa utilidades Tailwind puntuales
  (`rounded-full` en el skip link). Propuesta para correos: recto (0 px), coherente con la estética editorial.

## Sombras

- No hay tokens ni declaraciones de sombra en `globals.css`.

## Movimiento

- `pc-twinkle` (7 s por defecto), `pc-drift-slow` (42 s), `pc-drift-slower` (68 s), `pc-bob` (13 s),
  `pc-beam-breathe` (9 s), todas `ease-in-out infinite` y anuladas con `prefers-reduced-motion: reduce`
  (`src/app/(site)/globals.css`). En correos no se usa movimiento.

## Componentes

- `.eyebrow`, `.display-*`, `.prose-pc`, `.hairline`, `.link-underline` (`src/app/(site)/globals.css`).
- Lockup de marca: símbolo (`PostCronosSymbol`) + logotipo (`PostCronosLogotype`) en el pie
  (`src/components/layout/site-footer.tsx`), más logos de aliados Hora French y Cabustra.
- Logo de tokens del newsletter (HMAC): sin relación visual (`src/lib/newsletter/tokens.ts`).
