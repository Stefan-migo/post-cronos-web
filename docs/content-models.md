# Inventario de contenido editable

Contrato propuesto para Post-Cronos, versión 1, 9 de diciembre de 2026. Las claves y los campos de este documento todavía no están registrados en HandCode. «Compatible» indica compatibilidad con sus tipos actuales, no disponibilidad del editor o endpoint.

## Convenciones

- Todos los documentos llevan un ID estable, independiente del título y del slug. El ID pertenece al envelope editorial, no se duplica como campo editable.
- Tipos actuales: `text`, `textarea`, `slug`, `boolean`, `number`, `select`, `url`.
- En las tablas, `*` significa obligatorio. Los textos obligatorios deben rechazar espacios y cadenas vacías mediante validación adicional; `required` por sí solo no lo garantiza hoy.
- Límites de texto expresados en caracteres. Son propuestas iniciales para verificar con el diseño.
- `position` es un número entero no negativo, validado adicionalmente, y ordena ascendentemente; empate resuelto por ID estable. El adaptador aplica el orden después de completar la paginación.
- Los slugs usan minúsculas, números y guiones, sin barras, con unicidad por colección. La normalización, unicidad y redirección son capacidades a implementar/verificar, no garantías actuales del campo `slug`.
- Medios públicos: URL HTTPS estable, texto alternativo y dimensiones positivas. No guardar URLs firmadas temporales. Verificar los destinos permitidos en el consumidor.
- Las proporciones y los valores numéricos de diseño se restringen mediante modelos/validadores. Nunca guardar código, JSX, nombres arbitrarios de componentes o JSON disimulado en texto.

## Modelos

### `home` — Inicio · singleton · v1

Uso: hero, introducción del proyecto y llamadas a las demás secciones.

| Campo | Tipo y límite | Uso |
|---|---|---|
| `title`* | text, 100 | Título accesible y editorial |
| `tagline`* | textarea, 240 | Presentación breve y estable bajo el hero |
| `projectIntro`* | textarea, 1200 | Qué es Post-Cronos |
| `journeyIntro`* | textarea, 500 | Introducción a las salas |
| `teamIntro`* | textarea, 500 | Presentación de Escuadrona |
| `newsletterIntro`* | textarea, 400 | Invitación a suscribirse |
| `backgroundUrl`* | url | Fondo del hero |
| `helmetUrl`* | url | Casco con transparencia |
| `symbolUrl`* | url | Símbolo de fondo |
| `wordmarkUrl`* | url | Marca gráfica |
| `heroImageAlt`* | text, 200 | Descripción para la alternativa estática |
| `seoTitle`* | text, 70 | Título del inicio |
| `seoDescription`* | text, 180 | Descripción del inicio |

El modelo `home` existente de MIDI no es el modelo Post-Cronos. Esta instalación requiere su propia configuración. Los límites de movimiento, la luz, las estrellas, la respuesta al mouse y las rutas de los botones pertenecen al código. Los recursos decorativos se ocultan a tecnologías de asistencia; la marca conserva un nombre accesible sin repetirlo por capa.

### `project` — Muestra · singleton · v1

| Campo | Tipo y límite | Uso |
|---|---|---|
| `title`* | text, 120 | Nombre de la muestra |
| `description`* | textarea, 2000 | Desarrollo conceptual |
| `venue` | text, 160 | Lugar confirmado |
| `dateLabel` | text, 120 | Fecha legible, sin inventar día u horario |
| `visitInfo` | textarea, 600 | Información práctica confirmada |
| `journeyImageUrl` | url | Plano del recorrido |
| `journeyImageAlt` | text, 240 | Obligatorio si hay plano |
| `sectionImageUrl` | url | Imagen a sangre del bloque «Qué es» |
| `sectionImageAlt` | text, 240 | Obligatorio si hay imagen de sección |
| `quote` | text, 240 | Cita destacada del bloque «Qué es» |
| `quoteSource` | text, 120 | Atribución de la cita |
| `closingLine` | text, 160 | Remate del bloque «Qué es» |

Julio de 2027 y Museo Evita Palacio Ferreyra están confirmados por el proyecto y se muestran como datos finales; son los únicos datos prácticos del bloque. La fecha legible no programa procesos.

### `rooms` — Salas · collection · v1

Campos: `title`* (text, 100), `slug`* (slug, 100), `summary`* (textarea, 600), `imageUrl`* (url), `imageAlt`* (text, 240), `imageWidth`* y `imageHeight`* (number, enteros positivos), `position`* (number).

Tres entradas iniciales: La distopía, La utopía y La tienda de los deseos. En las tres salas sembradas `imageUrl`, `imageAlt`, `imageWidth` e `imageHeight` son obligatorios en la práctica: cada sala se publica con su fotografía y sus dimensiones reales, que evitan el salto de maquetación. El esquema los mantiene opcionales para una entrada del CMS sin medios todavía, y toda entrada que los declare debe apuntar a un archivo existente bajo `public/`.

Cada sala se publica en `/salas/<slug>`: el slug es la URL de la página de la sala, no un ancla del inicio. Una colección vacía omite el recorrido en desarrollo; en lanzamiento es un incumplimiento del contenido requerido.

