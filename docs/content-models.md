# Inventario de contenido editable

Contrato de Post-Cronos, versión 1, actualizado el 14 de diciembre de 2026. El admin es el Studio de
Sanity embebido en `/studio`; los tipos están en `src/sanity/schemas/` y los contratos runtime en
`src/content/schemas.ts`. Las claves y límites de este documento coinciden con esos esquemas.

Alcance del copy (decisión L3): se edita sólo copy editorial — headings, párrafos, citas, labels de
sección, CTA y textos alternativos. Labels de inputs, consentimiento, estados y errores quedan en
código.

## Convenciones

- **Tipos Sanity**: `siteSettings`, `homePage`, `project`, `escuadronaPage`, `newsletterPage`,
  `artist` (singletons); `room`, `teamMember`, `processPhoto`, `newsletterEdition` (colecciones).
- **IDs**: los singletons usan IDs fijos (`site-settings`, `home-page`, `project-post-cronos`,
  `escuadrona-page`, `newsletter-page`, `artist-hora-french`). Las colecciones usan IDs deterministas
  (`room-…`, `team-…`, `process-…`, `newsletter-…`). El proveedor deriva el `id` del contrato con
  `toDocumentId` a partir del `_id`.
- **Textos**: los obligatorios rechazan vacío y espacios; los límites están en caracteres.
- **Slugs**: minúsculas, números y guiones simples; unicidad por colección.
- **Orden**: `position` es un entero no negativo, ascendente, con empate resuelto por ID. En los
  créditos manda el orden del array.
- **Imágenes**: asset de Sanity con hotspot, servido desde `https://cdn.sanity.io`; las dimensiones se
  leen de `asset->metadata.dimensions`. Según el esquema, el `alt` puede ir dentro del campo imagen
  (`homePage.backgroundImage`, `homePage.helmetImage`, `homePage.teamImage` y el bloque `newsletterImage`) o como campo de
  contenido junto a la imagen (`project`, `room`, `teamMember`, `processPhoto`, `artist`, `homePage.teamImageAlt`,
  `escuadronaPage`, `newsletterPage.heroImageAlt`, `newsletterEdition.coverAlt`).

## Singletons

### `siteSettings` — Configuración compartida · ID `site-settings`

Campos: `title`* (100), `contactEmail`* (254, email), `instagramUrl` (https), `websiteUrl`* (https),
`footerCredit` (300), `processTitle`* (120), `processSubtitle` (300), `roomNumberLabel`* (40),
`teamSeoTitle`* (70), `newsletterSeoTitle`* (70), `teamSeoDescription`* (180),
`newsletterSeoDescription`* (180).

### `homePage` — Inicio · ID `home-page`

`title`* (100), `tagline`* (240), `projectIntro`* (1200), `journeyTitle`* (120), `journeyIntro`*
(500), `roomsCtaLabel`* (80), `teamTitle`* (120), `teamIntro`* (500), `teamCtaLabel`* (120),
`teamImage` (imagen), `teamImageAlt` (240),
`newsletterTitle`* (120), `newsletterIntro`* (400), `newsletterListTitle`* (120),
`newsletterCtaLabel`* (80), `contactTitle`* (160), `contactLede`* (600), `contactMailtoLabel`* (160),
`backgroundImage` (imagen con `alt` hasta 240), `helmetImage` (imagen con `alt` hasta 240),
`heroImageAlt`* (200), `seoTitle`* (70), `seoDescription`* (180).

`symbolUrl` y `wordmarkUrl` del contrato siguen opcionales y no tienen campo en Sanity: los símbolos de
marca se resuelven con los vectores del repositorio.

### `project` — Muestra · ID `project-post-cronos`

`title`* (120), `subtitle` (160, opcional; la sección «¿Qué es Postcronos?» lo muestra sólo cuando
tiene contenido), `description`* (2000), `venue` (160), `venueCaption`* (60), `dateLabel` (120),
`dateCaption`* (60), `visitInfo` (600), `quote` (240), `quoteSource` (120), `closingLine` (160),
`journeyImage` (imagen), `journeyImageAlt` (240), `sectionImage` (imagen), `sectionImageAlt` (240).

