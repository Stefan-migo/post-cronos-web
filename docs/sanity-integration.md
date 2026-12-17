# Sanity como CMS de Post-Cronos

El admin es el **Sanity Studio embebido** en este mismo repositorio, servido en `/studio` bajo el
mismo dominio del sitio. No hay un panel editorial propio ni una segunda base de contenido: Sanity es
la única fuente editable en producción; los seeds locales (`CONTENT_SOURCE=local`) quedan para
desarrollo y tests y nunca son un fallback silencioso.

## Qué se edita y dónde

El Studio está armado en `src/sanity/structure.ts` con singletons de ID fijo y listas de colecciones.
Los esquemas viven en `src/sanity/schemas/`.

| Documento Sanity | Dónde se ve | Qué edita |
| --- | --- | --- |
| `siteSettings` (singleton `site-settings`) | Global / pie / SEO | Nombre del sitio, contacto, redes, crédito del pie, títulos y descripciones SEO, título/subtítulo de Proceso y etiqueta de número de sala |
| `homePage` (singleton `home-page`) | `/` | Todo el copy del inicio: hero, proyecto, recorrido, salas, Escuadrona, newsletter y contacto; imágenes de fondo y casco |
| `project` (singleton `project-post-cronos`) | `/` y páginas de sala | Subtítulo opcional, descripción, sede, fecha, cita, remate, imágenes del recorrido y de la sección con sus textos alternativos |
| `escuadronaPage` (singleton `escuadrona-page`) | `/escuadrona` | Antetítulo, título, intro, grilla, créditos ordenados, imagen de fondo y su alt |
| `newsletterPage` (singleton `newsletter-page`) | `/newsletter` y edición | Títulos, intro, nota de confirmación, imagen principal y su alt, plantilla del contador, copy del archivo vacío, labels de la edición y enlace «Leer edición» |
| `artist` (singleton `artist-hora-french`) | `/escuadrona` | Nombre, biografía, imagen, alt y sitio web de Hora French |
| `room` (colección) | `/` y `/salas/[slug]` | Título, slug, resumen, imagen con alt, posición, número de sala y copy de la sección Proceso |
| `teamMember` (colección) | `/escuadrona` | Nombre, rol, declaración, retrato, alt, proporción, enlaces, destacado y orden |
| `processPhoto` (colección) | `/escuadrona` y `/salas/[slug]` | Título, imagen, alt, epígrafe, crédito, sala opcional y orden |
| `newsletterEdition` (colección) | `/newsletter/[edicion]` y envío | Título, slug, resumen, portada con alt, cuerpo Portable Text, `releasedAt`, SEO y sellos de envío |

### Organización del sidebar «Contenido»

El sidebar del Studio agrupa las entradas por ruta de página para que sea evidente qué sección se está
editando:

- `Landing page · /`: lista anidada con `Secciones de la landing` (`homePage`) y
  `¿Qué es Postcronos?` (`project`).
- `Salas · /salas`: lista de salas ordenada por `position`; cada entrada muestra el título de la sala
y la ruta `/salas/<slug>` como subtítulo.
- `La Escuadrona · /escuadrona`: lista anidada con `Página de La Escuadrona · /escuadrona`
  (`escuadronaPage`), `Artista: Hora French` (`artist`), `Equipo` (`teamMember`) y
  `Fotos del proceso` (`processPhoto`).
- `Newsletter · /newsletter`: lista anidada con `Página del newsletter · /newsletter`
  (`newsletterPage`) y `Ediciones del newsletter` (`newsletterEdition`).
- `Configuración del sitio` (`siteSettings`).

Los formularios de singleton están divididos en pestañas por sección (etiquetas en español, mismas
claves de campo): `homePage` → `Hero`, `Recorrido`, `Escuadrona`, `Newsletter`, `Contacto`, `SEO`;
`project` → `Textos`, `Cita`, `Fecha y sede`, `Recorrido`; `room` → `Portada`, `Proceso`, `Orden`;
`escuadronaPage` → `Portada`, `Artista`, `Equipo`, `Créditos`; `newsletterPage` → `Portada`,
`Archivo`, `Edición`; `siteSettings` → `General`, `Contacto y redes`, `Sección Proceso`, `SEO`,
`Pie de página`.

