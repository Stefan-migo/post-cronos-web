# Post-Cronos Web — sitio preparado para HandCode

Greenfield Next.js site for the Post-Cronos installation (Hora French, Córdoba 2060).
Contracts live in `docs/`; this file tracks delivery. Read until `## Log` before working.

## Specs

S1 — Stack. `Usen **Next.js y TypeScript** como base propuesta, salvo que la inspección del proyecto revele una razón concreta para ajustarla.` No CMS, editorial panel, media library or MCP server inside Post-Cronos.

S2 — Public routes. `/` landing, `/escuadrona` team + Hora French + process gallery, `/newsletter` archive and subscription, `/newsletter/[edicion]` edition reading. `Incluyan las páginas auxiliares necesarias para privacidad y gestión de suscripciones.` ~~`No creen páginas individuales para cada sala o integrante sin una necesidad concreta.`~~ **Superseded by L15**: the user now asks for one page per room. Rooms therefore do create independent pages at `/salas/[slug]` (S19); members still do not.

S3 — Landing order. `1. Hero. 2. Qué es Post-Cronos y recorrido por las tres salas. 3. Introducción a Escuadrona. 4. Suscripción y últimas newsletters públicas. 5. Contacto.` Rooms are `La distopía`, `La utopía` and `La tienda de los deseos`.

S4 — Hero layers. Background star field; large semi-transparent Post-Cronos symbol; graphic mark; floating astronaut helmet; light beam leaving the visor that stays oriented toward the mark. Helmet reacts to the mouse with `repulsión suave, con inercia y desplazamiento limitado`. Helmet and mark have `movimientos lentos diferenciados`. Light `variará suavemente su intensidad y apertura`. `En móvil, la escena tendrá movimiento autónomo.` `Respeten movimiento reducido y mantengan estables los textos informativos y botones.`

S5 — Graphics. `Busquen los recursos gráficos disponibles. Si faltan originales separados, construyan la estructura de capas y una alternativa provisional claramente identificada. No inventen una nueva marca ni presenten recursos provisionales como definitivos.`

S6 — Escuadrona cards. Masonry / Pinterest grid with mixed proportions and progressive appearance on scroll. Each card: front photograph + name + role; back statement or short bio + optional links. `Giro por clic, toque o teclado.` `Una sola tarjeta abierta a la vez.` `Dimensiones estables al girar, sin reorganizar la cuadrícula.` `No dependan exclusivamente de hover.` `Separen la animación de entrada de la transformación del flip.` Reverse legibility on mobile verified.

S7 — Escuadrona extras. Featured Hora French presentation and a process gallery modelled on Flex Carousel. Gallery: pause, accessible navigation, and distinct states by photograph count.

S8 — Data boundary. `Componentes de Post-Cronos → Proveedor de contenido validado → Contenido local inicialmente / API pública de HandCode después`. Content separate from components, runtime validation, stable IDs and controlled slugs, local and remote providers behind the same contract, explicit origin selection, SEO derived from the same editorial source, explicit handling of gaps, errors and incompatible versions.

S9 — Newsletter. One editorial source shared by web and email. Resend integration prepared for: subscription with confirmation, explicit consent, welcome, edition sends, unsubscribes and bounce handling, duplicate-send prevention, public publication after send. `El ingreso con Google es una opción adicional; no debe ser obligatorio para suscribirse ni conceder permisos editoriales.`

S10 — Newsletter release boundary. `Las ediciones anticipadas no pueden filtrarse mediante API pública, URL directa, cachés, metadatos o sitemap.` `"Ver en navegador" antes de la liberación requiere un mecanismo privado acordado.` `Las 48 horas mencionadas son un ejemplo, no una regla aprobada.`

S11 — Contact. Classify prensa, sponsors, colaboraciones and other queries, with validation, abuse protection and clear submission states.

S12 — Out of scope. `La ciudad dibuja su futuro`; recreating the exhibition's interactive installations; Substack social, payments or paid subscriptions; a parallel CMS or MCP.

S13 — No invention. `No inventen integrantes, biografías, fotografías, testimonios, fechas u horarios. Usen contenido verificable del dossier y señalen lo que necesita aprobación. Los placeholders deben quedar identificados y excluidos del lanzamiento.`

S14 — Missing credentials. `Si faltan credenciales o contratos, implementen las interfaces y estados necesarios, documenten el bloqueo y continúen con las partes independientes. No simulen envíos o suscripciones exitosas.`

S15 — Delivery limits. `No desplieguen públicamente, envíen campañas reales ni modifiquen DNS sin autorización específica.` Do not modify HandCode; do not build a second CMS.

S16 — Verification. Check mobile, keyboard, reduced motion, long texts, missing images, empty collections and service failures; run the project's appropriate checks.