Julio de 2027 y Museo Evita Palacio Ferreyra están confirmados por el proyecto; no inventar horarios ni
direcciones en `visitInfo`.

### `escuadronaPage` — Página de La Escuadrona · ID `escuadrona-page`

`eyebrow`* (120), `heading`* (120), `intro`* (500), `artistRoleLabel`* (120), `teamGridTitle`* (160),
`creditsTitle`* (120), `backgroundImage` (imagen), `backgroundAlt` (240),
`credits`* (1 a 60 entradas, en orden editorial).

La bajada `teamGridLede` y el conteo «N personas» se quitaron de la página: el encabezado de la
grilla muestra solo `teamGridTitle`.

Cada crédito es `{ label*: 160, people*: string[] (1 a 20, cada uno hasta 200), note?: 300 }`. Los
créditos no son perfiles: no se convierten automáticamente en `teamMember`. El orden visible es el
orden del array; arrastrar las entradas en el Studio cambia el orden publicado.

### `newsletterPage` — Página del newsletter · ID `newsletter-page`

`heading`* (140), `intro`* (400), `note`* (400), `archiveTitle`* (80), `editionBackLabel`* (80),
`editionContinueLabel`* (80), `editionClosingNote`* (300), `editionManagePrompt`* (120),
`editionManageLabel`* (120).

Campos opcionales de portada y archivo, con fallback a los textos publicados actuales:

- `heroImage` (imagen) + `heroImageAlt` (240): fondo del hero; si la imagen falta se usa
  `/newsletter/cartas-desde-2060.webp` y si el alt falta queda vacío.
- `archiveCountTemplate` (80): plantilla del contador con el token `{count}`; por defecto
  `{count} ediciones públicas`.
- `archiveEmptyTitle` (80) y `archiveEmptyBody` (400): estado de archivo vacío; por defecto
  `Archivo vacío` y `Todavía no hay ediciones públicas. Cada edición aparece acá después de su envío por
  correo y de su liberación pública; mientras tanto no existe una URL que la exponga.`
- `editionReadLabel` (80): enlace de cada tarjeta de edición; por defecto `Leer edición`.

Los labels del formulario de suscripción y los mensajes de error/estado quedan en código.

### `artist` — Hora French · ID `artist-hora-french`

`name`* (100), `bio`* (1800), `image` (imagen), `imageAlt` (200), `websiteUrl` (https). Se consume en
`/escuadrona`; no duplicar la biografía en `teamMember`.

## Colecciones

### `room` — Salas

`title`* (100), `slug`* (slug, 120), `summary`* (600), `image` (imagen), `imageAlt` (240),
`position`* (entero ≥ 0).

Campos opcionales de configuración de la sala:

- `number` (12): número visible de la sala (por ejemplo `01`); si falta o está en blanco se usa el
  orden editorial con dos dígitos (`01`, `02`, `03`…), prefijado por `siteSettings.roomNumberLabel`.
- `processTitle` (120), `processSubtitle` (300) y `processEmptyMessage` (300): copy de la sección
  Proceso de la sala; si faltan se usan `siteSettings.processTitle`, `siteSettings.processSubtitle` y
  el mensaje por defecto `La selección de fotografías todavía está siendo aprobada.`.

Tres entradas iniciales: La distopía, La utopía y La tienda de los deseos. Cada sala se publica en
`/salas/<slug>` además de aparecer en el inicio. Las dimensiones de la imagen se resuelven desde el
asset. La sección Proceso de `/salas/<slug>` muestra las `processPhoto` de la sala en un grid con
revelado al hover/focus y lightbox en diálogo; sin fotos muestra el encabezado y el mensaje vacío.

### `teamMember` — Escuadrona

`name`* (100), `role`* (160), `statement`* (700), `image` (fotografía), `imageAlt` (200),
`cardRatio`* (`portrait` | `square`; `landscape` queda aceptado como legado y se dibuja cuadrado), `websiteUrl` (https), `socialUrl` (https),
`featured`* (boolean), `position`* (entero ≥ 0).