Cada sala edita su propio número visible y el copy de su sección Proceso; las páginas `/salas/<slug>`
muestran las fotos de la sala en un grid con revelado al hover/focus y lightbox en diálogo (La
Escuadrona conserva su carrusel). La página `/newsletter` edita portada, imagen principal con su alt y
el copy del archivo vacío/contador desde `newsletterPage`; los campos vacíos usan los fallbacks
actuales.

Alcance del copy (decisión L3): se edita **sólo copy editorial** — headings, párrafos, citas, labels
de sección, CTA y textos alternativos. Los labels de inputs, el consentimiento, los estados y los
mensajes de error viven en el código. Los suscriptores, consentimientos y bajas viven en Supabase,
nunca en Sanity.

## Entorno

Copiá `env.example` a `.env.local` y completá:

| Variable | Obligatoria | Para qué |
| --- | --- | --- |
| `CONTENT_SOURCE` | siempre | `local` o `sanity`. En un build de producción sin valor el sitio falla; no elige solo. |
| `NEXT_PUBLIC_SANITY_PROJECT_ID` | `sanity` / Studio | ID del proyecto de Sanity. |
| `NEXT_PUBLIC_SANITY_DATASET` | `sanity` / Studio | Nombre del dataset (por ejemplo `production`). |
| `NEXT_PUBLIC_SANITY_API_VERSION` | no | Versión de API; por defecto `2026-12-01`. |
| `SANITY_API_READ_TOKEN` | no | Sólo para datasets privados; se usa en el servidor. |
| `SANITY_API_WRITE_TOKEN` | `seed:sanity` y envío | Token de escritura, sólo servidor. Nunca se expone al navegador. |
| `SANITY_REVALIDATE_SECRET` | webhook | Secreto compartido del webhook de publicación. |
| `SANITY_REVALIDATE_SECONDS` | no | Ventana de caché de lecturas; por defecto `300`. |
| `NEXT_PUBLIC_SITE_URL` | recomendado | Origen canónico y origen de las llamadas del Studio. |
| `CRON_SECRET` | cron | Secreto que protege `/api/cron/newsletter`; Vercel Cron lo envía como `Authorization: Bearer`. |

Si `CONTENT_SOURCE=sanity` y falta el proyecto o el dataset, el proveedor lanza un error de
configuración; no cae a `local`.

## Acceso de editores: `/studio`

1. El Studio se sirve en `https://<dominio>/studio` (en desarrollo, `http://localhost:3000/studio`).
2. Cada editor inicia sesión con su cuenta de Sanity; no hay login propio ni secreto en el navegador.
3. Los permisos se administran desde el proyecto de Sanity (miembros y roles). Un lector del sitio no
   obtiene permisos editoriales por suscribirse.

### CORS del proyecto Sanity

En `sanity.io/manage` → proyecto → **API** → **CORS origins**, agregá el origen del sitio:

- `https://www.postcronos.com` (y el dominio de staging si existe), con credenciales permitidas para
  que el Studio pueda leer y escribir con la sesión del editor.
- `http://localhost:3000` para desarrollo local.

Sin el origen del sitio en la lista, el Studio embebido no puede autenticarse ni guardar.

## Publicación y revalidación

Las lecturas de contenido usan `fetch` de Next con una ventana positiva
(`SANITY_REVALIDATE_SECONDS`, 300 s por defecto) y el tag de caché `sanity`. Las páginas además
declaran `revalidate = 300`.

Para que publicar en Sanity refresque el sitio sin rebuild:

1. En Sanity: **API → Webhooks → Create webhook**, URL `https://<dominio>/api/revalidate/sanity`,
   dataset `production`, trigger *Create / Update / Delete*.
