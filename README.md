# Post-Cronos — sitio web

Sitio de la instalación inmersiva **Post-Cronos** de Hora French: la Córdoba de 2060, tres salas y una
Escuadrona. Construido en Next.js 16 + React 19 + TypeScript, con contenido validado en runtime y una
frontera de datos que hoy lee contenido local y mañana puede leer publicaciones de HandCode.

La documentación de contratos está en [`docs/`](docs/README.md). Las decisiones de implementación y las
desviaciones respecto del inventario están en [`docs/DECISIONS.md`](docs/DECISIONS.md). El estado de la
integración con HandCode está en [`docs/HANDCODE-STATUS.md`](docs/HANDCODE-STATUS.md).

## Requisitos

Node.js 20.9 o superior. No hay ninguna dependencia de un CDN ni de servicios externos para arrancar.

## Puesta en marcha

```bash
npm install
CONTENT_SOURCE=local npm run dev
```

`CONTENT_SOURCE` es obligatoria y no tiene valor por defecto en un build de producción: el sitio falla de
forma visible en lugar de elegir un proveedor por su cuenta.

### Variables de entorno

| Variable | Cuándo | Para qué |
| --- | --- | --- |
| `CONTENT_SOURCE` | siempre | `local` (seeds validados) o `handcode` (API pública). Sin valor, build de producción falla. |
| `NEXT_PUBLIC_SITE_URL` | recomendado | Origen canónico de metadata, canonical y sitemap. |
| `HANDCODE_CMS_URL` | `CONTENT_SOURCE=handcode` | Base de la instalación de HandCode. |
| `HANDCODE_REVALIDATE_SECONDS` | opcional | TTL de caché de las lecturas HTTP. Por defecto 300. |
| `CONTENT_FIXTURES` | sólo desarrollo | `1` carga placas y ediciones de muestra, rotuladas como tales. |
| `RESEND_API_KEY` | envíos | Sin ella, suscripción y contacto responden «no configurado». |
| `NEWSLETTER_FROM_EMAIL` | envíos | Remitente autenticado. |
| `NEWSLETTER_REPLY_TO` | opcional | Responder a. |
| `CONTACT_TO_EMAIL` | contacto | Destinatario de las consultas. |
| `NEWSLETTER_TOKEN_SECRET` | envíos | Clave HMAC de los enlaces de confirmación y baja. |
| `SUBSCRIBER_STORE_PATH` | sólo desarrollo | Archivo JSON del almacén de suscriptores. |

Ninguna de estas variables está commiteada. Copiá los valores a tu entorno o a un `.env.local` (ignorado
por Git).

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo. |
| `npm run build` | Build de producción (incluye typecheck). |
| `npm run typecheck` | `tsc --noEmit`. |
| `npm test` | Suite unitaria (vitest): contratos, proveedores, portón de liberación, tokens, render de emails, contacto. |
| `npm run check:launch` | **Portón de lanzamiento.** Falla mientras haya placeholders, colecciones obligatorias vacías o fixtures activas. |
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
| `/privacidad` | Tratamiento de datos (versión preliminar). |
| `/suscripcion` | Confirmar, baja y estado de la suscripción. |
| `/sitemap.xml`, `/robots.txt` | Sólo rutas y ediciones públicas. |

Las salas no tienen página propia: sus slugs son anclas dentro del inicio.

## Arquitectura de contenido

```text
src/content/
  schemas.ts       contratos zod + validación runtime
  types.ts         tipos derivados, interfaz ContentProvider, errores tipados
  newsletter-release.ts   portón de liberación de ediciones
  credits.ts       ficha técnica (créditos, no perfiles)
  seeds/           contenido local versionado + provenance + fixtures
  providers/
    local.ts       seeds validados en cada lectura
    handcode.ts    adaptador HTTP con envelope, versión y paginación
  index.ts         selección explícita del proveedor
```

Los componentes sólo reciben datos ya validados. Ninguna página importa seeds ni servicios del CMS.

## Estado

**Funciona sin credenciales**: todas las páginas, el hero y sus interacciones, el masonry con flip
accesible, la galería del proceso con sus tres estados, el archivo y la lectura de ediciones liberadas,
el portón de liberación, la validación de contacto y los estados de error.

**Requiere credenciales o decisiones**: envío real de correos (Resend), almacenamiento durable de
suscriptores, liberación de ediciones y lectura de HandCode. Sin ellas el sitio muestra un estado
explícito; no simula envíos ni suscripciones exitosas.

Estado de las cuentas al 11 de diciembre de 2026: dominio `postcronos.com` verificado en Resend
(región `sa-east-1`), migración de suscriptores aplicada en Supabase con RLS cerrado y verificado, y
casilla `contacto@postcronos.com` en Zoho con reenvío a Gmail. Ver `docs/SETUP-EXTERNAL-SERVICES.md`.

**Contenido pendiente**: statements y retratos de la Escuadrona, fotografías del proceso y de las salas,
originales separados del hero, al menos una edición de newsletter, y la confirmación de sede, fecha,
correo y dominio. `src/content/seeds/provenance.ts` es la lista viva; `/escuadrona` y `/#muestra` marcan
lo pendiente en pantalla.

## Alcance excluido

«La ciudad dibuja su futuro», la recreación web de las instalaciones interactivas, funciones sociales o
de pago de Substack, y un CMS, panel editorial o servidor MCP dentro de este repositorio.
