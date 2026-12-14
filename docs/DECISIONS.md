# Decisiones de implementación

Registro de las decisiones tomadas al construir el sitio, incluyendo las desviaciones respecto de
`docs/content-models.md` y `docs/content-contract.md`. Cada una dice qué se hizo, por qué y qué la
reemplazaría.

## D1. Next.js 16 + React 19 + Tailwind 4, scaffold manual

El directorio ya contenía `docs/`, `tmp/` y `.atl/`, así que `create-next-app` no era aplicable. El
scaffold se escribió a mano con versiones fijadas. Tailwind 4 mediante `@tailwindcss/postcss`, con los
tokens de diseño en `src/app/globals.css`.

Sin ESLint: el proyecto verifica con `tsc --noEmit`, `vitest` y `next build`. Si se agrega lint, que sea
con una configuración flat explícita y en un commit propio.

## D2. Fuentes auto-hospedadas

Anton (display) e Inter (texto), subconjunto latino, en `src/fonts/` mediante `next/font/local`. Un build
no depende de la red y la primera pintura no abre conexiones a terceros. Se descartaron los subconjuntos
`latin-ext` porque el castellano entra completo en `latin`.

## D3. El hero no usa el compuesto del dossier

El hero compone sus capas por separado. El 10 de diciembre de 2026 se incorporaron los dos
archivos definitivos proporcionados por el usuario, conservados sin modificar en `public/hero/`.

| Capa | Decisión |
| --- | --- |
| Campo estrellado | Fotografía `public/hero/campo-estrellado.jpg`, cubriendo el hero con recorte adaptable y un degradado para legibilidad. |
| Símbolo | `ISOTIPO.svg` inlineado como `currentColor`, al 7 % de opacidad, con deriva lenta. |
| Marca | `LOGO - SIMPLIFICADO.svg` inlineado con `fill="currentColor"`. |
| Casco | PNG definitivo con transparencia en `public/hero/casco.png`, de mayor tamaño en escritorio y móvil. |
| Haz | SVG desde el visor hasta la marca, conservando la interacción existente. |

Las dos imágenes locales usan `next/image` con optimización habilitada explícitamente; los originales
se conservan y se sirven variantes adaptadas al dispositivo. `home.helmetUrl` sigue admitiendo una
imagen editorial HTTPS como reemplazo del casco local. Los movimientos respetan `prefers-reduced-motion`.

## D4. Recursos editoriales opcionales (desviación del inventario)

`docs/content-models.md` marca como obligatorios `helmetUrl`, `symbolUrl`, `wordmarkUrl`,
`backgroundUrl`, `imageUrl` de salas y equipo, y `imageUrl`/`imageAlt`/dimensiones de la galería. Hoy no
existe ninguno de esos recursos en el repositorio, y el inventario tampoco está registrado en HandCode.

`src/content/schemas.ts` los acepta como opcionales y los componentes tienen un estado explícito para la
ausencia. La consecuencia está a la vista: `/escuadrona` avisa cuántas tarjetas esperan contenido y la
galería muestra su estado vacío. `npm run check:launch` los cuenta como bloqueantes.

**Qué lo revierte**: cuando exista la biblioteca de medios (HC-05), esos campos vuelven a `required` en
los esquemas y el contenido se carga desde HandCode.

## D5. Seeds en TypeScript, no JSON

Los seeds son módulos `.ts` con `satisfies`/tipos derivados y comentarios de procedencia. Un JSON no se
tipa, no admite comentarios y deriva en silencio del contrato. La exportación para la importación a
HandCode se hace desde el mismo módulo cuando exista el contrato de importación (HC-08).

## D6. Formato del cuerpo del newsletter

Decisión pendiente (HC-06). Mientras tanto, `body` es una unión validada de bloques
`paragraph | heading | quote | list`: sin HTML arbitrario, sin JSON escondido en un `textarea` y con un
único renderizador compartido entre web y email (`src/components/newsletter/edition-body.tsx` y
`src/lib/newsletter/render.ts`). Un bloque de tipo desconocido no compila ni valida.