S17 — Journey block. `imagen con recorrido, con el texto del dossier`. The isometric plan render sits in the muestra section under the board title `EL RECORRIDO`, with the dossier text that already lives in `home.content.journeyIntro`; the image is read from `project.content.journeyImageUrl` / `journeyImageAlt`, fields the schema carried but never rendered.

S18 — Rooms accordion. `Vamos a utilizar este accordeon para las 3 cards de la muestra. Accordion Gallery — https://www.reactbits.dev/components/accordion-gallery (3 placas de imagenes de cada sala y con texto en cada una.)` Three panels, one photograph and one text per room; the expanded panel is the only one showing its text, and keyboard focus plus arrow keys move the expansion. **Deviation, decided in L16:** no `gsap` dependency; the reference animation (flex-grow, tilt, parallax drift, grayscale) is reproduced with CSS transitions and honours `prefers-reduced-motion`.

S19 — Room pages. `Al hacer clic en cada sala que abra una pagina exclusiva para cada sala`. One static page per room at `/salas/[slug]`, slug taken from the `rooms` collection, `generateStaticParams` for the three seeded rooms, `dynamicParams` for anything the CMS publishes later, unknown slug answers 404, every room appears in `sitemap.xml`, and canonical + OG metadata derive from the same editorial source.

S20 — Room page process images. `esta pagina tendra imagenes del proceso (cada una de estas paginas debe ser modificable desde el cms)`. The page renders the room's process photographs from the existing `process-photos` collection through the existing `ProcessGallery`, selected by a new optional `roomSlug` on the photo document — no new CMS model. **Decision L16:** no photographs are seeded, so until the CMS carries them each page shows the gallery's approved empty state (`La selección de fotografías todavía está siendo aprobada.`). S13 applies with full force: no fabricated process photograph.

S21 — Entrance motion. The two blocks changed in T13/T14 enter the viewport with a fade and a short vertical travel, in cascade, not as one block. Decided in L18.

S22 — Same-page anchor navigation is animated. `/#muestra` and `/#contacto` glide instead of jumping, and still land on the section's `scroll-mt-*` offset under the sticky header. Pages outside the landing keep whatever motion they own; that is not this task.

S23 — Hero on mobile. The repulsion parallax only runs with a fine pointer, so on a phone the idle levitation carries the whole anti-gravity read: below `md` the helmet travels further over a shorter cycle, with a small sway and rotation. The logotype keeps breathing room under the sticky header instead of sitting at its edge.

S24 — Rooms accordion on mobile. Below `md` the three rooms are a **vertical** accordion: each is a collapsed bar showing its photograph, number and title; exactly one is expanded, tapping a bar expands it vertically to reveal the image, the summary and the link to the room page. Desktop keeps the horizontal accordion untouched.

S25 — The muestra background must read on mobile. The desktop scrim is a left-to-right gradient whose opaque side lands exactly over the figure; on mobile the block takes one uniform veil and the render is biased so the observador is visible behind the copy.

## Tasks

| ID | Task | Specs | Route | State |
|---|---|---|---|---|
| T1 | Scaffold: Next.js 16 + TS + Tailwind 4, tokens, layout, self-hosted fonts | S1 | inline | done |
| T2 | Content contract: zod schemas, types, seeds + provenance, local + HandCode providers, explicit source selection, launch gate | S8, S13 | inline | done |
| T3 | Hero: five layers, mouse repulsion with inertia, beam aimed at the mark, reduced motion, mobile autonomy | S4, S5 | inline | done |
| T4 | Landing sections: project, three rooms, Escuadrona intro, newsletter, contact | S3 | inline | done |
| T5 | Escuadrona: Pinterest masonry with accessible flip cards | S6 | writer | done |
| T6 | Process gallery (0 / 1 / many) + Hora French feature | S7 | writer | done |
| T7 | Newsletter: block render shared by web and email, tokens, not-configured states, API routes, release gate | S9, S10, S14 | writer | done |
| T8 | Contact: classification, validation, honeypot + dwell + rate limit, explicit states | S11 | writer | done |
| T9 | Auxiliary pages: privacy, subscription management, 404, error, sitemap, robots | S2 | inline | done |
| T10 | Verification and docs | S16, S12 | inline | done |
| T11 | Assets: journey plan + three room photographs, optimised and versioned under `public/` | S17, S18 | writer | done |
| T12 | Content model: room image fields, journey image on project, optional `roomSlug` on process photos, docs | S17, S20 | writer | done |
| T13 | Journey block in the muestra section: plan render + dossier text | S17 | writer | done |
| T14 | Rooms accordion (CSS transitions, no gsap) linking each room to its page | S18, S19 | writer | done |
| T15 | `/salas/[slug]` route, metadata, sitemap and per-room process gallery | S19, S20 | writer | done |
| T16 | Verification, browser check and ship | S16 | inline | done |
| T17 | Landing motion: entrance reveals + smooth same-page anchors | S21, S22 | inline | done |
| T18 | Hero on mobile: levitation amplitude and logotype offset | S23 | inline | done |
| T19 | Rooms accordion: vertical mode below md | S24 | writer | done |
| T20 | Muestra background visible on mobile | S25 | inline | done |