2. En el campo **Secret** del webhook, pegá el mismo valor que `SANITY_REVALIDATE_SECRET`. Sanity
   firma cada envío con HMAC-SHA256 y lo manda en el header `sanity-webhook-signature`
   (`t=<ms>,v1=<firma>`); el endpoint verifica esa firma.
3. Llamadas manuales o scripts pueden usar en su lugar el header `x-revalidate-secret`.
4. El endpoint responde `503 not_configured` si falta el secreto, `401 unauthorized` si la firma o
   el header no coinciden y `200 { "revalidated": true, "tag": "sanity" }` cuando invalida el tag.

Un fallo del CMS o un documento inválido produce un error visible (`ContentUnavailableError` /
`ContentContractError`); el sitio nunca muestra seeds viejos como si fueran contenido publicado.

## Cargar los seeds: `npm run seed:sanity`

El runner lee `.env` y `.env.local` de la raíz del repo (gana `.env.local`; las variables ya
exportadas en el entorno mandan sobre los archivos), así que alcanza con tener las credenciales
escritas en `.env.local`:

```bash
npm run seed:sanity
```

- Requiere `NEXT_PUBLIC_SANITY_PROJECT_ID`, `NEXT_PUBLIC_SANITY_DATASET` y
  `SANITY_API_WRITE_TOKEN`; `NEXT_PUBLIC_SANITY_API_VERSION` toma `2026-12-01` por defecto.
- Si falta alguna variable imprime un mensaje claro en stderr, sale con código 1 y no escribe nada.
  El token nunca se imprime.
- Es idempotente: usa `createOrReplace` con IDs deterministas (`site-settings`, `home-page`,
  `project-post-cronos`, `escuadrona-page`, `newsletter-page`, `artist-hora-french`; colecciones
  `room-…`, `team-…`, `process-…`, `newsletter-…`).
- Las imágenes con ruta relativa bajo `public/` se suben una vez por ejecución con
  `assets.upload("image", …)` conservando el nombre de archivo y se referencian como
  `{ _type: "image", asset: { _type: "reference", _ref } }`. Las URLs `https://` remotas se omiten y
  se informan; ninguna imagen se inventa y lxs integrantes sin retrato quedan sin imagen.
- El seed mapea también los campos nuevos: `project.subtitle`, `room.number`,
  `room.processTitle`/`processSubtitle`/`processEmptyMessage`, y en `newsletterPage` la imagen
  principal, la plantilla del contador, el copy del archivo vacío y `editionReadLabel`. Los campos
  opcionales sin valor en los seeds se omiten (por ejemplo `heroImageAlt` vacío) para que aplique el
  fallback.
- Las ediciones de newsletter se cargan con su slug, `releasedAt`/`sentAt` y cuerpo Portable Text
  (párrafo → `normal`, heading → `h2`, cita → `blockquote`, lista → viñetas). Los bloques de imagen
  del seed se omiten con un aviso (los seeds actuales no traen imágenes de cuerpo).
- Al terminar imprime un resumen con conteos por tipo, assets subidos y URLs remotas omitidas, y sale
  con código 0.
- `scripts/seed-sanity.mjs` es un runner mínimo que empaqueta `scripts/seed-sanity.ts` con esbuild
  usando el `tsconfig.json` del repo para resolver los alias `@/`.

## Imágenes y CDN

Los assets de Sanity se sirven desde `https://cdn.sanity.io/images/<projectId>/<dataset>/…`. El
proveedor resuelve cada URL con `asset->url` y las dimensiones con `asset->metadata.dimensions`.
`next.config.ts` declara ese origen en `images.remotePatterns` (lista blanca) y los componentes usan
`next/image` con ancho y alto explícitos para evitar saltos de layout. El alt de cada imagen sigue el
esquema de su documento: en `homePage` y `newsletterEdition` (bloque `newsletterImage`) va dentro del
campo de imagen; en `project`, `room`, `teamMember`, `processPhoto`, `artist`, `escuadronaPage` y
`newsletterPage` (`heroImageAlt`) es un campo de contenido junto a la imagen.

