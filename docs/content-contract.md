# Contrato de consumo de contenido

Post-Cronos consume el mismo formato validado desde el proveedor local (`local`) o desde Sanity
(`sanity`). `src/content/schemas.ts` (Zod) es la única descripción del formato editorial: ningún
documento llega a un componente sin pasar por esa validación.

## Frontera del sitio

```text
src/content/
  schemas.ts              # Contratos Zod y validación runtime
  types.ts                # Tipos derivados, ContentProvider y errores tipados
  newsletter-release.ts   # Portón de liberación de ediciones
  seeds/                  # Contenido local versionado, IDs estables, sin secretos
  providers/
    local.ts              # Seeds validados en cada lectura
    sanity.ts             # GROQ, proyección al contrato y validación Zod
  index.ts                # Selección explícita del proveedor
```

Operaciones del contrato: `getHomeContent`, `getProject`, `getEscuadronaPage`, `getNewsletterPage`,
`listRooms`, `listTeam`, `getArtist`, `listProcessPhotos`, `getSiteSettings`, `listPublicNewsletters`
y `getPublicNewsletterBySlug`.

Los componentes reciben datos ya validados. No importan servicios internos, base de datos,
autenticación ni módulos del CMS. Tampoco incorporan textos editoriales duplicados.

## Selección de proveedor y entorno

`CONTENT_SOURCE` acepta únicamente `local` o `sanity`:

- `local`: seeds versionados en el repo, pensados para desarrollo y tests.
- `sanity`: proyecto de Sanity leído por la API HTTP de consultas.

Convenciones de entorno (ver `env.example`):

| Variable | Uso |
| --- | --- |
| `CONTENT_SOURCE` | Obligatoria en builds de producción. Sin valor, el sitio falla en vez de elegir un proveedor. |
| `NEXT_PUBLIC_SANITY_PROJECT_ID` | Proyecto de Sanity. Obligatoria con `CONTENT_SOURCE=sanity` y para el Studio. |
| `NEXT_PUBLIC_SANITY_DATASET` | Dataset de Sanity. Obligatoria con `CONTENT_SOURCE=sanity` y para el Studio. |
| `NEXT_PUBLIC_SANITY_API_VERSION` | Versión de API; por defecto `2026-12-01`. |
| `SANITY_API_READ_TOKEN` | Opcional, sólo datasets privados; se usa en el servidor. |
| `SANITY_API_WRITE_TOKEN` | Sólo servidor: envío de ediciones y `npm run seed:sanity`. Nunca al navegador. |
| `SANITY_REVALIDATE_SECRET` | Secreto del webhook de publicación. |
| `SANITY_REVALIDATE_SECONDS` | Ventana de caché de lecturas; por defecto `300`. |

Una configuración incompleta es un error visible de configuración (`ContentConfigurationError`);
nunca selecciona otro proveedor ni cae a los seeds silenciosamente. `local` no es un fallback de
producción.

## Consultas y transformación

El proveedor `sanity` consulta `https://<projectId>.api.sanity.io/v<apiVersion>/data/query/<dataset>`
con proyecciones GROQ (`src/content/providers/sanity.ts`) que ya devuelven la forma del contrato del
sitio. Luego:

1. Deriva `id` del `_id` de Sanity con `toDocumentId` (quita `drafts.`/`versions.`, pasa a minúsculas
   y normaliza puntuación).
2. Arma el envelope `{ id, schemaVersion: 1, publishedAt: _updatedAt, slug?, content }`.
3. Elimina claves `null`/`undefined` con `stripNulls` para que los campos opcionales de Zod no fallen
   cuando GROQ devuelve `null`.
4. Convierte el cuerpo Portable Text de las ediciones a la unión validada de bloques
   (`paragraph | heading | quote | list | image`).
5. Valida cada documento con el esquema Zod correspondiente.

Un documento que no cumple el contrato lanza `ContentContractError`; no se degrada a contenido
parcial ni a texto de relleno.

## Campos opcionales y compatibilidad

Los campos agregados para la organización por página son **overrides opcionales** en Zod y en Sanity:
los documentos existentes que no los traen siguen validando y renderizan igual que antes. El sitio
aplica estos fallbacks cuando el campo falta o está en blanco:

- `project.subtitle`: no se renderiza subtítulo.
- `room.number`: orden editorial de la sala con dos dígitos (`01`, `02`, `03`…).
- `room.processTitle` / `room.processSubtitle` / `room.processEmptyMessage`: `siteSettings.processTitle`,
  `siteSettings.processSubtitle` y `La selección de fotografías todavía está siendo aprobada.`.