Una tarjeta abierta a la vez; los enlaces del reverso no disparan otro giro. Un integrante sin retrato
no inventa imagen: la tarjeta usa su estado sin fotografía. Solo existen dos tamaños de tarjeta
(`portrait` 3:4 y `square` 1:1); el Studio ofrece solo esas dos opciones y cualquier documento
viejo con `landscape` se dibuja como cuadrado (ver `src/components/team/card-ratio.ts`).

### `processPhoto` — Galería del proceso

`title`* (120), `image`* (imagen obligatoria), `imageAlt`* (240), `caption` (300), `credit`* (160),
`room` (referencia opcional a `room`), `position`* (entero ≥ 0).

`room` reemplaza al viejo `roomSlug`: la proyección del proveedor resuelve `room->slug.current` como
`roomSlug` del contrato. Una foto sin sala pertenece a la galería general de `/escuadrona`; con sala,
también aparece en el grid de proceso de `/salas/<slug>`. La colección puede estar vacía: la galería
de `/escuadrona` y el grid de cada sala muestran su estado aprobado de «sin fotografías».

En `/escuadrona` la galería se muestra como carrusel Flex infinito: el componente
`FlexCarousel` de React Bits vendorizado en `src/components/gallery/flex-carousel.tsx` (dependencia
`ogl`), con los parámetros de referencia `gap` 30, `lensWidth` 0.96, `lensHeight` 1.24, `bend` 0.55 y
`cardHeight` 0.61 sobre el preset `liquid`. Sin WebGL2 la sección cae a una grilla simple de fotos.
Los diez seeds actuales son una selección provisoria de
front-end con crédito provisorio, a reemplazar desde el CMS.

### `newsletterEdition` — Ediciones

`title`* (140), `slug`* (slug, 120), `excerpt`* (400), `cover` (imagen), `coverAlt` (240, obligatorio
si hay portada), `releasedAt` (datetime), `sendRequestedAt` (datetime, sólo lo escribe la acción
**Enviar edición**), `sentAt` (datetime, lo sella el envío; no se edita a mano), `seoTitle`* (70),
`seoDescription`* (180), `body`* (1 a 120 nodos Portable Text).

`body` admite bloques de texto con estilos `normal`, `h2`, `h3` y listas `bullet`/`number`, nodos de
imagen `newsletterImage` con `alt`* (240), `caption` (300) y `credit` opcional (160), y galerías
`newsletterGallery` con `columns`* (`2` o `3`) e `images`* (2 a 9 fotos ordenadas, cada una con
`alt`* (240), `caption` opcional (300) y `credit` opcional (160)). La galería se muestra como grilla de 2 o 3
columnas con una sola línea de epígrafes y créditos (los créditos repetidos aparecen una vez); en el
correo se arma con una tabla y en la versión de texto con una línea `[Galería: …]`. La imagen única
sigue siendo de ancho completo. El proveedor proyecta Portable Text a la unión validada de bloques
del sitio (`paragraph | heading | quote | list | image | gallery`), agrupando ítems consecutivos en
una lista y resolviendo cada imagen a URL y dimensiones del asset.

Frontera de liberación: una edición es pública sólo si tiene `sentAt` y `releasedAt`, el envío no es
posterior a la liberación y `releasedAt` ya pasó. Sin esos datos, o con fecha futura, nunca aparece en
el archivo, la lectura, el sitemap, metadata ni una URL directa.

## Datos operativos privados

Suscriptores, consentimientos, tokens de baja, envíos, rebotes y consultas del formulario no son
contenido editorial. Viven en Supabase (`newsletter_subscribers`, RLS cerrado, sin políticas públicas)
y en el servidor; nunca en Sanity. Una cuenta de suscriptor no concede membresía editorial.

## Contenido inicial pendiente

- Originales separados del hero y versiones optimizadas para móvil (hoy resueltos con assets locales).
- Nómina definitiva, retratos con derechos de imagen, roles y statements aprobados.
- Selección definitiva de fotografías del proceso, textos alternativos y créditos (hoy hay diez fotos
  provisorias con crédito provisorio).
- Textos finales de muestra, salas y Hora French.
- Ediciones de newsletter adicionales y decisión de envío general o secuencia individual.
- Confirmación de fecha, sede, contacto, dominio y redes.

No usar testimonios, perfiles o fechas inventados como contenido de producción.