Commits: the working copy is not a Git repository (`.git` absent at session start), so work-unit commits are not available. Tracked as a pending decision for the user, not as a delivered step.

Commits for T11–T16, branch `feat/muestra-salas` (14 dic 2026): `71cc0a6` content model + assets (222 authored lines) · `53ec573` landing: recorrido plan and accordion · `a7f2858` room pages + sitemap. 668 authored lines in total across 15 files, so if this ships as chained pull requests the slice boundary sits between the content/assets commit and the landing commit.

## Log

L1 — Original request, verbatim:

> Podés copiar este prompt directamente. Está pensado para un agente o equipo que trabaje dentro de `D:\proyect\Post-CronosWeb` y tenga acceso a los archivos del proyecto.
>
> ---
>
> Construyan la web de **Post-Cronos** siguiendo las decisiones y los contratos documentados en este repositorio. **Esta instrucción autoriza comenzar la implementación**, incluyendo estructura del proyecto, diseño, componentes, contenido inicial y proveedor local validado.
>
> ### 1. Lean primero el contexto
>
> Directorio del proyecto:
>
> ```text
> D:\proyect\Post-CronosWeb
> ```
>
> Documentación que deben leer antes de implementar:
>
> ```text
> docs/README.md
> docs/content-models.md
> docs/content-contract.md
> docs/handcode-integration.md
> docs/DOSSIER POST-CRONOS  (1).pdf
> ```
>
> Respeten las instrucciones aplicables del repositorio. El dossier es una fuente de contenido y dirección artística; no todas sus propuestas forman parte del alcance de la web.
>
> ### 2. Objetivo y alcance
>
> Post-Cronos es una instalación inmersiva de Hora French que imagina la Córdoba de 2060 mediante arte, tecnología y participación colectiva.
>
> Construyan una web visualmente impactante, accesible y adaptable a móviles, que permita:
>
> - Presentar la muestra y sus tres salas.
> - Mostrar al equipo y el proceso creativo.
> - Recibir suscripciones y publicar newsletters.
> - Recibir consultas de prensa, sponsors y colaboradores.
> - Consumir contenido de HandCode CMS cuando su integración esté disponible.
>
> Estructura pública acordada:
>
> ```text
> /                         Landing principal
> /escuadrona               Equipo, Hora French y galería del proceso
> /newsletter               Archivo público y suscripción
> /newsletter/[edicion]     Lectura de cada edición
> ```
>
> Incluyan las páginas auxiliares necesarias para privacidad y gestión de suscripciones. No creen páginas individuales para cada sala o integrante sin una necesidad concreta.
>
> ### 3. Diseño y contenido
>
> La identidad debe surgir del dossier: universo estrellado, oscuridad, luz, exploración temporal, arte y futuros posibles para Córdoba. Eviten una apariencia genérica de plantilla tecnológica.
>
> **Hero**
>
> Construyan una composición por capas con:
>
> - Fondo estrellado.
> - Símbolo de Post-Cronos grande y semitransparente.
> - Marca gráfica.
> - Casco de astronauta flotando.
> - Haz luminoso que sale del visor y permanece orientado hacia la marca.
>
> El casco reaccionará al mouse mediante una repulsión suave, con inercia y desplazamiento limitado. Casco y marca tendrán movimientos lentos diferenciados. La luz variará suavemente su intensidad y apertura.
>
> En móvil, la escena tendrá movimiento autónomo. Respeten movimiento reducido y mantengan estables los textos informativos y botones. Prioricen rendimiento y legibilidad.
>
> Busquen los recursos gráficos disponibles. Si faltan originales separados, construyan la estructura de capas y una alternativa provisional claramente identificada. No inventen una nueva marca ni presenten recursos provisionales como definitivos.
>
> **Landing**
>
> Ordenen el recorrido así:
>
> 1. Hero.
> 2. Qué es Post-Cronos y recorrido por las tres salas.
> 3. Introducción a Escuadrona.
> 4. Suscripción y últimas newsletters públicas.
> 5. Contacto.
>
> Las salas son **La distopía**, **La utopía** y **La tienda de los deseos**. Adapten el contenido del dossier a textos web breves; no conviertan cada página del PDF en una sección.
>
> **Escuadrona**
>
> Referencia:
>
> https://www.reactbits.dev/components/masonry
>
> Adapten Masonry a una cuadrícula tipo Pinterest, con distintas proporciones y aparición progresiva al recorrer la página.
>
> Cada integrante tendrá una tarjeta con:
>
> - Frente: fotografía, nombre y rol.
> - Reverso: statement o biografía breve y enlaces opcionales.
> - Giro por clic, toque o teclado.
> - Una sola tarjeta abierta a la vez.
> - Dimensiones estables al girar, sin reorganizar la cuadrícula.
>
> No dependan exclusivamente de hover. Separen la animación de entrada de la transformación del flip. Verifiquen legibilidad del reverso en móvil.
>
> Incluyan una presentación destacada de Hora French y una galería del proceso basada en:
>
> https://www.reactbits.dev/components/flex-carousel
>
> La galería debe admitir pausa, navegación accesible y distintos estados según la cantidad de fotografías.
>
> ### 4. Arquitectura y HandCode CMS
>
> Usen **Next.js y TypeScript** como base propuesta, salvo que la inspección del proyecto revele una razón concreta para ajustarla.
>
> La arquitectura acordada es:
>
> ```text
> Componentes de Post-Cronos
>           ↓
> Proveedor de contenido validado
>           ↓
> Contenido local inicialmente / API pública de HandCode después
> ```
>
> Implementen los modelos y la frontera de datos descritos en la documentación:
>
> - Contenido separado de los componentes.
> - Validación en runtime.
> - IDs estables y slugs controlados.
> - Proveedores local y remoto con el mismo contrato.
> - Selección explícita del origen.
> - SEO derivado de la misma fuente editorial.
> - Manejo explícito de vacíos, errores y versiones incompatibles.
>
> El proyecto local de HandCode está en:
>
> ```text
> D:\proyect\HandcodeCMS\handcode-cms
> ```
>
> Pueden revisarlo en modo lectura para comprobar los contratos vigentes. La documentación se basó en el commit:
>
> ```text
> f7034514813c797bc2a0c59811893b40a324a7fa
> ```
>
> HandCode está en construcción. No supongan que sus capacidades futuras ya existen.
>
> **No construyan otro CMS, panel editorial, biblioteca multimedia o servidor MCP dentro de Post-Cronos. No modifiquen HandCode como parte de este encargo sin coordinar ese trabajo.**
>
> Las necesidades de modelos, endpoints, multimedia, preview y propagación están registradas en `docs/handcode-integration.md`. Pueden avanzar con contenido local sin esperar a que todas estén resueltas.
>
> ### 5. Newsletter y contacto
>
> El newsletter tendrá una fuente editorial compartida para su versión web y email.
>
> Preparen la integración con Resend para:
>
> - Suscripción por email con confirmación.
> - Consentimiento explícito.
> - Bienvenida.
> - Envíos de ediciones.
> - Bajas y tratamiento de rebotes.
> - Prevención de envíos duplicados.
> - Publicación pública posterior al envío.
>
> El ingreso con Google es una opción adicional; no debe ser obligatorio para suscribirse ni conceder permisos editoriales.
>
> Antes de implementar la programación, revisen las decisiones pendientes: envío general o secuencia individual, intervalo de liberación y formato del cuerpo editorial. **Las 48 horas mencionadas son un ejemplo, no una regla aprobada.**
>
> Las ediciones anticipadas no pueden filtrarse mediante API pública, URL directa, cachés, metadatos o sitemap. "Ver en navegador" antes de la liberación requiere un mecanismo privado acordado.
>
> Si faltan credenciales o contratos, implementen las interfaces y estados necesarios, documenten el bloqueo y continúen con las partes independientes. No simulen envíos o suscripciones exitosas.
>
> El formulario de contacto debe clasificar prensa, sponsors, colaboraciones y otras consultas, con validación, protección contra abuso y estados de envío claros.
>
> ### 6. Límites y contenido pendiente
>
> Quedan fuera:
>
> - "La ciudad dibuja su futuro".
> - Recrear en la web las instalaciones interactivas de la exposición.
> - Funciones sociales, pagos o suscripciones de pago de Substack.
> - Un CMS o MCP paralelo.
>
> No inventen integrantes, biografías, fotografías, testimonios, fechas u horarios. Usen contenido verificable del dossier y señalen lo que necesita aprobación. Los placeholders deben quedar identificados y excluidos del lanzamiento.
>
> ### 7. Ejecución y verificación
>
> Comiencen inspeccionando el repositorio y presenten un plan breve de implementación. Después ejecuten por etapas, sin detenerse para pedir aprobación sobre decisiones rutinarias y reversibles.
>
> Orden recomendado:
>
> 1. Base del proyecto, modelos, validadores y proveedor local.
> 2. Estructura responsive y contenido.
> 3. Hero y sus interacciones.
> 4. Masonry con flip y galería del proceso.
> 5. Archivo y lectura de newsletters.
> 6. Integraciones disponibles y preparación de las pendientes.
> 7. Verificación de accesibilidad, rendimiento y comportamiento.
>
> Comprueben especialmente móvil, teclado, movimiento reducido, textos largos, imágenes faltantes, colecciones vacías y fallos de servicios. Ejecuten los controles apropiados del proyecto.
>
> No desplieguen públicamente, envíen campañas reales ni modifiquen DNS sin autorización específica.
>
> Al terminar cada etapa, informen qué quedó funcionando, cómo se verificó y qué depende de recursos, decisiones o capacidades externas. Mantengan actualizada la documentación y distingan claramente **web preparada para HandCode** de **integración comprobada y operativa**.

