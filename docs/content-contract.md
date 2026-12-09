# Contrato de consumo de contenido

Post-Cronos consumirá el mismo formato validado desde un proveedor local o desde publicaciones HTTP de HandCode. Esta es una propuesta del sitio, no un SDK ni endpoints ya implementados.

## Frontera del sitio

```text
src/content/
  schemas.ts        # Contratos y validación runtime del sitio
  types.ts          # Tipos derivados de los contratos
  seeds/            # JSON versionado, IDs estables, sin secretos
  providers/
    local.ts        # Lectura y validación de seeds
    handcode.ts     # HTTP, envelope, versión y transformación
  index.ts          # Selección explícita del proveedor
```

Operaciones propuestas: `getHomeContent`, `getProject`, `listRooms`, `listTeam`, `getArtist`, `listProcessPhotos`, `getSiteSettings`, `listPublicNewsletters` y `getPublicNewsletterBySlug`. Las dos últimas quedan condicionadas al contrato editorial y temporal del newsletter.

Los componentes reciben datos ya validados. No importan servicios internos, base de datos, autenticación ni módulos del núcleo CMS. Tampoco incorporan textos editoriales duplicados.

`CONTENT_SOURCE=local|handcode` y `HANDCODE_CMS_URL` serían convenciones nuevas de Post-Cronos. Configuraciones incompletas deben producir un error visible de configuración; no seleccionar otro proveedor silenciosamente.

## Entrada HTTP y salida al componente

La API observada devuelve documentos con `document_id`, `data`, `schema_version`, `published_at` y, para colecciones, `slug`. Los listados incluyen `pagination.limit`, `offset` y `total`.

El adaptador debe:

1. Comprobar estado HTTP y formato del envelope.
2. Validar `schema_version` contra las versiones admitidas por el sitio.
3. Validar campos, URLs, slugs y restricciones adicionales en runtime.
4. Transformar a un documento del sitio con `id`, `schemaVersion`, `publishedAt`, `slug` cuando aplique y `content` validado.
5. Recorrer toda la paginación necesaria y ordenar por `position`/ID donde corresponda.

Un genérico TypeScript no valida respuestas JSON. Una versión desconocida falla explícitamente hasta agregar un adaptador/migración. No fabricar endpoints ni reutilizar `works` para personas o fotografías.

## Publicación, caché y fallos

Decisión propuesta: Next.js con lectura de servidor y regeneración con caché para contenido editorial público. Evitar una consulta desde cada tarjeta o fotografía. Definir TTL e invalidación con el mecanismo real de propagación de HandCode antes de conectar producción; objetivo inicial propuesto: actualización visible dentro de cinco minutos, pendiente de validar con el hosting.

- CMS inaccesible durante build: fallar conservando el despliegue anterior.
- Error en regeneración: conservar la última versión válida con antigüedad registrable; si no existe, devolver un estado de error recuperable, no contenido ficticio.
- GET: timeout y reintentos acotados solo ante fallos transitorios; no reintentar indefinidamente ni ocultar errores de contrato.
- `404` en singleton obligatorio: error de contenido/configuración; también puede indicar que no existe publicación aunque sí borrador.
- Colección opcional vacía: aplicar el comportamiento de su modelo; no tratarla como caída del CMS.
- Separar «publicado en CMS» de «visible en web»; registrar versión/build y mecanismo de recuperación.

Los borradores no entran en cachés públicas. El preview necesita un canal autenticado pendiente de acordar, sin indexación ni inclusión en sitemap.

## Restricción especial: newsletters

La fecha de liberación es una frontera de acceso. Las ediciones anticipadas no pueden viajar al navegador, a la API pública, a caches compartidas, al sitemap o a metadatos/feeds públicos. Ocultar enlaces en el listado no basta.

La primera publicación pública debe ocurrir como máximo cuando corresponda según el mecanismo programado acordado. La propuesta de cinco minutos para contenido editorial general no define ni implementa esta programación.

Antes de liberar, «Ver en navegador» requiere un endpoint privado separado, con token limitado a la edición, revocable y política de caducidad acordada. Responder sin caché compartida ni indexación. Un enlace con token puede reenviarse; no prometer identidad verificada sin autenticación adicional. Este acceso es para lectura y nunca concede permisos CMS.

El envío debe usar una versión congelada de la edición, con registro del snapshot enviado. Corregir el contenido público después no modifica emails ya entregados. Reintentos, webhooks y bajas deben ser idempotentes y verificables.

## SEO, medios y navegación

- SEO usa los mismos datos validados que la página; canonical deriva del origen configurado y de la ruta.
- Slugs de newsletters únicos. Cambiarlos requiere registrar redirección de la URL anterior.
- Imágenes con dimensiones y tamaños adecuados, sin depender de originales pesados del dossier.
- Recursos HTTPS en orígenes permitidos. Las referencias futuras de media se resolverán dentro del adaptador.
- Enlaces externos y medios se validan según su uso; un `url` válido no garantiza un destino autorizado.

## Migración local → CMS

Exportar seeds con IDs estables y versiones. Importar de manera controlada e idempotente, preservando identidad y slugs; comprobar recuentos y contenido antes de cambiar de proveedor. Desde el corte, HandCode será la única fuente editable. Conservar exportación de respaldo; no sincronizar bidireccionalmente ni volver a seeds antiguos de forma automática.

## Criterios del proveedor local

- Mismos modelos y validación que el remoto.
- Contenido separado de componentes y metadatos derivados del mismo origen.
- Casos de títulos largos, acentos, campos opcionales ausentes y colecciones vacías contemplados.
- Estados de publicación simulados solo como datos de desarrollo claramente identificados.
- Ningún secreto o dependencia del checkout local de HandCode.