## D7. Portón de liberación de ediciones (arreglo de seguridad)

Un portón en el proveedor, no en la interfaz: `src/content/newsletter-release.ts` sólo devuelve una
edición cuando tiene `sentAt` **y** `releasedAt`, el envío no es posterior a la liberación y la fecha de
liberación ya pasó.

Consecuencias verificadas: la edición no aparece en el archivo, no entra en el sitemap, no aparece en
metadata, y su URL directa responde 404 sin revelar que existe. El intervalo entre envío y publicación es
una decisión abierta: el portón lee los timestamps editoriales y no asume 48 horas.

El proveedor `handcode` **se niega** a servir newsletters: la API pública actual no tiene frontera de
liberación, así que pedirlas sería filtrar bytes que después no se pueden recuperar.

## D8. SEO desde la misma fuente editorial

`generateMetadata` de cada página lee el mismo documento validado que la página. Los títulos editoriales
(`teamSeoTitle`, `newsletterSeoTitle`, `seoTitle`) son títulos completos, por eso se emiten con
`title: { absolute }` y no se les vuelve a pegar el nombre del sitio.

## D9. Sin Google login

El ingreso con Google es una opción adicional y no un requisito: no se implementó. La suscripción no
necesita cuenta, y ninguna ruta pública concede permisos editoriales. Cuando exista, deberá ser un
método más de la misma suscripción y no un atajo de acceso al CMS.

## D10. Credenciales ausentes = estado explícito

| Falta | Respuesta |
| --- | --- |
| `RESEND_API_KEY` o remitente | `503 not_configured` en suscripción y contacto; la interfaz lo dice y ofrece el correo de contacto. |
| `NEWSLETTER_TOKEN_SECRET` | `not_configured`; no se escribe nada en el almacén. |
| Almacén durable en producción | `createSubscriberStore()` rechaza el archivo JSON: en producción no hay almacén, y se dice. |
| Endpoint de globals en HandCode | error de configuración con la referencia HC-02. |

Ningún camino devuelve éxito sin haber enviado o guardado algo.

## D11. Prevención de duplicados

Cada envío lleva una `Idempotency-Key` derivada de (propósito, correo normalizado, estado del registro),
y el contacto deriva la suya del contenido de la consulta. Un reintento del usuario o del cliente HTTP
no produce un segundo correo.

## D12. Límite de tasa en proceso

Suscripción (5/10 min) y contacto (3/15 min) usan una ventana deslizante en memoria, por proceso. Es una
mitigación básica, no un control de borde: en un despliegue multi-instancia debe complementarse con un
límite en el proxy/CDN. Está documentado en el propio módulo.

## D13. Optimización de imágenes

Estuvo apagada (`images.unoptimized`) hasta que se acordara el origen de medios (HC-05). Se habilitó el
2026-12-13 al verificar que el único consumidor de `next/image` es `hero-scene.tsx` y apunta a un asset
local de `public/`: no hay ninguna URL editorial remota pasando por el optimizador, así que la
superficie de SSRF que motivó D13 no existe todavía. El casco pasó de 1,87 MB a ~250 KB servido en
AVIF/WebP.

**Regla vigente**: HC-05 sigue abierto para medios remotos. Antes de renderizar una imagen del CMS con
`next/image`, hay que declarar su origen en `images.remotePatterns`. Es una lista blanca: un host no
declarado falla con error en vez de descargarse. Si el origen termina siendo inestable o múltiple, la
alternativa es volver a `unoptimized` y servir variantes hechas a mano, como se hizo con el cielo del
hero (`cielo-1600.jpg` + `cielo-3200.jpg`): ese caso es a propósito un `<img>` con `srcset` manual
porque el canvas que dibuja el titileo de estrellas descarga el mismo archivo y así se evita una
segunda descarga.