L2 — Evidence: dossier content read from the 12 rendered pages in `tmp/pdfs/` (no shell in the explorer session, so no PDF text layer). Team names and roles come from page 11 «FICHA TÉCNICA»; Hora French bio from page 10; room copy from pages 7-9; concept from pages 2-4. Dates «JULIO 2027 · MUSEO EVITA PALACIO FERREYRA» from page 1; `docs/content-models.md` requires confirmation before publishing.

L3 — Evidence: assets present are `ISOTIPO.svg`, three wordmark SVGs, `LOGO - PC BLANCO.png` (white isotipo with alpha), three social avatars, one Facebook header composite and one stock star field. There is no standalone helmet image and no helmet asset with alpha; every helmet appearance is baked into the two `ENCABEZADO` composites. Provisional layer substitute is therefore required under S5.

L4 — Decision: the site is scaffolded manually (package.json + config) rather than through `create-next-app`, because the working directory already holds `docs/`, `tmp/` and `.atl/`. Versions resolved from the registry: Next 16.5.1, React 19.3.1, Tailwind 4.3.5, zod 4.6.7.

L5 — Evidence: HandCode is currently TypeScript/Next.js, not Go; HEAD equals `f7034514813c797bc2a0c59811893b40a324a7fa`. Public read serves only `GET /api/cms/v1/content/works` and `GET /api/cms/v1/singletons/home`, allowlisted by hardcoded literals in the route files. No globals endpoint, no slug filter, no schema_version negotiation, no cache headers, no media/R2, no preview. `docs/` statements about a `globals` endpoint and richer params are therefore targets, not current capability.

