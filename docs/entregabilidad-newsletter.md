# Entregabilidad del newsletter — auditoría y recomendaciones (PC-08B)

Alcance: configuración de correo del newsletter de Post-Cronos (`newsletter@postcronos.com`) y del
aviso de contacto. Auditoría de solo lectura sobre el repositorio: no se modificaron datos de
producción, no se envió ningún correo real y no se consultaron paneles externos.

## 1. Resumen ejecutivo y estado

**Verificado en el repositorio:**

- Autenticación de envío delegada en Resend con dominio `postcronos.com` (SPF del subdominio de envío,
  DKIM en `resend._domainkey`, DMARC en `_dmarc`), según el esquema DNS documentado en
  `docs/SETUP-EXTERNAL-SERVICES.md` (estado 11 dic 2026: aplicado y verificado en GoDaddy).
- Remitente y respuesta consistentes por configuración: `NEWSLETTER_FROM_EMAIL="Post-Cronos <newsletter@postcronos.com>"`,
  `NEWSLETTER_REPLY_TO=contacto@postcronos.com`, `CONTACT_TO_EMAIL=contacto@postcronos.com`
  (`env.example`).
- Cabeceras `List-Unsubscribe` y `List-Unsubscribe-Post` (RFC 8058) en las ediciones, con ruta
  `POST /api/newsletter/unsubscribe` sin login y con token firmado (`src/lib/newsletter/mail.ts`,
  `src/app/(site)/api/newsletter/unsubscribe/route.ts`).
- Texto plano equivalente, un solo CTA editorial, imágenes con `alt`, pie con enlaces funcionales y
  HTML con tablas y estilos en línea (`src/lib/newsletter/render.ts`, `src/lib/email/layout.ts`).
- Alta directa (single opt-in) con consentimiento registrado, un solo correo por alta, idempotencia
  de la bienvenida, supresión de `bounced`/`complained`, anti-enumeración y límite de 5 solicitudes
  cada 10 minutos por IP (`src/lib/newsletter/subscribe.ts`,
  `src/lib/newsletter/rate-limit.ts`).
- Cron diario de ediciones y su autorización (`vercel.json`, `src/app/(site)/api/cron/newsletter/route.ts`).

**Requiere acceso externo y queda pendiente:**

- Valores reales y propagación del DNS (SPF, DKIM, DMARC, `send`/`resend`), más el estado de
  verificación del dominio en el panel de Resend.
- Rebotes, quejas, reputación y volumen reales: no hay historial ni webhook suscripto.
- Render real en Gmail, Outlook y Apple Mail (imágenes bloqueadas, modo oscuro, categoría Promociones).
- Comportamiento de la lista en producción: cuántos rebotes/quejas efectivos hubo y qué direcciones
  quedaron suprimidas.

## 2. Autenticación y alineación

| Punto | Evidencia | Estado |
| --- | --- | --- |
| SPF del dominio raíz `@` | Único TXT con `v=spf1 include:spf.improvmx.com ~all`; incluye solo el reenvío de recepción (ImprovMX) | Verificado en repo / valores actuales pendientes de lectura en DNS |
| SPF de envío (subdominio) | `docs/SETUP-EXTERNAL-SERVICES.md`: Resend crea "un SPF/MX en un subdominio de envío"; los CNAME `resend` y `send` están en la lista de registros a no tocar | Pendiente de DNS (valor e inclusión reales) |
| DKIM | TXT en `resend._domainkey` (más CNAME `resend` y `send`), en la lista de registros a no tocar | Pendiente de DNS (selector, clave y verificación en Resend) |
| DMARC | TXT `_dmarc` existe en la zona; política (`p=`), subdominios y reportes no están registrados en el repo | Pendiente de DNS (valor exacto de la política) |
| Dominio verificado en Resend | El procedimiento exige `Domains → Add Domain → postcronos.com` y esperar verificación | A verificar en el proveedor |
| Remitente consistente | `NEWSLETTER_FROM_EMAIL` se lee una sola vez en `readEmailConfiguration()` y se usa como `from` en todos los envíos; las cuatro plantillas comparten `emailHeaderRow`/`emailFooterRow` | Verificado en repo |
| `NEWSLETTER_REPLY_TO` | Se envía como `reply_to` si `RESEND_API_KEY` y `NEWSLETTER_FROM_EMAIL` existen; `contacto@postcronos.com` | Verificado en repo / valor real en Vercel pendiente |

