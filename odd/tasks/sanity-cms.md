# Post-Cronos Web — Sanity as the CMS

Replaces the HandCode CMS with Sanity. Builds on the delivered base tracked in `odd/tasks/post-cronos-web.md` (S1–S25); this document supersedes the HandCode-specific parts of its S1 (`No CMS...`), S8 (`API pública de HandCode después`), S15 (`Do not modify HandCode`) and the HandCode provider/tests/docs. Read until `## Log

L3 — User decisions, verbatim:

> lo ideal aqui seria utilizar sanity como CMS. pero construir el admin de igual forma dentro de postcronos. y ejecutar todo desde postcronos. asi el administrados maneja todo desde una sola plataforma que seria la web de postcronos. es posible hacerlo?

> Sólo copy editorial / Editable: headings, párrafos, citas, labels de sección, CTA. En código: labels de inputs, consentimiento, estados y errores.

Decided: admin = embedded Sanity Studio at `/studio` inside this Next app (same deploy/domain, Sanity login required) plus the send action; not a hand-built editor over the Content API. Copy scope = editorial copy only.` before working.

## Specs

S26 — Sanity replaces HandCode. `No vamos a usar el Handcode CMS, sino que vamos a implementar Sanity como CMS para postcronos.` Remove the HandCode provider, its env vars (`HANDCODE_CMS_URL`, `HANDCODE_REVALIDATE_SECONDS`), its tests and docs. `CONTENT_SOURCE` accepts `sanity` and `local` only; `local` seeds stay as the dev/test source and never become a silent production fallback. No parallel CMS, no second content store.

S27 — Sanity Studio lives in this repo. Embedded at `/studio` through `next-sanity`, schemas under `src/sanity/schemas`, dataset from env (`NEXT_PUBLIC_SANITY_PROJECT_ID`, `NEXT_PUBLIC_SANITY_DATASET`, `NEXT_PUBLIC_SANITY_API_VERSION`), read token only if the dataset is private, write token never in the client.

S28 — Landing, Post-Cronos section. `En el landing page debería poder modificarse el la sección que es post cronos, el texto. Todo texto debería poder ser modificado: título, subtítulo, texto, esto que destaca, esto destacado como la cita de Duny Rabbi y lo de la fecha, lo de la sede también.` Section heading, paragraphs, quote + attribution, date label, venue label and value, `Fecha`/`Sede` labels, closing line and visit info are editable. `También podría ser modificable la imagen de background de la sección que es Post Cronos.` The section background image and its alt are editable.

S29 — Landing, journey block. `El texto sobre la primera imagen, sí debería ser modificable.` The journey heading and its dossier text are editable, and the journey image with its alt is editable too.

S30 — Landing, rooms accordion. `lo que el texto que tiene cada card dentro del acordeón cuando se abre cada card aparece un texto. Ese texto, bueno, y el título de cada card deberían ser modificables.` Each room's title and summary (the text revealed when its card opens), its image, alt and order are editable; the room number prefix (`siteSettings.roomNumberLabel`) and the `Conocé la sala` CTA are editable copy.

S31 — Landing, Escuadrona intro. `en cuanto a la escuadrona también debería ser modificable el título, el texto.` Heading, intro text and CTA label are editable.

S32 — Landing, newsletter section. `en lo del newsletter también el título, todo lo que sea texto, todo lo que sea copy siempre debe ser modificable.` Section heading, intro, list heading, CTA label and subscribe form copy are editable.

S33 — Landing, contact section. `Lo mismo para contacto. Copy se puede modificar.` Contact heading, lede and mailto lead-in are editable. Per the scope decided in L3 (editorial copy only), form labels, topic options, consent and status/error messages stay in code.

S34 — Escuadrona page copy. `Después dentro de la página la escuadrona, lo mismo. Todo lo que sea copy, título, subtítulos.` Eyebrow, page heading, intro, Hora French role label, team grid heading and lede and the credits heading are editable. Per L3 (editorial copy only), the pending-note sentence, the `{n} personas` counter and the empty-state sentence stay in code.