## Envío de ediciones del newsletter

1. En el Studio, el editor abre una `newsletterEdition` publicada y elige la acción **Enviar edición**.
   La acción escribe `sendRequestedAt` con la sesión autenticada de Sanity: escribir en Sanity es la
   autorización. No hay ningún secreto en el navegador.
2. La acción llama a `POST /api/newsletter/send` con el slug de la edición.
3. El servidor relee la edición con `SANITY_API_WRITE_TOKEN`, verifica `sendRequestedAt` y reclama
   `sentAt` de forma atómica con `setIfMissing` + `ifRevisionID` (un conflicto de revisión se reintenta
   una vez). Si `sentAt` ya existe, responde `already_sent` y no manda nada: prevención de duplicados.
4. Sólo después de reclamar `sentAt` envía con Resend a los suscriptores **confirmados** de Supabase
   (`listConfirmed()`), firmando cada enlace de baja con `NEWSLETTER_TOKEN_SECRET`.
5. El portón público (`src/content/newsletter-release.ts`) sigue ocultando toda edición sin `sentAt` y
   `releasedAt` o con `releasedAt` futuro del archivo, la página, el sitemap y la API.

Los suscriptores y consentimientos permanecen en Supabase (`newsletter_subscribers`, RLS cerrado, sin
políticas públicas). Sanity no guarda datos personales ni tiene control de acceso por fila.

Cada edición sale con los headers `List-Unsubscribe` y `List-Unsubscribe-Post: List-Unsubscribe=One-Click`
(RFC 8058). El enlace apunta a `/api/newsletter/unsubscribe?token=...` y esa ruta acepta el `POST` que
hacen los clientes de correo, además del `GET` con redirección para enlaces manuales.

## Envío programado de ediciones (cron)

El editor puede dejar la edición **como borrador** y programar su salida sin depender de un plan pago de
Sanity:

1. En el borrador cargá **Fecha de liberación** (`releasedAt`) y **Fecha de envío programada**
   (`sendAt`). `releasedAt` tiene que ser igual o posterior a `sendAt`.
2. Ejecutá la acción **«Programar edición»** del Studio. Sella `sendRequestedAt` con la sesión del
   editor (escribir en Sanity sigue siendo la autorización). **No hace falta publicar** el documento.
3. Vercel Cron llama a `GET /api/cron/newsletter` con `Authorization: Bearer $CRON_SECRET`.
   En el plan Hobby de Vercel el cron corre una vez por día (`0 12 * * *` en `vercel.json`); en Pro se
   puede cambiar a cada 15 minutos.
4. El endpoint busca borradores con `sendAt <= ahora` y `sendRequestedAt`, valida los campos
   obligatorios (la Actions API de Sanity no corre las validaciones del Studio) y los publica con
   `sanity.action.document.publish` + `ifDraftRevisionId`. Después busca ediciones publicadas vencidas
   y llama a `sendEdition`, que reclama `sentAt` de forma atómica y envía por Resend.
5. Antes de enviar, si `releasedAt` falta o ya pasó, se ajusta a la hora del envío: el portón público
   exige `sentAt <= releasedAt` y un cron demorado no debe dejar la edición oculta para siempre.
6. Para cancelar antes del envío, la acción **«Cancelar programación»** borra `sendRequestedAt` (la
   fecha se conserva). Si el envío falla a mitad de camino, `sentAt` queda reclamado y el cron no
   reenvía.

La acción manual **«Enviar edición»** sigue funcionando sobre una edición publicada. El cron soporta los
dos caminos: publica borradores vencidos y envía ediciones publicadas vencidas.

**Límite de Vercel Cron**: en el plan Hobby Vercel solo acepta cron una vez por día (una expresión más
frecuente hace fallar el deploy). Con `0 12 * * *`, un envío programado para otra hora se ejecuta en la
próxima corrida diaria; para precisión de minutos hace falta Pro o un disparador externo (GitHub Actions,
Cloudflare Worker) que llame al mismo endpoint con el mismo bearer.