**Alimentación de la alineación DMARC.** El remitente visible y el dominio firmado deben ser
`postcronos.com`. Con DKIM firmado por el dominio raíz y un Return-Path de Resend en un subdominio de
`postcronos.com`, la alineación relajada se cumple aunque SPF solo exista en el subdominio de envío.
Esto es un requisito de diseño, no un valor verificado: hay que confirmar en el panel de Resend qué
dominio firma (`d=`) y qué Return-Path usa cada envío.

**SPF no se toca.** El raíz incluye únicamente `spf.improvmx.com` (necesario para el reenvío de
`contacto@`), y el documento advierte que dos TXT `v=spf1` en el mismo nombre producen `permerror`
(RFC 7208). Un `include` de Resend en el raíz no es necesario si Resend usa su propio subdominio de
envío; si se agrega, tiene que fusionarse en el registro existente y no superar el límite de diez
búsquedas DNS.

## 3. Cabeceras y lista (RFC 8058)

En `editionEmail()` (`src/lib/newsletter/mail.ts`), aplicadas solo a las ediciones (correo masivo), no
a la bienvenida ni al contacto:

```text
List-Unsubscribe: <https://www.postcronos.com/api/newsletter/unsubscribe?token=...>
List-Unsubscribe-Post: List-Unsubscribe=One-Click
```

- La URL se arma con `signToken(address, "unsubscribe", NEWSLETTER_TOKEN_SECRET, now)` sobre
  `NEXT_PUBLIC_SITE_URL` (`origin`), con fallback `${origin}/suscripcion` si falta el secreto.
- `POST /api/newsletter/unsubscribe?token=...` (`route.ts`) no exige sesión, cookie ni autenticación;
  lee el token de la query, ignora el cuerpo (acepta `List-Unsubscribe=One-Click`) y responde JSON con
  200 para `unsubscribed`/`already_unsubscribed`, 400 para token inválido o vencido, 404 para
  `not_found`, 503 si falta configuración y 500 ante falla de almacenamiento.
- `GET` de la misma ruta redirige con 303 a `/suscripcion?estado=...`.
- La baja voluntaria también está en el cuerpo del pie (HTML y texto plano):
  `Gestionar mi suscripción` → `/suscripcion` y `Darte de baja` → la misma URL con token, más
  `mailto:contacto@postcronos.com`.
- En texto plano la edición cierra con `Ir a la web`, `Gestionar mi suscripción` y
  `Para dejar de recibir estos mensajes: <url con token>`.
- Los tokens de baja usan el mismo `NEWSLETTER_TOKEN_SECRET` que las confirmaciones históricas, por lo
  que rotarlo invalida los enlaces ya emitidos.

## 4. Prácticas del contenido

| Práctica | Implementación verificada |
| --- | --- |
| Asunto claro | `editionEmail` usa `edition.content.title` (validado ≤ 140 caracteres en el esquema y en el cron); la bienvenida usa `Ya sos parte de Post-Cronos` |
| Texto plano equivalente | `renderNewsletterText` reproduce título, resumen, bloques (párrafos, títulos, citas, listas, `[Imagen: alt]`, `[Galería: ...]` con epígrafes y créditos), CTA y enlaces del pie |
| Un solo CTA editorial | `renderNewsletterHtml` emite únicamente el botón `Ir a la web` hacia `${origin}/`; sin "Leer en línea" ni botones duplicados |
| Enlaces funcionales del pie | `footerLinks` arma gestión (`/suscripcion`) y baja (`unsubscribeUrl`); el pie agrega `contacto@postcronos.com` salvo en el correo de contacto |
| Imágenes con alt y sin depender de ellas | Toda imagen lleva `alt`, `width`, `height`; las plantillas usan PNG absolutos; el texto plano describe cada imagen y todo el contenido es legible con imágenes bloqueadas |
| HTML compatible | Tablas con `role="presentation"`, estilos en línea, ancho máximo 600 px, `meta color-scheme` y preheader oculto; sin CSS externo ni SVG |
| Sin promesas de ubicación | Ningún texto del repo promete bandeja de entrada ni categoría; se retiró "Leer en línea" en T10 |

Pendiente de verificación real: render en Gmail, Outlook y Apple Mail con imágenes bloqueadas y modo
oscuro, y el comportamiento del preheader (el asunto y el preheader son texto editable en Sanity).

