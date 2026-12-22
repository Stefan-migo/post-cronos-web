# Matriz QA — Modificaciones del cliente (PC-01 … PC-09, PC-07B, PC-08B)

Registro de verificación de la matriz QA-01 a QA-30 de `docs/informe-modificaciones-post-cronos.md` §16.

## Entorno y alcance de la verificación

- Fecha: 2026-12-22. Rama `feat/post-cronos-client-changes` sobre `main` (`8dfb2dd`).
- Calidad automatizada: `npx tsc --noEmit` → exit 0; `npx vitest run` → **245/245** tests en 29 archivos; `npm run verify` (typecheck + test + build Next 16.5.1) → exit 0; `npm run check:launch` → 6/7 (único fallo: `placeholderIds()` no vacío en `src/content/seeds/provenance.ts`, condición preexistente).
- Verificación en vivo: build de producción servido con `next start -p 3210`, navegado con la herramienta `browser` de Gentle Shell a **1280×800**. El contenido servido proviene de **Sanity de producción** (ediciones con imágenes `cdn.sanity.io`, sitio con `contacto@postcronos.com`); no se modificó ningún dato de producción ni se enviaron correos.
- Limitación del entorno: la herramienta de navegador no permite fijar el ancho de viewport, por lo que los anchos 375, 390, 768, 1024, 1440 y 1920 px y el escritorio de poca altura quedan **pendientes de captura** en un dispositivo o DevTools. La respuesta responsive se diseñó con clases de Tailwind y se cubrió estructuralmente.

## Estados

- **Verificado en vivo** — comprobado en el build de producción con el navegador de la app.
- **Cubierto por pruebas** — comportamiento fijado con tests unitarios/de render; sin datos de producción para captura o sin envío real autorizado.
- **Pendiente editorial** — requiere editar contenido en Sanity (no se alteran datos de producción).
- **Pendiente externo** — requiere DNS, proveedor de correo, bandejas reales o dispositivo.

## Matriz