L6 — Decision: newsletter release boundary (S10) implemented as a publication gate inside the content provider: an edition is only reachable when `releasedAt` is present and in the past, filtered in server code, excluded from sitemap and metadata, and never serialised to a client bundle. Unreleased editions 404 without revealing existence.

L7 — Evidence (T1-T2): `npx tsc --noEmit` clean, `npx vitest run` 57 tests green across 7 files. `next build` compiles and prerenders every route. Provider source selection refuses to guess: unset `CONTENT_SOURCE` in a production build is a configuration error.

L8 — Evidence (T3, browser, 546px viewport): hero renders wordmark, generated star field, faint symbol, provisional helmet and a beam whose origin is the visor anchor inside the animated wrapper. Bug found and fixed during verification: the beam anchor was a zero-size sibling placed after the helmet, so the beam started below the helmet instead of at the visor. Mobile reading order also corrected so the headline precedes the helmet. Desktop breakpoints could not be eyeballed: the app browser panel is fixed at 546 CSS px and `style.zoom` does not move media queries (verified: `matchMedia('(min-width: 768px)').matches === false` at 1092 effective px).

L9 — Evidence (T5, browser): cards expose `button[aria-expanded]` + `aria-controls`; opening one closes the others (`["true","false","false"]`); the closed back panel is `aria-hidden` and `inert`, and becomes reachable when open. Card height measured 384 px before and after the flip at 546 px, so the grid does not reflow. A phone-only `max-height: 24rem` cap was added because ratio-locked portrait cards were ~670 px tall in a single column.

L10 — Evidence (T7, browser + curl): `/newsletter/edicion-03-anticipada` answers 404, does not appear in `/sitemap.xml`, in the archive or in any metadata; `/newsletter/edicion-02-muestra` renders. Newsletter rendering escapes block text (unit test with `<script>`).

L11 — Evidence (T10): `npm run check:launch` fails with the exact pending inventory (4 of 7 assertions), which is the intended state. `docs/HANDCODE-STATUS.md` records that HandCode serves only `works`/`home`, has no globals endpoint, no media, no preview and no `schema_version` negotiation, so `CONTENT_SOURCE=handcode` is prepared but not operable.

L12 — Decisiones del usuario, 10 dic 2026 (respuestas al resumen de pendientes):