## 5. Clasificación en Gmail (pestañas)

- La pestaña la asigna Google a partir de señales del mensaje y del comportamiento del destinatario.
  No se puede garantizar la pestaña **Principal**; el repositorio no debe prometerlo y ningún texto lo
  hace.
- **Promociones no es spam.** Una edición en Promociones sigue siendo un envío legítimo y entregado.
- Prácticas que ayudan, ya presentes o recomendadas: remitente y nombre visible constantes
  (`Post-Cronos <newsletter@postcronos.com>`), autenticación SPF/DKIM/DMARC alineada, un solo CTA y
  pocos enlaces repetidos (contenido editorial y no plantilla comercial), frecuencia predecible (cron
  diario a las 12:00 UTC = 09:00 ART; una edición por envío), y texto plano equivalente para quienes
  leen sin HTML.
- Señales que dependen del destinatario y no del código: marcar "No es spam", mover a Principal,
  responder o hacer clic. Se fomentan con contenido esperado y baja visible, no con trucos técnicos.

## 6. Alta directa (single opt-in) y riesgos de rebotes/quejas

**Qué cambió y qué implica.** El alta ya no pide confirmación por enlace: `requestSubscription`
valida email y consentimiento explícito y registra `status: "confirmed"` con `consentText`,
`consentVersion: "2026-01"`, `requestedAt`/`confirmedAt` y `source` (por defecto `website`), y envía
una única bienvenida. No se verifica que la persona controle el buzón, así que sube el riesgo de:

- errores de tipeo que generan rebotes duros;
- altas de terceros (direcciones ajenas suscritas sin consentimiento real) que derivan en quejas;
- direcciones descartables o llenas que rebotan o no interactúan.

**Mitigaciones implementadas (verificadas en repo):**

- Supresión: `bounced` y `complained` bloquean la reactivación y cualquier envío;
  `requestSubscription` responde el éxito neutro `{ status: "subscribed" }` sin escribir ni enviar, lo
  que evita enumeración de direcciones. `listConfirmed()` solo entrega `confirmed`.
- Anti-enumeración e idempotencia: dirección ya activa con `welcomeSentAt` devuelve el mismo éxito sin
  correo; dirección activa sin bienvenida reintenta con la clave de idempotencia estable
  `post-cronos:welcome:<email>:<requestedAt>`. `claim` es atómico (insert con `ignore-duplicates` sobre
  `email` y reactivación solo de `pending`/`unsubscribed`), de modo que solicitudes simultáneas
  producen un alta y una bienvenida.
- Baja previa: `unsubscribed` solo se reactiva con una nueva solicitud explícita del formulario.
- Límite de solicitudes: 5 por cada 10 minutos por IP (`x-forwarded-for`, primer valor). Es en memoria
  por proceso y el propio código lo declara como no suficiente en producción: se recomienda un límite
  de borde/WAF si el abuso aparece.
- Un solo correo por alta: la bienvenida es el único mensaje automático; no hay reenvíos ni secuencias.
- Envío de ediciones: reclamación atómica de `sentAt` en Sanity (`setIfMissing` con `ifRevisionID`),
  clave de idempotencia `sha256("edition-send:<slug>:<email>")` por destinatario, y un fallo individual
  no corta el resto (se reporta `sent`/`failed`).

**Limitación conocida y recomendación.** No existe ruta de webhook de Resend: los estados `bounced` y
`complained` (con `bouncedAt`) están modelados y se respetan, pero **nada los escribe hoy**, así que un
rebote o una queja no suprimen automáticamente a la dirección. Se recomienda suscribir el webhook de
Resend (`email.bounced`, `email.complained`, opcionalmente `email.delivered`) hacia una ruta nueva de
Next.js que valide la firma (`svix`/secreto del webhook), busque la dirección normalizada y la pase a
`bounced`/`complained` con la fecha. Ese trabajo es de código y queda fuera de esta auditoría.

## 7. Lista de verificación operativa antes de enviar campañas

**Configuración (una vez, en el entorno de despliegue):**

- [ ] `RESEND_API_KEY`, `NEWSLETTER_FROM_EMAIL`, `NEWSLETTER_REPLY_TO`, `NEWSLETTER_TOKEN_SECRET`,
      `CRON_SECRET`, `NEXT_PUBLIC_SITE_URL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY` definidos en el
      proyecto (no en el repo). Ver plantilla en `env.example`.