### `team` — Escuadrona · collection · v1

| Campo | Tipo y límite | Uso |
|---|---|---|
| `name`* | text, 100 | Nombre visible |
| `slug`* | slug, 100 | Identificador legible; no implica página individual |
| `role`* | text, 160 | Función en el proyecto |
| `statement`* | textarea, 700 | Reverso de la tarjeta |
| `imageUrl`* | url | Retrato |
| `imageAlt`* | text, 200 | Descripción del retrato |
| `imageWidth`*, `imageHeight`* | number | Dimensiones del recurso; enteros positivos |
| `cardRatio`* | select | `portrait`, `square` o `landscape` |
| `websiteUrl` | url | Enlace externo opcional |
| `socialUrl` | url | Red social opcional |
| `featured`* | boolean, false | Selección para el inicio |
| `position`* | number | Orden editorial |

El diseño asignará proporciones concretas a `cardRatio`; ambos lados mantienen el mismo tamaño. Validar 700 caracteres en móvil antes de cerrar el límite. Si no resulta legible, reducir el límite o acordar ficha ampliada, sin introducir scroll interno por defecto. Una tarjeta abierta a la vez; los enlaces del reverso no deben disparar otro giro. Entrada al viewport y flip tienen transformaciones independientes.

Sin integrantes: omitir el módulo y su llamada desde inicio. Antes de lanzamiento: nómina, roles, derechos de imagen y perfiles confirmados. No convertir automáticamente todos los créditos del dossier en perfiles individuales.

### `artist` — Hora French · singleton · v1

Campos: `name`* (text, 100), `bio`* (textarea, 1800), `imageUrl` (url), `imageAlt` (text, 200; obligatorio con imagen), `websiteUrl` (url). Se consume en Escuadrona. No duplicar una segunda biografía en `team`: allí solo se conserva su rol y statement específico si tiene tarjeta.

### `processPhotos` — Galería del proceso · collection · v1

Campos: `title`* (text, 120; etiqueta editorial), `imageUrl`* (url), `imageAlt`* (text, 240), `imageWidth`* y `imageHeight`* (number, enteros positivos), `caption` (textarea, 300), `credit`* (text, 160), `roomSlug` (slug, 120), `position`* (number).

`roomSlug` es opcional y nombra la sala a cuya página pertenece la fotografía; su valor es el slug de la colección `rooms`, sin URL ni título. Una fotografía sin `roomSlug` no pertenece a ninguna página de sala y sigue apareciendo en la galería general del proceso. No crea un modelo nuevo: la página de cada sala filtra esta misma colección.

Una fotografía por documento. Cero fotos: ocultar galería; una: imagen estática; varias: Flex Carousel, con pausa y alternativa de navegación accesible. La publicación editorial decide qué fotos aparecen. La subida a R2 depende de la futura biblioteca de HandCode.

### `siteSettings` — Configuración compartida · global · v1

Campos: `title`* (text, 100; nombre del sitio), `contactEmail`* (text, 254; validar email adicionalmente), `instagramUrl` (url), `websiteUrl`* (url; origen canónico), `footerCredit` (textarea, 300), `teamSeoTitle`* y `newsletterSeoTitle`* (text, 70), `teamSeoDescription`* y `newsletterSeoDescription`* (text, 180).

El endpoint de globals está pendiente. Correos destinatarios internos, secretos, credenciales y configuración de infraestructura no son contenido público.

### `newsletters` — Ediciones · collection · contrato pendiente

Campos propuestos: `title`* (text, 140), `slug`* (slug, 120), `excerpt`* (textarea, 400), `body`* (formato editorial por acordar), `coverUrl` (url), `coverAlt` (text, 240), `seoTitle`* (text, 70), `seoDescription`* (text, 180).

`body` necesita una decisión: texto plano inicial o extensión de rich text/bloques para imágenes, enlaces y subtítulos. No esconder bloques como JSON en `textarea` ni aceptar HTML arbitrario. Sanitización y render de email/web deben acordarse junto con el formato.

La programación no está resuelta por los tipos actuales. Fechas de envío y liberación requieren un contrato temporal validado y servicios de programación; un campo de texto con fecha no implementa ese comportamiento. Consultar [dependencias](handcode-integration.md).

## Datos operativos privados

Suscriptores, consentimientos, tokens, bajas, envíos, rebotes y consultas del formulario no son colecciones editoriales públicas. Necesitan almacenamiento, permisos y políticas propios. Una cuenta de suscriptor no concede membresía editorial.

## Contenido inicial pendiente

- Originales separados del hero y versiones optimizadas para móvil.
- Nómina definitiva, retratos, roles, statements y créditos.
- Selección de fotografías del proceso y textos alternativos.
- Textos finales de muestra, salas y Hora French.
- Ediciones de newsletter y decisión de envío general o secuencia individual.
- Confirmación de fecha, sede, contacto, dominio y redes.

No usar testimonios, perfiles o fechas inventados como contenido de producción. Los futuros seeds deben identificar cualquier placeholder y excluirlo de la publicación.