**Qué lo revierte**: `images: { unoptimized: true }` en `next.config.ts`, más los `<Image>` que lo
necesiten pasados a `<img>` con `width`/`height` explícitos para no producir saltos de layout.

## D14. Analítica y cookies: ninguna

No hay cookies de seguimiento ni analítica de terceros, así que tampoco hay banner. La política de
privacidad describe exactamente eso.

## D15. Git

El directorio no era un repositorio Git al comenzar el trabajo. No se inicializó uno: la elección de
remoto, rama y política de commits es del equipo. Como consecuencia no hay commits por unidad de trabajo
ni revisión nativa sobre un rango commiteado; queda como paso siguiente.

## D16. Sanity reemplaza a HandCode (2026-12-14)

Se descartó HandCode y se adoptó **Sanity** como CMS de Post-Cronos. Se eliminaron el proveedor, sus
variables de entorno, sus tests y sus documentos de integración. `CONTENT_SOURCE` acepta únicamente
`local` (desarrollo y tests) y `sanity` (producción); una configuración incompleta es un error visible y
nunca un fallback silencioso a seeds.

- **Copy**: sólo se edita copy editorial en Sanity (headings, párrafos, citas, labels de sección,
  CTA y textos alternativos). Labels de inputs, consentimiento, estados y errores quedan en código.
- **Admin**: es el Studio de Sanity embebido en este repositorio, servido en `/studio` con la sesión
  de Sanity del editor. No hay panel propio ni segunda base de contenido.
- **Envío de ediciones**: la acción «Enviar edición» del Studio escribe `sendRequestedAt` con la sesión
  autenticada de Sanity (escribir en Sanity autoriza). El servidor reclama `sentAt` de forma atómica
  con `setIfMissing` + `ifRevisionID`, evita duplicados y luego entrega con Resend. Ningún secreto de
  envío viaja al navegador.
- **Suscriptores**: siguen en Supabase (`newsletter_subscribers`, RLS cerrado, sin políticas públicas).
  Sanity no almacena datos personales ni ofrece control de acceso por fila.
- **Caché e imágenes**: lecturas con ventana positiva (`SANITY_REVALIDATE_SECONDS`, 300 s por defecto)
  y tag `sanity`, invalidado por el webhook autenticado `POST /api/revalidate/sanity`
  (`x-revalidate-secret`). Las imágenes se sirven desde `cdn.sanity.io`, declarado en
  `images.remotePatterns`.
- **Carga inicial**: `npm run seed:sanity` sube las imágenes locales de `public/` y escribe los seeds
  con `createOrReplace` e IDs deterministas; es idempotente y nunca imprime el token.

**Qué lo revierte**: volver a un proveedor de contenido distinto exige reintroducir su adaptador,
variables de entorno, tests y documentación, y decidir el destino de los datos ya cargados en Sanity.

## Pendientes que requieren decisión humana

1. Envío general por calendario o secuencia por alta (recomendación inicial: bienvenida + envíos generales).
2. Intervalo entre envío y liberación pública (las 48 h son un ejemplo, no una regla).
3. Formato editorial definitivo del cuerpo (D6).
4. Almacén durable de suscriptores y ubicación de los datos operativos.
5. Alcance y caducidad del acceso anticipado («ver en navegador»).
6. Hosting, dominio, remitente autenticado y buzón corporativo.
7. Licencia del campo estrellado de stock y derechos de las imágenes citadas de obras.
8. Revisión legal del texto de privacidad.
9. **Diseño de los correos** (confirmación, bienvenida y ediciones): diferido el 11 dic 2026 hasta contar
   con los recursos definitivos de Post-Cronos. Los correos actuales son HTML mínimo, correcto y
   accesible, sin imágenes externas. Cuando se retome, el trabajo es: cabecera con la marca, soporte real
   de modo oscuro, preheader, pie completo con baja visible y crédito de imágenes, y versión de texto
   plano a la altura. Sin tipografías externas ni imágenes de las que dependa el mensaje.