- [ ] Secreto generado con el comando documentado, no copiado de un panel:
      `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
- [ ] `CONTENT_SOURCE` y `NEXT_PUBLIC_SITE_URL` corresponden al entorno; `CONTENT_FIXTURES` apagado
      (`npm run check:launch` falla si está activo).
- [ ] Dominio `postcronos.com` verificado en Resend (estado actual visible en el panel).
- [ ] DNS leído en GoDaddy: un solo TXT SPF en `@` (`v=spf1 include:spf.improvmx.com ~all`), SPF/MX del
      subdominio de envío, TXT `resend._domainkey`, CNAME `resend`, CNAME `send`, TXT `_dmarc` con
      política registrada; MX de ImprovMX intactos (no borrar los MX al tocar registros de Resend).
- [ ] Firma DKIM y Return-Path confirmados en un correo de prueba real (cabeceras `Authentication-Results`).

**Base de datos y lista:**

- [ ] Migraciones aplicadas y verificadas: `npm run db:verify` (espera HTTP 200 con la secret key y
      HTTP 401 con la publishable key).
- [ ] Conteo de suscriptores revisado: `select count(*) from public.newsletter_subscribers;` y
      distribución por estado (`pending`, `confirmed`, `unsubscribed`, `bounced`, `complained`).
- [ ] Ninguna dirección en `bounced`/`complained` figura como `confirmed`; recordar que hoy no hay
      webhook que las alimente, así que se revisa manualmente en el panel de Resend.

**Pruebas técnicas antes de programar:**

- [ ] `npm run typecheck` sin errores.
- [ ] `npm test` en verde (incluye `tests/unit/newsletter/email-brand.test.ts`,
      `unsubscribe-route.test.ts`, `send-edition.test.ts`, `backend.test.ts`, `schedule.test.ts`).
- [ ] Cron manual contra un entorno de prueba:
      `curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/newsletter`
      (sin `CRON_SECRET` responde 503; con secreto incorrecto, 401).
- [ ] Baja en un clic probada sobre un correo de prueba: `POST` a la URL de `List-Unsubscribe`
      responde 200 y la dirección queda en `unsubscribed`; repetir el POST devuelve
      `already_unsubscribed` con 200.
- [ ] Correo de prueba real revisado en Gmail, Outlook y móvil: asunto, preheader, imágenes
      bloqueadas, modo oscuro, enlaces del pie funcionales y sin errores de HTML.

**Antes de cada edición:**

- [ ] Título (asunto), resumen (preheader), texto alternativo de portada y de cada imagen completos.
- [ ] Fecha de liberación igual o posterior a la fecha de envío programada; envío en el futuro según el
      cron de las 09:00 ART (ver `docs/guia-editor-newsletter.md`).
- [ ] Acción **Programar edición** ejecutada y **Envío solicitado** con fecha/hora visible.
- [ ] Volumen del envío y frecuencia comunicados al equipo; envío único e irreversible.

## 8. Pendientes externos explícitos

1. **DNS real (GoDaddy):** valores literales de TXT `resend._domainkey`, CNAME `resend`, CNAME `send`,
   TXT `_dmarc` (política `p=`, subdominio `sp=`, direcciones de reporte), SPF/MX del subdominio de
   envío y confirmación de que existe un único SPF en `@`.
2. **Panel de Resend:** estado de verificación de `postcronos.com`, dominio que firma DKIM, Return-Path
   usado, y si hay algún dominio o subdominio de envío adicional.
3. **Reputación y métricas reales:** tasa de rebotes y quejas, volumen enviado, entregas diferidas o
   rechazadas y estado de la cuenta; hoy no hay datos en el repositorio ni panel consultado.
4. **Webhook de rebotes/quejas:** no implementado. Requiere suscribir el evento en Resend y crear la
   ruta receptora (tarea de código separada).
5. **Pruebas en clientes reales:** Gmail, Outlook y Apple Mail con imágenes bloqueadas y modo oscuro;
   clasificación observada de las ediciones (Promociones/Principal) sin garantía.
6. **Buzón de recepción:** el reenvío ImprovMX `contacto@postcronos.com` → `info.postcronos@gmail.com`
   conserva el remitente original y puede caer en spam; su estado actual no se puede verificar desde el
   repo.