S35 — Escuadrona page imagery. `Aquí también súper importante lo que sean imágenes. Tanto imágenes de background como imágenes de las personas debe ser modificable.` The page background image(s) and every person photograph (`image`, alt, width, height) are editable Sanity images with hotspot.

S36 — Team grid cards. `la parte donde dice quiénes construyen Post Cronos, donde está este grid con cada uno de las personas, la card completa debe ser modificable, ya sea tanto en texto como en imagen.` Each member card's name, role, statement, photograph, card ratio, optional links, featured flag and order are editable as one `teamMember` document.

S37 — Escuadrona process gallery. `Toda la imágenes, la selección de fotografías que se realice debe ser modificable. Todo lo que dice proceso, título, título, subtítulo y el carrusel que se haga con imágenes, las imágenes deben ser modificables.` The process section title and subtitle are editable copy, and the gallery is an ordered `processPhoto` collection (image, alt, dimensions, caption, credit, optional `roomSlug`) so any selection and order of photographs can be published without a code change.

S38 — Credits. `en la parte de créditos también el orden debe ser modificable en este caso.` Credits are editable entries (group label + name) held in an ordered list in Sanity; the rendered order is the editor's order.

S39 — Newsletter page. `Y después en newsletter lo mismo, copy de todo, la página debe ser modificable.` Newsletter page heading, intro, confirmation note, archive heading, edition page labels and edition closing/manage sentence are editable. Per L3, counts, empty states, form copy and error/status messages stay in code.

S40 — Newsletter managed from Sanity. `la parte del newsletter hay que agregar toda la funcionalidad para poder manejar el newsletter desde Sanity. ¿Es posible?` Yes, split by responsibility: editions (title, slug, excerpt, cover, Portable Text body, `releasedAt`, `sentAt`, SEO) are authored in Sanity and read through the provider; the release boundary of S10 still hides any edition whose `releasedAt` is in the future from every public surface; subscribers and consent records stay in Supabase (`newsletter_subscribers`, RLS, zero public policies) — never in Sanity, which has no row-level access control for personal data; delivery goes through the existing Resend client on the server. Sending an edition is a protected server operation with duplicate-send prevention that stamps `sentAt` in Sanity, offered per the route decided in L2. No invented editions or recipients; unconfigured credentials render the existing explicit not-configured states (S14).

S41 — Images and caching. Sanity images are served from `cdn.sanity.io` (`next/image` remote pattern); the provider resolves image URLs plus dimensions from `asset->metadata.dimensions`. Content reads are tagged/cached with a positive revalidate window and an authenticated revalidation webhook (`/api/revalidate/sanity`) so publishing in Sanity refreshes the site without a rebuild.

S42 — Verification and docs. Schema validation (Zod) still gates every document before it reaches a component; tests cover schema mapping, provider selection (`sanity`/`local`), release filtering and the send guard with a stubbed client. `env.example`, `README.md` and `docs/` describe Sanity instead of HandCode. No fabricated content (S13); missing credentials documented, not simulated (S14).

S43 — Newsletter image grids. `en el newsletter el original tiene esta forma de organizar las imagenes: [...] pero en el actual que modificamos en sanity se ve: [...] se puede modificar la organizacion de las imagenes? no supe como hacerlo desde sanity dashboard.` The edition body gains a gallery block so editors arrange photographs like the original Substack issue: a `newsletterGallery` Portable Text object with `columns` (`2` or `3`) and an ordered `images` array (2–9 items, each with asset, alt, optional caption and required credit). The web edition renderer shows it as a 2- or 3-column grid with one caption/credit line; the email renderer shows a table grid (HTML) and one line per gallery (text). Provider and send-path converters map the same node. The single-image block stays full width.

## Tasks

