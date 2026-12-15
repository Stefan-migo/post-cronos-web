# Post-Cronos — sitio web

Sitio de la instalación inmersiva **Post-Cronos** de Hora French: la Córdoba de 2060, tres salas y una
Escuadrona. Construido en Next.js 16 + React 19 + TypeScript, con contenido validado en runtime y una
frontera de datos que lee seeds locales en desarrollo o publicaciones de **Sanity** en producción.

La documentación de contratos está en [`docs/`](docs/README.md). Las decisiones de implementación y las
desviaciones respecto del inventario están en [`docs/DECISIONS.md`](docs/DECISIONS.md). La integración
con Sanity (Studio, CORS, webhook, seeds y envío de ediciones) está en
[`docs/sanity-integration.md`](docs/sanity-integration.md).

## Requisitos

Node.js 20.9 o superior. El arranque local no depende de ningún CDN ni servicio externo: con
`CONTENT_SOURCE=local` todo el contenido sale de seeds validados del repo.

## Puesta en marcha

```bash
npm install
CONTENT_SOURCE=local npm run dev
```

`CONTENT_SOURCE` es obligatoria y no tiene valor por defecto en un build de producción: el sitio falla
de forma visible en lugar de elegir un proveedor por su cuenta.

Para trabajar contra Sanity:

```bash
cp env.example .env.local   # completar NEXT_PUBLIC_SANITY_* y SANITY_API_WRITE_TOKEN
npm run seed:sanity         # carga idempotente de seeds + imágenes locales de public/
CONTENT_SOURCE=sanity npm run dev
```

El admin es el Sanity Studio embebido en `/studio` (mismo dominio, login de Sanity requerido).

### Variables de entorno

| Variable | Cuándo | Para qué |
| --- | --- | --- |
| `CONTENT_SOURCE` | siempre | `local` (seeds validados) o `sanity` (proyecto de Sanity). Sin valor, build de producción falla. |
| `NEXT_PUBLIC_SITE_URL` | recomendado | Origen canónico de metadata, canonical, sitemap y llamadas del Studio. |
| `CRON_SECRET` | cron | Secreto del cron `/api/cron/newsletter`; Vercel lo envía como `Authorization: Bearer`. |
| `NEXT_PUBLIC_SANITY_PROJECT_ID` | `sanity` / Studio | ID del proyecto de Sanity. |
| `NEXT_PUBLIC_SANITY_DATASET` | `sanity` / Studio | Dataset de Sanity. |
| `NEXT_PUBLIC_SANITY_API_VERSION` | opcional | Versión de API; por defecto `2026-12-01`. |
| `SANITY_API_READ_TOKEN` | opcional | Sólo datasets privados; se usa en el servidor. |
| `SANITY_API_WRITE_TOKEN` | `seed:sanity` / envío | Token de escritura, sólo servidor. Nunca al navegador. |
| `SANITY_REVALIDATE_SECRET` | webhook | Secreto del webhook de publicación (`x-revalidate-secret`). |
| `SANITY_REVALIDATE_SECONDS` | opcional | Ventana de caché de lecturas. Por defecto 300. |
| `CONTENT_FIXTURES` | sólo desarrollo | `1` carga placas y ediciones de muestra, rotuladas como tales. |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | suscripciones | Suscriptores y consentimientos; en producción sin esto responde «no configurado». |
| `RESEND_API_KEY` | envíos | Sin ella, suscripción y contacto responden «no configurado». |
| `NEWSLETTER_FROM_EMAIL` | envíos | Remitente autenticado. |
| `NEWSLETTER_REPLY_TO` | opcional | Responder a. |
| `CONTACT_TO_EMAIL` | contacto | Destinatario de las consultas. |
| `NEWSLETTER_TOKEN_SECRET` | envíos | Clave HMAC de confirmación, baja y enlaces de baja de las ediciones enviadas desde el Studio. |
| `SUBSCRIBER_STORE_PATH` | sólo desarrollo | Archivo JSON del almacén de suscriptores. |

Ninguna de estas variables está commiteada. Copiá los valores a tu entorno o a un `.env.local` (ignorado
por Git).

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo (incluye el Studio en `/studio`). |
| `npm run build` | Build de producción (incluye typecheck). |
| `npm run typecheck` | `tsc --noEmit`. |
| `npm test` | Suite unitaria (vitest): contratos, proveedor local y Sanity, portón de liberación, tokens, render de emails, contacto y envío de ediciones. |
| `npm run check:launch` | **Portón de lanzamiento.** Falla mientras haya placeholders, colecciones obligatorias vacías o fixtures activas. |
| `npm run seed:sanity` | Carga idempotente de los seeds y de las imágenes locales de `public/` en Sanity. Requiere token de escritura. |
| `npm run db:migrate` | Aplica `supabase/migrations` contra la base remota leyendo `.env.local`. |
| `npm run db:verify` | Comprueba que la tabla de suscriptores existe y que **no** es legible con la clave pública. |
| `npm run verify` | `typecheck` + `test` + `build`. |

