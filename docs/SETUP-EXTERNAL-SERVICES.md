# Configuración de servicios externos

Checklist para dejar listas las cuentas antes de que `post-cronos-cms` esté operativo. Cada sección dice
**para qué sirve**, **para qué no sirve** y **qué credenciales produce**.

## Quién hace qué

| Servicio | Rol | Lo usa |
| --- | --- | --- |
| **Supabase** | Base de datos. Suscriptores, consentimientos, estados, fechas. | La web (servidor) y el CMS |
| **Resend** | Cartero: entrega correos. No guarda la lista, no es un buzón. | La web (servidor) |
| **Cloudflare R2** | Depósito de archivos (fotos, portadas). | El CMS escribe; la web sólo lee |
| **GoDaddy** | DNS y recepción de correo de `@postcronos.com`. | Nadie desde el código |

La regla que ordena todo: **la web nunca escribe archivos ni recibe correo**. Escribe en Supabase, lee
imágenes de R2 y le pide a Resend que entregue. Las credenciales de escritura de R2 viven en el CMS, no
acá.

## 1. Archivo de entorno

Sí: **un solo `.env.local`** en la raíz del proyecto. Es la convención de Next.js, ya está en
`.gitignore` y no se commitea nunca. No hace falta ningún `tmp/supabase.env`.

```dotenv
# --- Contenido -------------------------------------------------------------
CONTENT_SOURCE=local
NEXT_PUBLIC_SITE_URL=https://www.postcronos.com
NEXT_PUBLIC_SANITY_PROJECT_ID=<project id>
NEXT_PUBLIC_SANITY_DATASET=production
NEXT_PUBLIC_SANITY_API_VERSION=2026-12-01
# SANITY_API_WRITE_TOKEN=<token de escritura, sólo servidor>
# SANITY_REVALIDATE_SECRET=<secreto del webhook>
# SANITY_REVALIDATE_SECONDS=300

# --- Supabase (base de datos) ---------------------------------------------
SUPABASE_URL=https://<ref>.supabase.co
SUPABASE_SECRET_KEY=<sb_secret_...>        # antes llamado service_role
# SUPABASE_PUBLISHABLE_KEY=<sb_publishable_...>  # antes llamado anon, sólo para verificar RLS
# Sólo para aplicar migraciones, la app no la usa en runtime:
SUPABASE_DB_URL=postgresql://postgres.<ref>:<password>@<host>:5432/postgres

# --- Resend (envío de correo) ---------------------------------------------
RESEND_API_KEY=re_...
NEWSLETTER_FROM_EMAIL="Post-Cronos <newsletter@postcronos.com>"
NEWSLETTER_REPLY_TO=contacto@postcronos.com
CONTACT_TO_EMAIL=contacto@postcronos.com
# Generá 32 bytes: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
NEWSLETTER_TOKEN_SECRET=<hex de 64 caracteres>

# --- Medios (cuando exista R2) --------------------------------------------
# MEDIA_PUBLIC_BASE_URL=https://media.postcronos.com

# --- Sólo desarrollo ------------------------------------------------------
# SUBSCRIBER_STORE_PATH=.data/subscribers.json
# CONTENT_FIXTURES=0
```

Reglas duras:

- Sólo las variables con prefijo `NEXT_PUBLIC_` llegan al navegador. `SUPABASE_SERVICE_ROLE_KEY`,
  `RESEND_API_KEY` y `NEWSLETTER_TOKEN_SECRET` no llevan ese prefijo **a propósito**: si alguna vez
  aparece una con ese prefijo, está mal.
- Si una clave se filtra (se pega en un chat, se commitea, se muestra en una captura), se **rota** en el
  panel del servicio. No alcanza con borrar el mensaje.
- Ningún archivo del repositorio debe contener un secreto. Ni `docs/`, ni tests, ni ejemplos.

## 2. Supabase — base de datos

**Para qué**: guardar la lista de suscriptores con su consentimiento y su estado. Nada de contenido
editorial: los textos viven en el CMS.

**Configuración**:

1. Entrar al proyecto de Post-Cronos en Supabase.
2. **Settings → API**: copiar `Project URL` → `SUPABASE_URL`; copiar la **secret key** (`sb_secret_...`)
   → `SUPABASE_SECRET_KEY`. Es la que antes se llamaba `service_role`; la **publishable key**
   (`sb_publishable_...`, antes `anon`) NO sirve para escribir. `SUPABASE_JWKS_URL` no se usa: sirve para
   verificar JWT de sesiones y este sitio no tiene sesiones.