| ID | Task | Specs | Route | Commit | State |
|---|---|---|---|---|---|
| T1 | Sanity foundation: deps installed; `/studio` route, route groups, env wiring | S26, S27 | inline + writer | e65fd9a, 51be583 | done |
| T2 | Sanity schemas + studio config (singletons, documents, Portable Text body, structure, vision) | S27, S40 | writer | 51be583 | done |
| T3 | Provider: GROQ queries, document→Zod mapping; HandCode provider/test removed | S26, S41, S42 | inline | e65fd9a, 4adbb71 | done |
| T4 | Content model extension: page-copy singletons, credits order, new copy fields, process copy, seeds | S28–S40 | inline | e65fd9a, 27aeaa7 | done |
| T5 | Landing wired to new copy fields (`/`) | S28–S33 | inline | e65fd9a, 27aeaa7 | done |
| T6 | Escuadrona page wired: copy, background image, team, process gallery, credits order | S34–S38 | inline | e65fd9a, 27aeaa7 | done |
| T7 | Newsletter pages wired to Sanity copy and Portable Text editions | S39, S40 | inline | e65fd9a | done |
| T8 | Newsletter sending from `/studio`: send action, protected send route, duplicate-send guard, `sentAt` stamp | S40 | writer | 38b682c | done |
| T9 | Revalidation webhook + `next.config.ts` Sanity image pattern | S41 | inline | 38b682c | done |
| T10 | Seed script (upload `public/` assets + seed documents), docs, env.example, tests, verification | S42 | writer | 4adbb71, 27aeaa7 | done |
| T11 | Newsletter gallery block: Sanity object, Zod block, provider + send converters, web grid, email table, tests, docs | S43 | writer | — | pending |

## Log

L3 — User decisions, verbatim:

> lo ideal aqui seria utilizar sanity como CMS. pero construir el admin de igual forma dentro de postcronos. y ejecutar todo desde postcronos. asi el administrados maneja todo desde una sola plataforma que seria la web de postcronos. es posible hacerlo?

> Sólo copy editorial / Editable: headings, párrafos, citas, labels de sección, CTA. En código: labels de inputs, consentimiento, estados y errores.

Decided: admin = embedded Sanity Studio at `/studio` inside this Next app (same deploy/domain, Sanity login required) plus the send action; not a hand-built editor over the Content API. Copy scope = editorial copy only.

L1 — User request, verbatim (CMS switch + section-by-section editability):

> Hey Chat, hemos cambiado de opinión. No vamos a usar el Handcode CMS, sino que vamos a implementar Sanity como CMS para postcronos. Entonces necesito adaptar el proyecto y definir qué cosas se van a modificar desde Sanity de este proyecto. Ya creé el proyecto en Sanity. Puedo sacar las, bueno, tengo todo creado. Solamente falta empezar a conectarlo, planear primero qué es lo que se va a modificar y, bueno, adaptarlo todo para que funcione con Sanity. Y olvidarnos un poco ahora del CMS de Handcode

> Okay, section por sección diciéndote qué es lo que se debería modificar o no. Bueno, de las secciones que tenemos listas por lo menos. En el landing page debería poder modificarse el la sección que es post cronos, el texto. Todo texto debería poder ser modificado: título, subtítulo, texto, esto que destaca, esto destacado como la cita de Duny Rabbi y lo de la fecha, lo de la sede también. Todo eso debería ser modificable. También podría ser modificable la imagen de background de la sección que es Post Cronos. Después, en lo siguiente, textos. El texto sobre la primera imagen, sí debería ser modificable. También lo que el texto que tiene cada card dentro del acordeón cuando se abre cada card aparece un texto. Ese texto, bueno, y el título de cada card deberían ser modificables. Luego en cuanto a la escuadrona también debería ser modificable el título, el texto. Aquí es sencillo, así que bueno, el texto y el título. Luego en lo del newsletter también el título, todo lo que sea texto, todo lo que sea copy siempre debe ser modificable. Lo mismo para contacto. Copy se puede modificar. Se debe poder modificar. Después dentro de la página la escuadrona, lo mismo. Todo lo que sea copy, título, subtítulos. Aquí también súper importante lo que sean imágenes. Tanto imágenes de background como imágenes de las personas debe ser modificable. También en la parte donde dice quiénes construyen Post Cronos, donde está este grid con cada uno de las personas, la card completa debe ser modificable, ya sea tanto en texto como en imagen. Después, bueno, lo mismo. Toda la imágenes, la selección de fotografías que se realice debe ser modificable. Todo lo que dice proceso, título, título, subtítulo y el carrusel que se haga con imágenes, las imágenes deben ser modificables. Después en la parte de créditos también el orden debe ser modificable en este caso. Y después en newsletter lo mismo, copy de todo, la página debe ser modificable. Y aquí, bueno, la parte del newsletter hay que agregar toda la funcionalidad para poder manejar el newsletter desde Sanity. ¿Es posible?