| ID | Estado | Evidencia |
|---|---|---|
| QA-01 | Verificado en vivo + pruebas | `tests/unit/brand/logotype.test.ts` compara el componente contra el SVG maestro: 42/42 formas, mismo orden y geometría. En vivo el hero rinde 1 `polyline` y 2 `rect`. |
| QA-02 | Cubierto por pruebas | Las tres formas recuperadas llevan `class="pc-glyph"` con `--i` secuencial, por lo que participan de la ola hover/focus (`.pc-logotype:hover .pc-glyph`). El SVG sigue `focusable="false"`: el `:focus-visible` del CSS era inerte antes y sigue igual. Sin captura de hover. |
| QA-03 | Verificado en vivo | Captura 1280×800: logotipo centrado, casco abajo a la izquierda, tres marcas abajo a la derecha enlazadas con `target="_blank" rel="noopener noreferrer"` y nombres accesibles: Cabustra → `https://cabustra.com/`, Hora French → `https://horafrench.com/`, Museo Evita Palacio Ferreyra → `https://cultura.cba.gov.ar/museo-superior-de-bellas-artes-evita-palacio-ferreyra/`. Altura del sello del museo ajustada a `h-14 md:h-24` por peso visual. |
| QA-04 | Verificado en vivo + pruebas | Enlace accesible `Ir a la presentación` con `href="#muestra"`; ocultamiento al desplazar y `prefers-reduced-motion` en `scroll-cue.tsx`/`globals.css`; `tests/unit/site/hero.test.ts` fija destino y nombre. |
| QA-05 | Verificado en vivo | `#muestra` mide 801 px en viewport de 800 (min-h-svh), con `flex items-center`; sin capas `sticky` (0) y fondo acotado a la sección. |
| QA-06 | Cubierto por pruebas | Crecimiento natural con `min-h-svh` y sin alturas fijas ni offsets por texto; guardas de campos vacíos en `tests/unit/site/landing-copy.test.ts`. No se cargó texto extenso en Sanity. |
| QA-07 | Verificado en vivo | El recorrido es la sección `#recorrido`, hermanada y con `bg-void` propio; encabezado "El recorrido" visible (1420 px de alto en vivo). |
| QA-08 | Parcial | Título compacto `Suscribite a nuestro newsletter` con `size="compact"` en landing y en `/newsletter` (verificado en vivo en ambas); descripción nueva visible en ambas. La medición exacta de las dos líneas equilibradas queda pendiente de captura por ancho. |
| QA-09 | Parcial | En vivo: 16 tarjetas en grilla (3 columnas, filas alineadas), botones con etiqueta «Abrir presentación de …», sin texto «Descubrir», sin `figcaption`, degradado a sangre (`.scrim`). Tarjeta sin reverso cuando no hay statement ni enlaces: cubierta por `tests/unit/team/visible-team.test.ts`; hoy producción conserva statements. |
| QA-10 | Verificado en vivo + pruebas | Footer sin sponsors en producción: franja ausente (solo grupo superior y barra inferior), Handcode enlazado a `https://handcode.handcode-site.workers.dev/` con `target="_blank"`, colaboradores Cabustra / Hora French / Museo Evita agrupados a la izquierda junto al copyright, sin «Un futuro posible para Córdoba.». Cero/uno/varios sponsors: `tests/unit/site/footer.test.ts`; sin sponsors cargados en Sanity para captura. |
| QA-11 | Pendiente editorial | Código: antetítulo opcional; en producción se ve «Ficha técnica» como eyebrow y se ocultará y recentrará al borrarlo en Studio (no se editó Sanity). |
| QA-12 | Pendiente editorial | El contrato admite statement vacío y la tarjeta pasa a solo frente; producción aún muestra «Statement pendiente de aprobación.» (dato de Sanity, 16 fichas). |
| QA-13 | Cubierto por pruebas + pendiente editorial | `clearableText` devuelve `""` sin fallback; `tests/unit/content/schemas.test.ts` y `tests/unit/site/landing-copy.test.ts` fijan la ocultación sin reponer seeds. En producción, la `note` de `/newsletter` sigue siendo la cadena vieja de doble confirmación (actualizar en Sanity, ver guía editorial). |
| QA-14 | Pendiente editorial | Orden por `position` y lectura por filas implementados (`tests/unit/team/visible-team.test.ts`, `tests/unit/site/landing-copy.test.ts`); falta probar un cambio de orden real en Studio. |
| QA-15 | Verificado en vivo + pruebas | Grilla 3 columnas con tops de fila iguales (1835/1835/1835, 2231/2231/2231): orden DOM = orden visual; Hora French no aparece en tarjetas (16 de 17 fichas) y sí en la presentación destacada. |
| QA-16 | Verificado en vivo | `/salas/utopia` y `/salas/la-distopia`: 0 fotos de proceso en producción → sin carrusel ni mensaje de construcción ni pie de foto; solo el título «Proceso». `resolveRoomProcessView` y `ProcessGrid` fijados en `tests/unit/site/rooms.test.ts` y `room-process-render.test.ts`. |
| QA-17 | Cubierto por pruebas | `tests/unit/site/room-process-render.test.ts`: una foto renderiza la imagen sin botones «Imagen anterior/siguiente». Sin fotos por sala en producción. |
| QA-18 | Cubierto por pruebas | `room-process-render.test.ts`: 2+ fotos con región `aria-roledescription="carrusel"`, botones anterior/siguiente y ambos alts; teclado y swipe en `room-process-carousel.tsx`, sin autoplay; aislamiento por `roomSlug` en `PROCESS_PHOTOS_QUERY`. Falta carga real de fotos en Sanity para captura. |
| QA-19 | Cubierto por pruebas + pendiente editorial | Footer y sección de contacto consumen `settings.instagramUrl` con icono y enlace externo accesible; en producción el campo no existe → no se renderiza (verificado en vivo, sin hueco). `tests/unit/site/footer.test.ts`. Cambio en Sanity pendiente. |
| QA-20 | Cubierto por pruebas + pendiente editorial | `siteSettings.subscribeSuccessMessage` editable; fallback al mensaje S9 cuando falta (`resolveSubscribeSuccessMessage`), verificado en `tests/unit/site/newsletter-copy.test.ts`. |
| QA-21 | Cubierto por pruebas | `tests/unit/newsletter/backend.test.ts`: alta válida escribe `confirmed` con consentimiento, versión `2026-01`, fecha y fuente, y envía una bienvenida. No se ejecutó en vivo para no alterar producción ni enviar correos. |
| QA-22 | Cubierto por pruebas | Backend y ruta: sin consentimiento o email inválido no escribe ni envía y devuelve el error. |
| QA-23 | Cubierto por pruebas | `tests/unit/newsletter/backend.test.ts`: un solo `welcomeEmail` con clave de idempotencia estable; el formulario muestra la tarjeta de éxito «Suscripción confirmada» sin redirección a gestión. |
| QA-24 | Cubierto por pruebas | Claim atómico en Supabase (insertar/actualizar condicional) y clave de idempotencia: solicitudes repetidas o concurrentes producen un alta y una bienvenida. |
| QA-25 | Cubierto por pruebas | Rutas de baja GET/POST (RFC 8058) y `unsubscribeWithToken` preservadas; `tests/unit/newsletter/unsubscribe-route.test.ts` y `backend.test.ts`. |
| QA-26 | Cubierto por pruebas | `unsubscribed` se reactiva solo con nueva solicitud explícita; `bounced`/`complained` no se reactivan ni reciben correo. |
| QA-27 | Cubierto por pruebas | `confirmSubscription` con tokens históricos sigue confirmando (`pending` → `confirmed`) sin activación masiva; `/suscripcion` muestra el resultado del enlace de confirmación sin abrir el formulario. |
| QA-28 | Pendiente externo | Sin envío real ni bandeja: cabecera/pie con URLs absolutas, dimensiones y `alt`, marca de Museo Evita sobre tesela clara en pie oscuro. Verificación en Gmail/Outlook y modo oscuro pendiente de envío autorizado. |
| QA-29 | Cubierto por pruebas | `tests/unit/newsletter/send-edition.test.ts` y `email-brand.test.ts`: edición con un único botón «Ir a la web» a la home, enlaces de gestión y baja en el pie, y cabeceras `List-Unsubscribe` / `List-Unsubscribe-Post` intactas. |
| QA-30 | Verificado en vivo + pruebas | Ausentes en HTML/texto plano/preheader según `email-brand.test.ts`: «Cartas desde 2060», «Córdoba · Argentina», «Un futuro posible para Córdoba», «Edición · Newsletter», «Leer en línea», «Leela en el navegador». En la landing en vivo tampoco aparecen «Cartas desde 2060» ni el tagline. |