- `newsletterPage.heroImageUrl` / `heroImageAlt`: `/newsletter/cartas-desde-2060.webp` con alt vacío.
- `newsletterPage.archiveCountTemplate`: `{count} ediciones públicas` (se sustituyen todos los tokens
  `{count}`).
- `newsletterPage.archiveEmptyTitle` / `archiveEmptyBody`: `Archivo vacío` y
  `Todavía no hay ediciones públicas. Cada edición aparece acá después de su envío por correo y de su
  liberación pública; mientras tanto no existe una URL que la exponga.`.
- `newsletterPage.editionReadLabel`: `Leer edición`.

Los valores en blanco se rechazan cuando el campo está presente (`optionalText`), así que ausencia
significa usar el fallback y nunca se publica una cadena vacía como override.

## Publicación, caché y fallos

Las lecturas usan el caché de `fetch` de Next con una ventana positiva
(`SANITY_REVALIDATE_SECONDS`, 300 s por defecto) y el tag compartido `sanity`. Las páginas públicas
declaran `revalidate = 300`. El webhook autenticado de publicación invalida ese tag:

- `POST /api/revalidate/sanity` con la firma `sanity-webhook-signature` del webhook de Sanity (campo
  *Secret* igual a `SANITY_REVALIDATE_SECRET`), o el header `x-revalidate-secret` para llamadas manuales.
- `503 not_configured` si falta el secreto, `401 unauthorized` si no coincide, `200` con
  `{ revalidated: true, tag: "sanity" }` si invalida.

Política de fallos (sin cambios respecto de la v1):

- Configuración incompleta o credenciales ausentes: error explícito (`ContentConfigurationError`), no
  se simula contenido ni se usa el proveedor local.
- CMS inaccesible o respuesta 5xx/429: `ContentUnavailableError` tras un único reintento acotado y un
  timeout por request. No hay reintentos indefinidos.
- `404` o respuesta no-lista en una colección: error de disponibilidad, no una lista vacía.
- Singleton obligatorio ausente: `ContentContractError`.
- Documento inválido según Zod: `ContentContractError`.
- En build: fallar conservando el despliegue anterior; nunca sustituir contenido válido por seeds.
- Una colección opcional vacía (por ejemplo `processPhoto` sin fotos) sí es una lista vacía válida.

## Restricción especial: newsletters

La fecha de liberación es una frontera de acceso en el servidor
(`src/content/newsletter-release.ts`): una edición es públicamente legible sólo si tiene `sentAt` y
`releasedAt`, el envío no es posterior a la liberación y `releasedAt` ya pasó. El proveedor filtra y
ordena (más reciente primero) antes de entregar cualquier lista o búsqueda por slug, así que una
edición anticipada nunca viaja al navegador, al archivo, al sitemap, a metadata ni a una URL directa.

El envío de ediciones es una operación protegida del servidor (ver `docs/sanity-integration.md`):
la acción del Studio escribe `sendRequestedAt`, el servidor reclama `sentAt` con
`setIfMissing` + `ifRevisionID` y recién entonces entrega con Resend a los suscriptores confirmados de
Supabase. Los suscriptores y consentimientos no son contenido editorial y nunca se guardan en Sanity.

## SEO, medios y navegación

- SEO usa los mismos datos validados que la página; canonical deriva del origen configurado y de la ruta.
- Slugs de newsletters únicos; cambiarlos requiere registrar redirección de la URL anterior.
- Las imágenes de Sanity se sirven desde `https://cdn.sanity.io`; el proveedor resuelve URL y
  dimensiones (`asset->metadata.dimensions`). `next.config.ts` declara ese origen en
  `images.remotePatterns`.
- Enlaces externos y medios se validan según su uso; un `url` válido no garantiza un destino autorizado.

## Migración local → Sanity

`npm run seed:sanity` exporta los seeds con IDs deterministas e idempotentes (`createOrReplace`),
sube las imágenes locales de `public/` una vez por ejecución y omite las URLs remotas informándolas.
Después del corte, Sanity es la única fuente editable: no se sincroniza bidireccionalmente ni se vuelve
a los seeds automáticamente. Conservar exportaciones de respaldo del dataset.

## Criterios del proveedor local

- Mismos modelos y validación que el remoto.
- Contenido separado de componentes y metadatos derivados del mismo origen.
- Casos de títulos largos, acentos, campos opcionales ausentes y colecciones vacías contemplados.
- Estados de publicación simulados sólo como datos de desarrollo claramente identificados
  (`CONTENT_FIXTURES=1`); nunca en producción.