`check:launch` falla hoy a propósito: el contenido editorial no está aprobado.

## Rutas

| Ruta | Contenido |
| --- | --- |
| `/` | Hero, qué es Post-Cronos, tres salas, introducción a Escuadrona, newsletter y contacto. |
| `/escuadrona` | Hora French, masonry con flip, galería del proceso y ficha técnica completa. |
| `/newsletter` | Archivo público y suscripción. |
| `/newsletter/[edicion]` | Lectura de una edición liberada. |
| `/salas/[slug]` | Página de cada sala con su galería de proceso. |
| `/studio` | Sanity Studio embebido (requiere login de Sanity). |
| `/api/cron/newsletter` | Cron de envíos programados: publica borradores due y envía las ediciones (requiere `CRON_SECRET`). |
| `/privacidad` | Tratamiento de datos (versión preliminar). |
| `/suscripcion` | Confirmar, baja y estado de la suscripción. |
| `/sitemap.xml`, `/robots.txt` | Sólo rutas y ediciones públicas. |
| `/construccion` | Página de sitio sin lanzar: hero + «Página en construcción», sin header ni footer. |

## Modo en construcción

Mientras el sitio no se lanza, los dominios de producción (`postcronos.com` y `www.postcronos.com`)
muestran sólo `/construccion`: el hero de la landing más el texto «Página en construcción», sin header,
sin footer y sin lecturas al CMS. Cualquier otro host —las URLs de preview de Vercel, los alias por rama
y `localhost`— sigue mostrando el sitio completo, así que el trabajo avanza en `main` sin ramas
divergentes.

El portón es [`src/proxy.ts`](src/proxy.ts): compara el header `Host` contra la lista de dominios de
producción y reescribe; no toca `api`, `studio`, `_next`, `robots.txt`, `sitemap.xml` ni los iconos.

- **Publicar el sitio real**: borrar `src/proxy.ts` (o el commit que lo agregó) y desplegar.
- **Dominios en Vercel**: `postcronos.com` como canónico y `www.postcronos.com` redirigido a él (308).
- **Preview URLs**: activar Deployment Protection (Vercel Authentication) en el proyecto si el trabajo
  en curso no debe quedar accesible con el solo link.

## Arquitectura de contenido

```text
src/content/
  schemas.ts       contratos zod + validación runtime
  types.ts         tipos derivados, interfaz ContentProvider, errores tipados
  newsletter-release.ts   portón de liberación de ediciones
  seeds/           contenido local versionado + provenance + fixtures
  providers/
    local.ts       seeds validados en cada lectura
    sanity.ts      GROQ + proyección al contrato del sitio + Zod
  index.ts         selección explícita del proveedor (`local` | `sanity`)
src/sanity/
  schemas/         tipos documentales del Studio
  structure.ts     singletons y colecciones del admin
  actions/         acción «Enviar edición» del Studio
  sanity.config.ts configuración del Studio embebido
```

Los componentes sólo reciben datos ya validados. Ninguna página importa seeds ni servicios del CMS.

## Estado

**Funciona sin credenciales**: todas las páginas con `CONTENT_SOURCE=local`, el hero y sus
interacciones, el masonry con flip accesible, la galería del proceso con sus tres estados, el archivo y
la lectura de ediciones liberadas, el portón de liberación, la validación de contacto y los estados de
error.

**Requiere credenciales o decisiones**: proyecto de Sanity con contenido cargado (`seed:sanity` y
webhook de revalidación), envío real de correos (Resend), almacenamiento durable de suscriptores
(Supabase) y envío de ediciones desde el Studio. Sin ellas el sitio muestra un estado explícito; no
simula envíos ni suscripciones exitosas.

Estado de las cuentas al 11 de diciembre de 2026: dominio `postcronos.com` verificado en Resend
(región `sa-east-1`), migración de suscriptores aplicada en Supabase con RLS cerrado y verificado, y
casilla `contacto@postcronos.com` en Zoho con reenvío a Gmail. Ver `docs/SETUP-EXTERNAL-SERVICES.md`.

**Contenido pendiente**: statements y retratos de la Escuadrona, fotografías del proceso, originales
separados del hero, confirmación de sede, fecha, correo y dominio. `src/content/seeds/provenance.ts`
es la lista viva; `/escuadrona` y `/#muestra` marcan lo pendiente en pantalla.

## Alcance excluido

«La ciudad dibuja su futuro», la recreación web de las instalaciones interactivas, funciones sociales o
de pago de Substack, y un CMS separado, un panel editorial propio o un servidor MCP dentro de este
repositorio: el admin es el Sanity Studio embebido en `/studio`.