## Hallazgos de la verificación en vivo

1. El contenido servido es el de **Sanity de producción**: `newsletterPage.note` todavía dice «La suscripción se confirma por correo. Hasta que confirmes el enlace, no recibís ninguna edición…», incoherente con el alta directa. Texto nuevo listo en la guía editorial.
2. `escuadronaPage.eyebrow` en producción es «Ficha técnica» y los statements de las 16 fichas dicen «Statement pendiente de aprobación.»: ambos son datos editoriales; el código ya los admite vacíos.
3. `siteSettings.instagramUrl`, `subscribeSuccessMessage` y `sponsors` aún no existen en el documento de producción (se muestran ausentes o con el mensaje por defecto).
4. Hay una edición publicada «#2 Test Hello World» en producción: revisar antes de difundir el archivo.
5. Las salas todavía no tienen fotos de proceso cargadas (0 fotos), por lo que el carrusel 2+ solo está cubierto por pruebas de render.

## Pruebas ejecutadas

- `npx tsc --noEmit` → 0
- `npx vitest run` → 245/245 (29 archivos)
- `npm run verify` → 0 (typecheck + test + build)
- `npm run check:launch` → 1 fallo: placeholders preexistentes en `src/content/seeds/provenance.ts`
- `node scripts/build-brand-pack.mjs` → fidelidad del pack Museo Evita: máscara alpha idéntica al original (0 px de diferencia); email 2× con Δ medio 1,14/255.

## Capturas tomadas en la app (1280×800)

- Landing, hero: logotipo centrado, casco, tres colaboradores con enlaces, flecha de scroll.
- `/salas/la-distopia`: cabecera de sala sobre fondo propio.
- No se pudieron guardar archivos PNG desde la herramienta de navegador de la app; las capturas quedaron en la sesión de Gentle Shell y no como recursos del repositorio.