3. **Settings → Database → Connection string → Session pooler**: copiar la URI completa con la password
   del proyecto → `SUPABASE_DB_URL`.
4. Aplicar la migración versionada:

   ```bash
   npx supabase db push --db-url "$SUPABASE_DB_URL"
   ```

   El archivo es `supabase/migrations/20261210120000_newsletter_subscribers.sql`.

5. Verificar (las dos consultas están al final del archivo de migración):
   - RLS activo y **cero políticas** sobre `newsletter_subscribers`.
   - `select count(*) from public.newsletter_subscribers;`

**Lección del primer intento**: el proyecto no otorga por defecto los privilegios de `public` al rol
`service_role`, así que la tabla respondió `42501 permission denied` con la secret key. Se corrigió con
una segunda migración (`..._newsletter_subscribers_grants.sql`) que otorga los privilegios de forma
explícita e idempotente. **Nunca se edita una migración ya aplicada**: se agrega otra.

Resultado de `npm run db:verify`:

```text
1) Secret key: existe la tabla y responde      → HTTP 200, filas totales: 0
2) Publishable key: la lista NO es pública     → HTTP 401, filas visibles: 0
```

**Por qué la tabla es segura**: RLS activo sin políticas significa que nadie con la clave `anon` puede
leer ni escribir; sólo la `service_role`, que se usa únicamente del lado del servidor. Aunque la `anon`
key sea pública (lo es por diseño), la lista no se puede enumerar.

**Mismo proyecto que el CMS**: correcto y previsto. La tabla vive en `public`, no en el esquema `cms`
del CMS, así que no se pisan. Si más adelante el CMS necesita leer suscriptores, se le da su propia
política, no la service role.

## 3. Resend — envío de correo

### Para qué lo vamos a usar

Resend entrega mensajes. En Post-Cronos hay exactamente **cuatro** mensajes:

| Mensaje | Cuándo | Destinatario |
| --- | --- | --- |
| Confirmación de suscripción | Alguien completa el formulario | Esa persona |
| Bienvenida | Cuando confirma el enlace | Esa persona |
| La edición del newsletter | Cuando editorial publica | Toda la lista confirmada |
| La consulta de contacto | Alguien usa el formulario de prensa/sponsors | El equipo de Post-Cronos |

### Para qué **no** lo vamos a usar

- **No es un buzón.** Resend no recibe correo. `contacto@postcronos.com` se recibe en GoDaddy (o donde
  esté el MX), no en Resend.
- **No es la lista de suscriptores.** La lista vive en Supabase. Resend tiene su propia función de
  "Audiences/Broadcasts" y podríamos usarla, pero entonces habría dos listas que se desincronizan. Una
  sola verdad: Supabase manda, Resend transporta.
- **No decide cuándo se publica una edición.** El envío y la liberación pública (48 h después) los
  controla nuestro código. Si esa lógica viviera en Resend, no podríamos garantizar que una edición no se
  filtre antes de tiempo. Esa es la razón de fondo, no una preferencia.
- **No es "automatizaciones" en el sentido de un CRM.** El único mensaje automático es la bienvenida.
  Todo lo demás lo dispara una persona (publicar) o una acción del suscriptor (confirmar, darse de baja).

### Cómo configurarlo

