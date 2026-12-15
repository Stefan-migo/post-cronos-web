# newsletter-scheduling

Implementa el envío programado del newsletter (Modelo B): el editor deja la edición como borrador con fecha
de envío programada y un cron de Vercel la publica y la envía en la misma pasada.

## Specs

S1. "me parece bien utilizar el cron de vercel por ahora."

S2. "existe la posibilidad de dejar la nueva publicacion lista en sanity y que el cron ejecute tanto la
publicacion como el envio del email? que ocurra todo eso en el mismo cron?"

S3. "o sea que el editor pueda programar el release de una nueva edicion del newsletter y que al mismo
tiempo se haga el envio del correo a todos los suscriptos?"

S4. "si perfecto me hace mucho sentido. implementalo. y luego explicame como utilizarlo para hacer una
prueba"

## Tasks

- T1 (S1-S3) Sanity: campo `sendAt` y acciones «Programar edición» / «Cancelar programación» — inline — commit: 5b49939
- T2 (S1-S3) Scheduler: `src/lib/newsletter/schedule.ts`, `/api/cron/newsletter`, `vercel.json` — inline — commit: 8a77626
- T3 (S1-S4) Tests, `env.example`, docs y guía de prueba — inline — commit: becd851

## Log

L1 (usuario): "si perfecto me hace mucho sentido. implementalo. y luego explicame como utilizarlo para hacer una prueba"

L2 (decisiones acordadas antes de implementar): Modelo B. Campos existentes `releasedAt` (fecha de
liberación), `sendRequestedAt` (sello de autorización del Studio), `sentAt` (sello del envío). Se agrega
`sendAt` (fecha de envío programada). El cron valida `CRON_SECRET`, publica los borradores due con la
Actions API de Sanity (`sanity.action.document.publish` + `ifDraftRevisionId`, validando campos
obligatorios server-side) y luego llama a `sendEdition`. Si `releasedAt` falta o es anterior al envío, se
normaliza a la hora del envío para que el portón `sentAt <= releasedAt` no deje la edición oculta.

L3 (verificación independiente, gentle-ai-verify): primer pase con 2 blockers y 3 advisories. Corregidos: la
acción «Cancelar programación» limpia `sendRequestedAt` en borrador y publicado existentes; la validación
del Studio iguala los límites del servidor (título 140, slug 120, resumen 400, SEO 70/180, cuerpo); el
servidor valida el cuerpo (alt/epígrafe/crédito, galería 2-3 columnas y 2-9 imágenes, bloques conocidos);
GROQ compara con `dateTime()`; el patch de `releasedAt` usa `ifRevisionID`. Segundo pase: los 5 puntos
resueltos, sin blockers. `npm run typecheck` OK; `npm test` 130/130; `npm run build` OK.

L4 (revisión nativa RDD, lineage review-6fa4d5255adfce1b): hallazgo CRITICAL R3-001 (un borrador vencido
obsoleto podía pisar una edición publicada ya enviada y duplicar el envío). Corrección acotada en commit
d9e9e36: antes de publicar un borrador se consulta `sentAt` de su contraparte publicada y se omite con
`published_already_sent`. Validación dirigida aprobada; autoridad quemada con `acknowledge-approved`.
`npm run typecheck` OK; `npm test` 131/131.
