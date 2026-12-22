# Pack de marca — Museo Evita / Palacio Ferreyra (PC-01 / S2)

Pack derivado del bitmap original del cliente, extraído en `tmp/evita-source.png`
(741 × 744 px, PNG RGBA opaco, tinta negra sobre fondo gris claro `L=227`, tinta
`L≈2`). No se redibujó la ilustración ni se usó IA generativa: la máscara de
tinta se obtuvo píxel a píxel del original (contorno cuadrado, tipografía y
fachada se conservan sin recortes).

## Variantes

| Archivo | Formato | Dimensiones | Uso |
|---|---|---|---|
| `public/brand/museo-evita-negro.png` | PNG RGBA transparente, tinta `#000000` | 741 × 744 | Negro original, fondos claros |
| `public/brand/museo-evita-negro.svg` | SVG autocontenido (PNG base64 embebido) | 741 × 744 (`viewBox 0 0 741 744`) | Negro original, contenedor "SVG" fiel al píxel |
| `public/brand/museo-evita-blanco.png` | PNG RGBA transparente, tinta `#FFFFFF` | 741 × 744 | Fondos oscuros |
| `public/brand/museo-evita-blanco.svg` | SVG autocontenido (PNG base64 embebido) | 741 × 744 (`viewBox 0 0 741 744`) | Blanco, contenedor "SVG" fiel al píxel |
| `public/brand/museo-evita-chrome.png` | PNG RGBA transparente, degradado metálico vertical | 741 × 744 | Hero y aplicaciones de marca sobre fondo oscuro |
| `public/brand/museo-evita-ivory.png` | PNG RGBA transparente, tinta `#F0EDE2` | 741 × 744 | Monocromático de marca para footer |
| `public/brand/museo-evita-email.png` | PNG RGBA transparente, tinta `#000000`, remuestreo 2× | 1482 × 1488 | Footer de correos (nítido a ~120 px de ancho) |

Nomenclatura kebab-case alineada con el pack existente (`cabustra-negro`,
`hora-french-negro`, `handcode-horizontal-ivory`, etc.).

## Generación

Todo se produce con `scripts/build-brand-pack.mjs` (Node puro, sólo `node:zlib`,
sin dependencias nuevas):

```bash
node scripts/build-brand-pack.mjs
```

1. **Decodificación PNG propia**: parseo de chunks `IHDR/PLTE/tRNS/IDAT/IEND`,
   inflate con `zlib`, soporte de los 5 filtros PNG (None, Sub, Up, Average,
   Paeth) y normalización a RGBA.
2. **Máscara de tinta**: `alpha = clamp((bg − L) / (bg − ink))`, con `bg = 227`
   (luminancia modal del fondo) e `ink = 2` (mínimo). Conserva bordes
   antialiasados y deja opaca la tinta sólida; el fondo queda con alfa 0.
   La luminancia usa `0.299R + 0.587G + 0.114B`.
3. **Colorización**: se conserva la máscara alfa y se pinta RGB plano por
   variante (negro, blanco, ivory `#F0EDE2`, chrome).
   - Ivory: `globals.css` no define `--color-ivory`; el tono marfil del pack de
     marca es `#F0EDE2`, usado por `public/brand/handcode-horizontal-ivory.svg`
     (footer). Se adopta ese hex.
   - Chrome: degradado vertical con paradas `#F7F8FA` arriba, banda gris media
     (`#A0A6AE` / `#C0C5CB`) y base más oscura (`#8B9198` → `#6E747C`), legible
     sobre fondos oscuros.
4. **PNG propio**: escritura de `IHDR` (RGBA 8 bits), `IDAT` con deflate nivel 9
   y filtro adaptativo por fila, `IEND` y CRC32 calculado a mano.
5. **SVG contenedor**: `<svg width viewBox="0 0 741 744">` con
   `<image href="data:image/png;base64,…">` embebido; fiel al píxel.
6. **Email 2×**: remuestreo bicúbico Catmull-Rom de la máscara alfa (1482 ×
   1488), tinta negra; sin pérdida de texto ni marco.
7. **Chequeo de fidelidad** dentro del script: compara la máscara alfa generada
   contra la del original y el compuesto negro-sobre-blanco contra el original
   normalizado a blanco.

## Resultado del chequeo de fidelidad

Salida de `node scripts/build-brand-pack.mjs` (exit 0):

- `negro`, `blanco`, `chrome`, `ivory`: error de máscara `mean|Δ| = 0.0000/255`,
  `RMSE = 0.0000`, `max|Δ| = 0`; máscara (`α>127`) sin píxeles discrepantes;
  cobertura `106734 px` idéntica en origen y variante. Compuesto negro sobre
  blanco vs. original normalizado: `mean|Δ| = 0.4438`, `max = 2.6`, `0/551304`
  píxeles con desvío > 4 niveles.
- `email` (2× reducido por caja a 1× para comparar): `mean|Δ| = 1.1428/255`,
  `max|Δ| = 27.25`, `744 px` de discrepancia en máscara umbral (bordes de alto
  contraste por el remuestreo suave), compuesto `mean|Δ| = 1.1984`.
- Alfa: 376 790 px transparentes (68,35 %), 34 765 px de tinta sólida,
  139 749 px antialiasados.
- Verificación visual con el visor de imágenes sobre cada PNG: marco cuadrado,
  leyendas ("MUSEO SUPERIOR DE BELLAS ARTES EVITA", "PALACIO FERREYRA /
  CÓRDOBA"), tipografía y fachada legibles; fondo transparente correcto
  (esquina RGBA con alfa 0); sin recortes.

## Pendientes

- **Vector oficial del cliente**: los `.svg` de negro y blanco son contenedores
  fieles al píxel (PNG embebido), no un vector escalable real. Un SVG vectorial
  verdadero requiere el archivo oficial del Museo Evita; hasta entonces el pack
  queda pendiente de producción en ese punto.
- **Chrome SVG**: no se genera porque el acabado metálico es un degradado raster
  y no puede reproducirse con fidelidad como vector sin el original oficial.
- **Monocromático SVG**: esta unidad sólo autorizó `museo-evita-ivory.png`; el
  contenedor SVG de la variante ivory queda para cuando se apruebe la superficie.
- **Integración**: el uso en hero (S3), footer (S12) y correos (S10) pertenece a
  otras unidades.