L4 — Independent verification of `a540f64..4adbb71` (gentle-ai-verify), 14 dic 2026:

- S26–S29, S31–S33, S35–S42 met; typecheck exit 0, vitest 12 files / 89 tests, build exit 0 with the full route table (`/studio/[[...tool]]`, `/api/newsletter/send`, `/api/revalidate/sanity`), seed refuses without env and writes nothing.
- Two gaps found and fixed in the parent: S30's room number prefix was hardcoded -> added `siteSettings.roomNumberLabel` (schema, GROQ, seed, `AccordionGallery.numberLabel`, `/salas/[slug]`); S34's "count/pending/empty copy editable" contradicted L3 -> spec corrected to keep status copy in code. Also removed stale HandCode comments, dropped the unused `slug` projection on `teamMember` and made the seed use `createIfNotExists` for newsletter editions so a re-seed never overwrites `sentAt`/`sendRequestedAt`.
- Advisory kept by design: `/api/newsletter/send` has no caller secret; authorization is the `sendRequestedAt` flag an editor sets in Sanity, so the worst an outsider can do with a slug is trigger a send an editor already authorized.

L2 — Pending decisions (asked of the user before T2/T4 freeze the copy scope and T8 starts):

- Newsletter sending route: (a) `Enviar edición` document action inside Sanity Studio calling a protected Next route, (b) protected route only (manual/cron), (c) authoring only, no send yet.
- Copy scope: (a) all visible copy including form labels, buttons and CTA labels; (b) editorial copy only, keeping technical/status/error messages and aria labels in code.
- Credentials: Sanity project id, dataset name and API version; a writer token only for running the seed script.

L5 — Verification and review, 14 dic 2026:

- Parent checks after the L4 fixes: `npm run typecheck` exit 0; `npx vitest run` 12 files / 89 tests passed; `npm run build` exit 0, route table lists `/studio/[[...tool]]`, `/api/newsletter/send`, `/api/revalidate/sanity` and every site route; `npm run seed:sanity` exits 1 with the missing variables and writes nothing.
- Native review (`gentle_review_run`, base `a540f6408f3081090685687f2f851c9ea4a7d0d0`, committed-only, lenses risk/resilience/reliability/readability) stopped at preflight with `lens_context_budget_exceeded`: the whole branch (5 commits, ~3.6k lines including the Sanity dependency lockfile and the route-group moves) does not fit one reviewer context, no authority was created, and the provider gives `next_action: stop`. A native review needs smaller candidates (one commit or slice per transaction). The independent verifier (L4) covered S26–S42 in the meantime.
- Branch `feat/sanity-cms`: e65fd9a, 51be583, 38b682c, 4adbb71, 27aeaa7. Not pushed.
- Still external: real Sanity project id/dataset and a write token for the first seed, plus CORS origin and publish webhook in the Sanity project; no live Sanity/Resend/Supabase call has been made.

L6 — User request, verbatim (newsletter image layout):

> ok otra cosa en el newsletter el original tiene esta forma de organizar las imagenes: [captura Substack: banner, 1 foto, fila de 3, fila de 2, fila de 2] pero en el actual que modificamos en sanity se ve: [captura: imágenes apiladas a ancho completo] se puede modificar la organizacion de las imagenes? no supe como hacerlo desde sanity dashboard.

Cause: the block union only had single full-width `image` blocks. Decision: add an ordered `newsletterGallery` block (2 or 3 columns) instead of free-form layout markup; reordering stays drag-and-drop in the Studio body array.