1. Crear cuenta en [resend.com](https://resend.com) con el correo del equipo.
2. **API Keys → Create API Key**, permiso de envío. Copiar a `RESEND_API_KEY`.
3. **Domains → Add Domain** → `postcronos.com`. Resend muestra los registros DNS que hay que crear
   (típicamente un DKIM en `resend._domainkey`, un SPF/MX en un subdominio de envío, y DMARC
   recomendado). Se copian **tal cual** en GoDaddy.
4. Esperar la verificación (minutos u horas según el DNS).
5. Definir remitente: `newsletter@postcronos.com` para el newsletter, `contacto@postcronos.com` para
   responder. Ambos sobre el dominio verificado.

> **Cuidado al tocar el DNS**: los registros de Resend son para **enviar**. Los MX que ya tenga GoDaddy
> son para **recibir**. No hay que borrar ni reemplazar los MX existentes: si se quitan, dejan de llegar
> los correos a `@postcronos.com`.

## 4. Correo `contacto@postcronos.com` direccionado a Gmail

**Se hace en GoDaddy, no en Resend.** Resend no recibe.

Situación verificada el 11 dic 2026: Post-Cronos **no tiene** Google Workspace (los cinco MX
`aspmx.l.google.com` que había puesto GoDaddy apuntaban a un buzón inexistente), y el plan gratuito de
**Zoho no expone POP/IMAP**, así que Gmail no puede traer el correo desde ahí. La solución es un
**reenvío puro por MX**, sin buzón: lo hace ImprovMX.

### Esquema final del DNS de correo

Borrar (7 registros):

| Tipo | Nombre | Datos |
| --- | --- | --- |
| MX | `@` | `mx.zoho.com` (10) |
| MX | `@` | `mx2.zoho.com` (20) |
| MX | `@` | `mx3.zoho.com` (50) |
| TXT | `@` | `zoho-verification=...zmverify.zoho.com` |
| TXT | `dc-8e814c8572._spfm` | `v=spf1 include:zohomail.com include:dc-8e814c8572._spfm.postcronos.com ~all` |
| TXT | `dc-8e814c8572._spfm` | `v=spf1 include:zohomail.com ~all` |
| TXT | `zmail._domainkey` | `v=DKIM1; k=rsa; p=MIGf...` |

Los dos TXT en `_spfm` son dos registros SPF en el mismo nombre, que por RFC 7208 produce `permerror`.
Se borran junto con el include que los referencia.

Agregar (2 registros):

| Tipo | Nombre | Datos | Prioridad |
| --- | --- | --- | --- |
| MX | `@` | `mx1.improvmx.com` | 10 |
| MX | `@` | `mx2.improvmx.com` | 20 |

Modificar (1 registro): el TXT de SPF en `@` queda así, con un solo registro y sin los includes de Zoho:

```text
v=spf1 include:spf.improvmx.com ~all
```

No tocar: `A @` (WebsiteBuilder), `NS @` (ns55/ns56), `CNAME resend`, `CNAME send`, `CNAME www`,
`CNAME _domainconnect`, `SOA @`, `TXT resend._domainkey` y `TXT _dmarc`.

El verificador de ImprovMX compara cadenas literales: si marca la SPF en rojo pidiendo su versión larga
(que arrastra los `include` de Zoho), es cosmético. Lo que importa es que exista **un solo** registro
SPF y que contenga `include:spf.improvmx.com`.

1. ImprovMX → **Aliases**: `contacto@postcronos.com` → `info.postcronos@gmail.com`.
2. GoDaddy → **DNS**: agregar los dos MX de ImprovMX y después borrar los tres de Zoho (en ese orden,
   así no hay ventana sin MX).
3. Reemplazar el TXT de SPF del `@` y borrar los cuatro registros de Zoho restantes.
4. ImprovMX → **Check again**, y mandar un correo de prueba desde una cuenta que no sea el Gmail de
   destino.

**Estado 11 dic 2026: aplicado y verificado.** GoDaddy quedó con 13 registros: los 8 de base, los 2 MX
de ImprovMX, el SPF `v=spf1 include:spf.improvmx.com ~all`, el DKIM de Resend y el DMARC. ImprovMX
muestra en verde los dos MX y el SPF. Todos los registros de Zoho fueron eliminados.

Nota honesta: el reenvío conserva el remitente original, así que algunos mensajes pueden caer en spam
en el Gmail de destino. ImprovMX aplica SRS para que el SPF sobreviva al salto.

Alternativa estratégica: **Cloudflare Email Routing** también es gratuito y más robusto, pero exige
mover los nameservers a Cloudflare y recrear toda la zona. Tiene sentido el día que el sitio se hostee
ahí.

Detalle importante: **recibir y enviar son cosas separadas y no compiten.**

| Función | Registros DNS | Quién lo maneja |
| --- | --- | --- |
| Recibir `contacto@` y reenviar a Gmail | **MX** | ImprovMX |
| Enviar como `contacto@` desde la web | **SPF + DKIM** | Resend |

Los dos conviven en la misma zona DNS. Configurar Resend no rompe el reenvío, y configurar el reenvío no
rompe los envíos… con una excepción: hay que asegurarse de no tener **dos** registros SPF en el mismo
nombre (TXT `v=spf1`), porque se invalidan mutuamente. Si GoDaddy ya tiene un SPF en el dominio raíz,
se fusiona en uno solo en lugar de agregar otro.

**Responder desde Gmail con la dirección del dominio** (opcional): Gmail → Configuración → Cuentas →
"Enviar como" → agregar `contacto@postcronos.com` usando SMTP. Resend ofrece credenciales SMTP para este
caso. Sin esto, cuando el equipo responda lo hará desde la dirección de Gmail; el correo igual llega,
pero no queda "desde contacto@".

## 5. Almacenamiento de imágenes — Supabase Storage

**Para qué**: guardar las imágenes (fotos del proceso, portadas, fotos de las salas, originales del hero)
y servirlas por una URL estable.

**Por qué no Cloudflare R2**: R2 exige cargar un método de pago sólo para activar el servicio, y la
cuenta titular es de Post-Cronos, no del desarrollador. **Supabase Storage no pide tarjeta** en el plan
gratuito, ya es el mismo proyecto que la base y no agrega proveedor, credencial ni panel nuevo.

**Reparto de responsabilidades** (esto es lo que evita problemas):

- El **CMS** sube archivos: tiene la secret key.
- La **web** sólo lee URLs públicas: no necesita ninguna clave.

Si la web tuviera permiso de escritura, una vulnerabilidad en el sitio permitiría escribir en el depósito.
No lo necesita, así que no lo tiene.

**Estado 11 dic 2026: bucket creado y verificado** por la migración
`supabase/migrations/20261211120000_storage_media_bucket.sql`.

| Propiedad | Valor |
| --- | --- |
| Bucket | `media` |
| Público para lectura | sí (`/storage/v1/object/public/media/...` sin credenciales) |
| Escritura | sólo con la secret key; `storage.objects` tiene RLS y ninguna política |
| Límite por archivo | 10 MB |
| Tipos permitidos | `jpeg`, `png`, `webp`, `avif`, `svg+xml` |

Pruebas ejecutadas contra el proyecto real: subida con secret key → 200; lectura anónima del mismo
archivo → 200 con `image/png`; subida anónima → **400**; borrado anónimo → **400**; limpieza correcta.

URL base para la web:

```dotenv
MEDIA_PUBLIC_BASE_URL=https://<project-ref>.supabase.co/storage/v1/object/public/media
```

Con eso, el adaptador puede exigir que las URLs editoriales provengan de ese origen y rechazar
cualquier otro, en vez de aceptar "cualquier https".

**Detalle operativo que el CMS tiene que respetar**: el endpoint público **cachea** según el
`Cache-Control` de la subida. Con `max-age=60`, reemplazar un archivo por otro con el mismo nombre tarda
hasta un minuto en verse. Dos formas de evitarlo:

1. Nombres versionados o con hash (`proceso/taller-01-20261211.webp`) en vez de sobrescribir.
2. Subir con `cache-control: no-cache` si se necesita reemplazo inmediato.

**Cuándo migrar a R2**: sólo si el tráfico o el volumen superan el plan de Supabase. R2 no cobra egreso
y da 10 GB gratis, pero requiere la tarjeta del titular del proyecto. El día que se migre, cambia el
bucket y `MEDIA_PUBLIC_BASE_URL`; el sitio no se toca.

## 6. Orden de ejecución

**Ahora, sin depender del CMS**:

1. `service_role` de Supabase en `.env.local` y aplicar la migración.
2. Verificar RLS y conteo.
3. Verificar el dominio en Resend y cargar los registros DNS.
4. Crear el reenvío `contacto@postcronos.com` → Gmail en ImprovMX y cargar sus MX en GoDaddy.
5. Aceptar la política de privacidad revisada (sigue pendiente del lado legal).

Con 1 a 4, la suscripción real funciona de punta a punta: alguien se suscribe, recibe confirmación,
confirma, recibe bienvenida, y queda en Supabase.

**Cuando Sanity esté operativo**:

6. Configurar el proyecto y el dataset en `.env.local` y agregar el origen del sitio en CORS.
7. Cargar los seeds y las imágenes locales con `npm run seed:sanity` y verificar los recuentos.
8. Apuntar `CONTENT_SOURCE=sanity` y configurar el webhook `POST /api/revalidate/sanity` con
   `SANITY_REVALIDATE_SECRET`.
9. Verificar el envío de ediciones desde la acción «Enviar edición» del Studio con `RESEND_API_KEY`,
   `SANITY_API_WRITE_TOKEN` y `NEWSLETTER_TOKEN_SECRET`.

## 7. Notas ya decididas

- **Newsletter desde cero.** Las suscripciones que existen hoy en Substack son de prueba y **no se
  importan**: no hay CSV que migrar, no hay re-confirmación que hacer y no hay riesgo de consentimiento
  ajeno. La lista arranca vacía y cada alta nueva es la definitiva. Substack se usa sólo como escaparate
  hasta que se libere.
- **Release de 48 h** entre el envío y la publicación pública. El portón lee el timestamp editorial; no
  hay un 48 escrito en el código.
- **TTL**: 300 s para contenido editorial, 60 s para las rutas del newsletter. Se revisa cuando se defina
  el hosting y su capacidad de invalidación.
- **Preview de ediciones**: la opción elegida es la del CMS (HC-03). No se implementa una URL con token
  mientras tanto.