- A1 statements y retratos: siguen pendientes de Hora French / equipo editorial.
- A2 fotografías del proceso: existen, pero se subirán a Cloudflare R2 a través de `post-cronos-cms`. Bloqueadas hasta configurar el CMS.
- A3 casco: existe PNG definitivo (`public/hero/casco.png`). El hero lo trabaja otro agente en este mismo working tree; no se toca `hero-scene.tsx`, `beam-layer.tsx`, `public/hero/` ni `src/app/page.tsx`.
- A4 sede, fecha, correo y dominio: pendientes de confirmación externa.
- A5 edición de prueba publicada en `https://postcronos.substack.com/p/post-cronos`; el cuerpo completo está detrás del paywall de Substack.
- B6 RESUELTO: bienvenida + envíos generales por calendario (no secuencia individual por alta).
- B7 RESUELTO: 48 horas entre envío y publicación pública. Sigue siendo un dato editorial: el portón lee `releasedAt`, no un valor hardcodeado.
- B8 RESUELTO en dirección: el formato de referencia es la edición #1 de Substack — título numerado `#N: Palabra`, portada ancha, prosa narrativa en primera persona, imágenes dentro del cuerpo. Falta incorporar un bloque `image` al contrato (antes sólo había paragraph/heading/quote/list).
- B9 Supabase: existe un proyecto Supabase como base de datos del proyecto; falta definir si es la misma instancia que HandCode y quién aplica las migraciones.
- B10 acceso anticipado: decisión abierta, explicada al usuario (ninguno / URL con token / preview del CMS).
- C11: el CMS/MCP boilerplate está en construcción y se integrará como `post-cronos-cms` cuando se libere. Los seeds siguen siendo la fuente.
- D14 RESUELTO: el campo estrellado se hace propio y animado; no se usará el stock, así que no hace falta licencia. El blocker correspondiente debe salir de `provenance.ts`.
- D15 privacidad: revisión legal pendiente del lado de Post-Cronos.
- D16 RESUELTO: el repositorio Git existe (`github.com/Stefan-migo/post-cronos-web`), la base web está mergeada en `main` en `3b42be2`.

Nota de coordinación: `docs/DECISIONS.md` está siendo editado por el agente del hero en este árbol, así que la actualización canónica de D3/D6/D14 se hace cuando ese trabajo se commitee. Mientras tanto este log es el registro.

L13 — Configuración de servicios externos (10 dic 2026):

- Supabase: mismo proyecto que usará el CMS. Tabla operativa en `public`, nada en el esquema `cms`.
- Migraciones: el usuario prefiere que las aplique el agente; entregadas como archivo versionado en `supabase/migrations/`.
- Resend: se configura ahora. Dominio `postcronos.com` a verificar. Remitente `newsletter@`, respuestas y consultas a `contacto@postcronos.com`. El MX de recepción sigue en GoDaddy; Resend sólo envía.
- R2: las claves de escritura viven en `post-cronos-cms`; este repositorio sólo usará la URL pública (`MEDIA_PUBLIC_BASE_URL`).
- Entorno: un único `.env.local` (convención Next.js, ya ignorado por git). Se descartó `tmp/supabase.env`.
- Newsletter: arranca desde cero. Las suscripciones de Substack son de prueba y no se importan.
- TTL: aceptado (300 s editorial / 60 s newsletter).
- Registro completo en `docs/SETUP-EXTERNAL-SERVICES.md`.

L14 — Infraestructura cerrada y verificada (11 dic 2026):

- Resend: dominio `postcronos.com` verificado en `sa-east-1`, envío activo.
- Supabase: migraciones aplicadas (tabla + grants). `db:verify` da secret key 200, publishable 401, y una fila `confirmed`.
- Suscripción de punta a punta probada: `check_email` 200, fila creada, confirmación y bienvenida entregadas.
- Correo `contacto@` → Gmail vía ImprovMX (reenvío por MX, sin buzón). Zoho descartado porque el plan gratuito no expone POP/IMAP. DNS final: 13 registros, sin residuos de Zoho ni el `permerror` de los dos `_spfm`.
- Formulario de contacto y suscripción funcionando según el usuario.
- Envío humano como `contacto@`: Resend por SMTP desde Gmail («Enviar como», `smtp.resend.com`:465, usuario `resend`, la API key como contraseña).
- PENDIENTE DIFERIDO: diseño de los correos, hasta tener los recursos definitivos. Registrado en `docs/DECISIONS.md` como pendiente 9.
- Riesgo abierto: hay trabajo sin commitear en `main`, mezclado con el del agente del hero. Ver aviso al usuario.

L15 — Requirement change, requested verbatim by the user, 14 dic 2026:

