# Guía editorial — Cambios del cliente (Post-Cronos)

Para el equipo del cliente que edita el sitio en Sanity Studio (`/studio`). Refleja los cambios ya implementados en el sitio.

## 1. Escuadrona

- **Antetítulo «Ficha técnica»**: ahora es opcional. Si lo dejás vacío, el elemento desaparece y el título con la descripción se recentran. No se borra la ficha técnica de colaboradores (`Ficha Técnica` / créditos) más abajo.
- **Statement de cada integrante**: también es opcional. Si una ficha no tiene statement ni enlaces, la tarjeta deja de girar, oculta el icono de información y muestra solo el frente.
  - En producción hoy los 16 statements dicen «Statement pendiente de aprobación.»: borralos (o reemplazalos por el texto aprobado) para que no se lea ese mensaje interno.
- **Hora French** está marcado como *Destacado*: aparece en la presentación destacada y queda excluido de las tarjetas. Mantené ese control para que no aparezca duplicado; no hace falta borrar su ficha.
- **Orden de las tarjetas**: el número `Posición` se lee por filas, de menor a mayor (1, 2, 3 en la primera fila; 4, 5, 6 en la segunda). Menor número primero.
- **Fotos**: los pies y créditos ya no se muestran como texto visible en la página; el texto alternativo se mantiene y es necesario para accesibilidad.

## 2. Salas — Proceso

- Cada sala tiene su propia sección de proceso.
- Las fotos de proceso se cargan en **Fotos de proceso** y se vinculan a la sala con el campo **Sala**. El orden es el campo `Posición`.
- Sin fotos no se muestra carrusel ni mensaje alguno. Con una foto se muestra la imagen sola, sin controles. Con dos o más se muestra el carrusel (anterior/siguiente, teclado y gesto táctil).
- **Subtítulo de proceso**: si queda vacío, se oculta; ya no reaparece el subtítulo general del sitio. El título vacío usa el título general («Proceso»).

## 3. Textos que podés vaciar

Antetítulos, títulos editoriales, subtítulos, descripciones, roles, statements, pies de foto, mensajes y textos secundarios ahora se pueden dejar vacíos: el elemento correspondiente desaparece, sin dejar huecos ni reponer textos de ejemplo. Los datos funcionales (slug, posición, relaciones, correo de contacto, URL del sitio) siguen siendo obligatorios.

## 4. Newsletter

- **Título** en inicio y en `/newsletter`: «Suscribite a nuestro newsletter».
- **Descripción**: «Viví de cerca el proceso de la Escuadrona y enterate de novedades y avances de la muestra.»
- **Nota de la página de newsletter** (`nota`): en producción todavía dice «La suscripción se confirma por correo. Hasta que confirmes el enlace, no recibís ninguna edición…». Reemplazala por el flujo actual:
  > No hace falta confirmar ningún enlace: tu suscripción queda activa al instante. Podés darte de baja cuando quieras desde cualquier correo o desde Gestión de suscripción.
- **Mensaje de éxito del formulario**: campo nuevo `Mensaje de éxito de suscripción` en **Configuración del sitio**. Valor sugerido:
  > Tu suscripción ha sido confirmada, recibirás novedades de Post-Cronos en tu correo.
  Si el campo queda vacío, el sitio muestra ese mismo texto.
- Con el alta directa, el suscriptor queda activo al instante y recibe **un único correo de bienvenida**. Ya no hay correo de confirmación ni paso por la pantalla de gestión para las altas nuevas. Las bajas se siguen gestionando desde `/suscripcion` y desde el enlace de cada correo.

## 5. Instagram, patrocinadores y footer

- **Instagram**: en **Configuración del sitio**, campo `Instagram` (URL `https://…`). Se muestra con icono y enlace externo en el footer y en la sección de contacto de la portada; si queda vacío, no se muestra nada.
- **Patrocinadores**: en **Configuración del sitio**, lista `Patrocinadores`. Cada uno: nombre, logo (imagen), texto alternativo del logo, URL opcional, posición y visible. Solo se muestran los marcados como visibles, ordenados por posición. Si no hay ninguno visible, la franja completa desaparece (sin bordes ni espacios). Los colaboradores institucionales (Cabustra, Hora French, Museo Evita) se muestran siempre en la barra inferior y son independientes de los patrocinadores.
- **Handcode** está enlazado en la barra inferior. Se retiró «Un futuro posible para Córdoba».

## 6. Correos

- La cabecera y el pie usan el isotipo y el logotipo oficiales y la marca del Museo Evita, con URLs absolutas y texto alternativo. Se retiraron «Cartas desde 2060», «Córdoba · Argentina» y «Un futuro posible para Córdoba».
- La bienvenida se titula «Ya sos parte de Post-Cronos»; con el alta directa, es el único correo que recibe un suscriptor nuevo.
- Las ediciones conservan portada, título, cuerpo e imágenes y tienen un único botón editorial **Ir a la web**; los enlaces de gestión y baja siguen en el pie.
- Revisión del archivo: hoy hay una edición publicada «#2 Test Hello World»; conviene ocultarla antes de difundir el newsletter.

## 7. Logo del Museo Evita

- El pack de marca está en `public/brand/museo-evita-*` (negro, blanco, chrome, marfil, SVG y versión para correo) y se documenta en `docs/brand-pack-museo-evita.md`.
- Se generó a partir de la imagen aportada (mapa de bits): el SVG es una reproducción pixel-fiel con la imagen embebida. **Si el cliente tiene el vector oficial (SVG/EPS/AI) conviene reemplazarlo** para obtener un SVG verdaderamente escalable y la variante Chrome vectorial.