> Sobre la muestra:
> - imagen con recorrido, con el texto del dossier. [Image #1] [Image #2] 
> - Vamos a utilizar este accordeon para las 3 cards de la muestra. Accordion Gallery — https://www.reactbits.dev/components/accordion-gallery (3 placas de imagenes de cada sala y con texto en cada una. ) aqui las fotos de cada sala para el acordeon: [Image #3] [Image #4] [Image #5] . aqui los textos [Image #6] [Image #7] [Image #8] .
> - Al hacer clic en cada sala que abra una pagina exclusiva para cada sala esta pagina tendra imagenes del proceso (cada una de estas paginas debe ser modificable desde el cms)

This reverses the second half of S2. Only that spec is rewritten; S3 and the rest stand.

L16 — Decisions and evidence for T11–T15, 14 dic 2026:

- **Room copy needs no change.** The three texts in the boards are already in `seeds/rooms.ts` verbatim, and the journey text in board #2 is already `home.content.journeyIntro` verbatim. This work is image, interaction and routing only.
- **Asset mapping, verified by opening each file** (folder `docs/fotos render-20261214T030752Z-1-001/fotos render/`, gitignored source material; copies go to `public/`): board #1 plan = `Captura de pantalla 2026-11-01 215039.png` (1772×803); La distopía = `sala1.png` (1920×1080); La utopía = `sala3.png` (1418×790); La tienda de los deseos = `sala2.png` (1803×856). Note the file numbering does not follow the room order: `sala3` is the utopía and `sala2` is the tienda.
- **No `gsap`.** The React Bits component is shipped with `gsap@^3.13.0` and animates only `flex-grow`, `rotateY`/`rotateX`, a small `x`/`y` parallax drift, a grayscale filter and caption opacity. All of that is a CSS `transition`, so adding a ~70 KB animation library to a three-panel accordion is not justified (S18).
- **Caption superset.** The reference caption is a single `whitespace-nowrap` label with `text-overflow: ellipsis`; the user asks for each room's text, so the project version shows title + summary on the expanded panel. The reference also swallows the click on an inactive panel (`preventDefault` + activate); here every panel is a link so the click opens the room page (S19), which is what the user asked for.
- **`process-photos` gains `roomSlug`** instead of a new document type. The CMS contract only answers the models hardcoded in `handcode.ts` (`home`, `project`, `rooms`, `team`, `artist`, `process-photos`); a new collection would need work on the CMS side, and the room pages do not need it.
- **No initial process photographs** (user decision): every room page is wired to the collection and shows `ProcessGallery`'s approved empty state until photographs arrive from the CMS.

L17 — Evidence for T11–T16, 14 dic 2026:

- `npm run verify` exit 0: typecheck clean, 11 test files / 81 tests passed, `next build` compiled, and the route table lists `● /salas/la-distopia`, `● /salas/la-utopia`, `● /salas/la-tienda-de-los-deseos` as SSG under `/salas/[slug]`.
- Assets written: `public/salas/la-distopia.webp` 1920×1080 168 KB, `la-utopia.webp` 1418×790 23 KB, `la-tienda-de-los-deseos.webp` 1803×856 194 KB, `public/muestra/recorrido-planta.webp` 1772×803 20 KB — native width, WebP q82, no upscaling.
- Landing (curl + browser): `recorrido-planta` present once, `El recorrido` present, the three `/salas/*` links present, `Tres salas, un loop` gone. Journey wrapper measures 1134×514 at 1886 CSS px (exact 1772:803) and 489×352 at 546 px where `object-contain` keeps the whole plan inside the min-height instead of cropping the lit corners.
- Parent change to the delivered code: `object-cover` → `object-contain` on the plan, because at 546 px cover kept only 63% of the width and cut both lit rooms. Identical at sm+ where the wrapper is the exact ratio.
- Accordion: at 1886 px three panels with one expanded showing title + summary and the other two tilted, grayscale, carrying a vertical label; at 546 px the three stack as cards that always show title and summary, `aria-label` = `Sala 01: La distopía` etc. Expansion is React state on `onMouseEnter`/`onFocus` — there are no `hover:`/`focus-within:` CSS rules, which is what the reference does too.
- Room page (curl + browser): `/salas/la-distopia` 200 with `← El recorrido`, `SALA 01`, `LA DISTOPÍA`, the summary, `PROCESO` with the approved empty state and `SIGUIENTE SALA — LA UTOPÍA`. `/salas/no-existe` answers 404. `/sitemap.xml` lists the three room URLs.
- Also removed the now-false `Imágenes de las tres salas.` entry from `LAUNCH_BLOCKERS`; the launch gate only asserts the list is non-empty, so nothing weakened.

L18 — Landing motion, requested verbatim by the user, 14 dic 2026:

> Necesitamos animaciones, animaciones dinámicas de ingreso como transiciones de entrada para las secciones tanto que es post cronos como el recorrido, que son las últimas que modificamos. [...] en el nav bar, en el header, cuando cliqueo en alguno de estos y estos lleven dentro del mismo landing page, por ejemplo cuando cliqueo en la muestra, me redirecciona al la sección de la landing page donde está la muestra, que esto también sea animado. Ahora lo envía directo. Lo ideal sería que genere una animación de scroll sutil, smooth hacia la sección de la muestra. Así también para los otros, como por ejemplo contacto.

Implementation and evidence (L18):

- `scroll-behavior: smooth` on `html`, reset to `auto` under `prefers-reduced-motion: reduce`. No JavaScript: CSS already applies to hash navigation and to Next's `scrollIntoView`, so the header needed no change at all.
- `src/components/ui/reveal.tsx` is the only new piece: a one-shot IntersectionObserver that flips `data-reveal` to `in`. The hidden state is CSS only, and both `prefers-reduced-motion: reduce` and `@media (scripting: none)` reset it, so a block can never stay invisible when motion is unwanted or JavaScript never ran. The component accepts `as` so the plan card stays a `<figure>` instead of becoming a div.
- Applied to the «Qué es Post-Cronos» column (delay 0), the «El recorrido» heading (0), the plan figure (1) and the rooms accordion (1).
- Measured: clicking «La muestra» from the top produced scrollY `0 → 56 → 561 → 722 → 797 → 819 → 822` over ~640 ms, and «Contacto» rests at `contactoTop: 96`, exactly the `scroll-mt-24` offset. Reveal opacity on the journey block went `0 → 0.14 → 0.55 → 0.79 → 0.89 → 0.95 → 0.99` over 820 ms with `attr: in` afterwards, so it is one-shot.
- Two `next/image` warnings found in the dev log and fixed in this same batch: the sticky background handed `fill` an ancestor it does not whitelist (`sticky`), now an `absolute inset-0` layer; and the plan figure declared `sizes="100vw"` while `container-pc` caps it at 78rem, now `(min-width: 78rem) 1136px, 100vw`. Zero occurrences after the fix, checked with the page loaded in a real browser tab.

L19 — Mobile pass, requested verbatim by the user, 14 dic 2026:

> Me gustaría también trabajar en la versión móvil. [...] el hero section al llevarlo a la versión móvil se pierde absolutamente la reacción con el mouse [...] Y el efecto de movimiento que tiene el casco es muy, muy sutil. Habría que incrementarlo un poco para que sea más notorio este efecto como de levitación antigravedad respecto al logotipo Postcronos. Está muy arriba. [...] en la versión móvil el logotipo debería estar un poco más abajo. [...] Después en la sección que es Post Cronos, la imagen que elegimos prácticamente no se ve. Habría que moverla un poco más hacia la derecha, ya que se ve casi puro negro. [...] y después respecto al recorrido [...] las tarjetas de cada sala en la versión móvil se ven como tarjetas. No cumple con el acordeón que creamos para la desktop version. Entonces pensaba aquí crear el mismo tipo de acordeón, pero vertical, o sea que las cartas se abran verticalmente y que estén colapsadas verticalmente, o sea que sean un banner o una barra con la imagen de cada sala y cuando se cliquea que se despliegue verticalmente.

Implementation and evidence (L19):

- `pc-bob-mobile` replaces `pc-bob` below 48rem: `translate3d(-2%, -6.4%, 0) rotate(0.9deg)` on an 8s cycle. Measured travel over a full cycle at 538 CSS px: **17.3px vertical (6.37% of the 271px box) and 3.8px horizontal**, against ~6px before. Reduced motion still holds it still.
- Logotype gained `mt-6` below `md` only; the desktop clamp is untouched.
- Muestra background: mobile veil `bg-void/75` → `bg-void/50`, the `bg-gradient-to-l` scrim became `hidden md:block`, and the image is `object-[62%_30%] md:object-center`. The figure now reads behind the copy at 538px.
- Rooms accordion, one DOM with two presentations. Below `md` the mobile header is an empty `<button aria-expanded aria-controls>` overlay and the whole panel is driven by `openMobile`; the body is a one-cell grid animated `grid-rows-[0fr] → [1fr]` with `motion-reduce:transition-none`, so the bar, the image band, the summary and the CTA grow together without a measured height. From `md` up the body is `md:block` (inert), the button and the CTA are `md:hidden`, and navigation is a `hidden md:block absolute inset-0` overlay link carrying the same `aria-label`, hover and focus handlers as before. One `<img>`, one `<h3>`, one `<p>` per panel.
- Measured at 538 CSS px: panel heights `[464, 78, 78]` with `aria-expanded [true, false, false]`; tapping bar 2 gives `[78, 464, 78]` and `[false, true, false]`; tapping the open header returns all three to `78` and all `false`. The open body's CTA is tabbable, the clipped CTAs are `tabindex="-1"`, and the desktop overlay links report `display: none` below `md`.
- New UI copy approved by the parent: the mobile CTA reads `Conocé la sala`, mirroring the existing `Conocé a la Escuadrona`. It is the only string this batch adds.
- The desktop rendering of the accordion could not be re-checked visually: the app browser panel is pinned at 538 CSS px in this session. Desktop is covered structurally (the `md:` gating above, every previously delivered `md:` utility preserved, compiled-CSS variant order re-checked) on top of the pre-change desktop screenshots.




