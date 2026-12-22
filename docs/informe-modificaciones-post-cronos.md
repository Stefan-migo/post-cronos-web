# Post-Cronos | Informe de modificaciones para Gentle Shell

**Estado** — Investigación preliminar de solo lectura y planificación. No se ejecutó la aplicación, no se modificó el código ni el contenido de Sanity y no se enviaron correos. Falta validar el despliegue de producción, los datos publicados, la configuración de Resend y el DNS. Las indicaciones visuales son objetivos de diseño pendientes de verificación.

**Alcance** — Este documento reúne el pedido escrito del cliente y las aclaraciones de la reunión. Ante diferencias se prioriza la explicación posterior. Las decisiones propuestas se identifican para que el equipo pueda revisarlas antes de publicar.

## 1. Resumen de trabajo

| ID | Entrega | Complejidad estimada |
|---|---|---|
| PC-01 | Logotipo animado y pack del Museo Evita | Media |
| PC-02 | Hero principal, enlaces y scroll | Media |
| PC-03 | Presentación y recorrido adaptables | Media |
| PC-04 | Carrusel por sala | Media |
| PC-05 | Escuadrona, orden y tarjetas | Media-alta |
| PC-06 | Campos opcionales y controles de Sanity | Alta |
| PC-07 | Títulos y formulario de newsletter | Media |
| PC-07B | Alta directa con una bienvenida | Alta |
| PC-08 | Identidad y contenido de correos | Alta |
| PC-08B | Auditoría de entregabilidad | Depende del acceso al dominio |
| PC-09 | Footer, contacto, Instagram y sponsors | Media |

## 2. Hallazgos y alcance de la investigación

| Síntoma | Evidencia local |
|---|---|
| Faltan detalles en el logo | La representación React omite un polyline y dos rect del SVG oficial. |
| El fondo invade el recorrido | La imagen sticky ocupa una pantalla y el contenedor depende del texto. Es una causa probable que debe comprobarse en navegador. |
| El orden avanza por columnas | TeamMasonry utiliza CSS Columns con una, dos o tres columnas. |
| No se pueden borrar el antetítulo ni el statement | Hay validaciones obligatorias tanto en Studio como en la aplicación. |
| Se muestra contenido pendiente | La página genera una nota pública con datos editoriales internos. |
| Faltan carruseles en las salas | Ya existe una colección de fotos vinculables por roomSlug y la página usa ProcessGrid. |
| El alta genera dos correos | El backend registra pending, solicita confirmación y envía la bienvenida al confirmar. Usa Resend y dispone de almacenamiento Supabase. |
| El correo usa otra tipografía | El encabezado compartido combina un isotipo PNG con texto HTML. |
| Falta Instagram | El footer ya consume instagramUrl si tiene valor. Falta comprobar producción y contacto. |
| El mensaje del formulario no se puede editar | El texto está escrito en subscribe-form.tsx. |

## 3. PC-01 | Identidad visual

### Post-Cronos

Comparar [el SVG oficial](../public/brand/logotipo-oficial-blanco.svg), especialmente las líneas 34 a 37, con [el componente animado](../src/components/brand/post-cronos-logotype.tsx). El triángulo superior está representado como polygon. El inferior es un polyline y los dos elementos de la última O son rect. El componente animado conserva el primero y omite los otros tres.

Recuperar la geometría original de las tres piezas y asignarlas al grupo de animación de la letra correspondiente. Revisar también el resto de las formas contra el original. Conservar proporciones, hover y foco. Comprobar todas las instancias del componente en reposo, animación y móvil. El pack original de Post-Cronos se conserva.

### Museo Superior de Bellas Artes Evita — Palacio Ferreyra, Córdoba

La referencia es la imagen adjunta a la conversación, con fondo gris, marco cuadrado, tipografía e ilustración arquitectónica. Entregar el original adjunto a Gentle Shell junto con este informe. La imagen no está incrustada en este Markdown. Buscar primero el vector oficial entre los materiales del cliente y Drive. Si solo existe el mapa de bits, preparar una reproducción fiel y comprobarla por superposición antes de aceptarla.

| Variante propuesta | Formato | Uso |
|---|---|---|
| Negro original | SVG fiel y PNG transparente | Fondo claro |
| Blanco | SVG y PNG transparente | Fondo oscuro |
| Chrome | PNG transparente y SVG si reproduce el acabado | Hero y aplicaciones de marca |
| Monocromático de marca | SVG y PNG | Footer |
| Optimizada para correo | PNG de alta resolución | Footer de emails |

Seguir la estructura y nomenclatura del pack existente. Preservar marco, letras, espacios, ornamentos, arquitectura y proporciones. Tomar el acabado Chrome del sistema visual del proyecto. Comprobar legibilidad a tamaño real junto a marcas horizontales. No recrear la ilustración con IA generativa. El pack queda pendiente de producción.

## 4. PC-02 | Hero principal

Archivo de partida — [hero-scene.tsx](../src/components/hero/hero-scene.tsx).

- Centrar el logotipo completo respecto del ancho de la pantalla, manteniendo su altura superior actual, protagonismo y hover.
- Conservar el casco abajo a la izquierda. Evaluar un leve desplazamiento a la izquierda sin recortar raíces ni perder los efectos de la escena.
- Agrupar Cabustra Entertainment, Hora French y Palacio Ferreyra abajo a la derecha, aproximadamente a la altura de las raíces. Elevar y agrandar ligeramente las dos marcas actuales. Equilibrar las tres por peso visual.
- Enlazar Cabustra y Hora French a sus sitios oficiales verificados. Se propone enlazar también el museo cuando se confirme su destino.
- Agregar una flecha descendente discreta, preferentemente centrada abajo. Propuesta de movimiento de 4 a 8 px y opacidad gradual en un ciclo de unos tres segundos. Al pulsar, ir a presentación. Ocultarla al empezar a desplazarse y respetar movimiento reducido. Proveer nombre accesible.
- Verificar que navegación, logotipo, casco, flecha y colaboradores no se solapen en móvil ni en pantallas de poca altura.

## 5. PC-03 | Presentación y recorrido

Revisar [la landing](../src/app/(site)/page.tsx), sección muestra. El fondo absoluto contiene una capa sticky de altura h-screen. El texto tiene espaciado vertical, pero el conjunto puede quedar más bajo que la imagen al reducirse el contenido. Verificar en navegador los límites reales de cada bloque y su apilamiento.

1. Hero independiente.
2. Presentación con el fondo seleccionado y el grupo de textos centrado verticalmente. Mantener el tamaño tipográfico, el contenido de Sanity y la alineación horizontal actuales.
3. Recorrido sobre fondo negro propio, con el título completo visible antes del render. Conservar imágenes, textos y orden de las salas.

Dar a la presentación una altura mínima adecuada al viewport con crecimiento natural para textos largos. Limitar el fondo a su sección. Evitar desplazamientos manuales dependientes del texto actual. Validar con contenido mínimo, actual y extenso, incluida la navegación por anclas.

## 6. PC-04 | Proceso en las tres salas

Revisar la ruta dinámica src/app/(site)/salas/[slug]/page.tsx y corroborar en producción los slugs de La Utopía, La Distopía y La Tienda de los Deseos. Recursos existentes — [room.ts](../src/sanity/schemas/room.ts), [process-photo.ts](../src/sanity/schemas/process-photo.ts), [flex-carousel.tsx](../src/components/gallery/flex-carousel.tsx) y src/lib/rooms.ts.

Reutilizar la colección de fotos de proceso y su relación roomSlug si cubre el flujo editorial. Permitir subir, reemplazar, ordenar, quitar y vincular imágenes por sala desde Sanity. Evitar duplicar la colección o mezclar imágenes de salas distintas. Verificar que el editor pueda identificar fácilmente la sala de destino.

Conservar título y subtítulo editables. El subtítulo debe poder quedar vacío sin que reaparezca el valor global. Revisar processSubtitle, processEmptyMessage y resolveRoomProcessCopy. Retirar los mensajes de construcción y de contenido futuro.

| Fotos válidas | Resultado |
|---|---|
| 0 | Ocultar carrusel y espacios residuales. Si tampoco hay texto útil, ocultar el bloque. |
| 1 | Mostrar imagen sin controles innecesarios. |
| 2 o más | Mostrar carrusel con anterior, siguiente, teclado y gestos táctiles. |

Optimizar carga y proporciones. Se propone evitar reproducción automática. Probar altas y cambios de orden después de publicar.

## 7. PC-05 | Escuadrona

Conservar la sección Escuadrona de la landing. Los cambios corresponden a [la página propia](../src/app/(site)/escuadrona/page.tsx).

### Cabecera

Permitir borrar el antetítulo «Ficha técnica» desde Sanity. Al quedar vacío, retirar el elemento y su margen, y recentrar título y descripción como un único grupo. Mantener la ficha técnica de colaboradores no artísticos donde corresponda. No eliminar sus datos al ocultar el antetítulo.

### Orden y selección

[TeamMasonry](../src/components/team/team-masonry.tsx) distribuye por columnas. Cambiar a una disposición que respete el orden numérico por filas. Con tres columnas se debe leer 1, 2, 3 en la primera fila y 4, 5, 6 en la segunda. En dos columnas, 1 y 2 primero. En móvil, secuencia lineal. El orden de lectura y de teclado debe coincidir con el visual.

Priorizar el orden sobre el relleno de huecos del estilo Pinterest. Conservar, en lo posible, la variedad de proporciones fotográficas. Comprobar cómo se ordenan empates y documentos sin posición. Hacer explícito en Sanity cómo se interpreta el número.

El documento indica Emilia Benzo primero. Se interpreta la mención de Luz Novillo como ejemplo del orden de lectura. Confirmar el resto de la lista con el cliente o con los datos publicados. No fijar nombres en el código. Conservar a Hora French en la presentación destacada y excluirlo de las tarjetas mediante una referencia o control editorial, sin borrar su documento.

### Tarjetas

Revisar [TeamCard](../src/components/team/team-card.tsx) y [el esquema de integrantes](../src/sanity/schemas/team-member.ts).

- Degradado hasta los bordes laterales e inferior de la fotografía, con transición progresiva hacia arriba. Conservar el espacio interior de los textos, el recorte y los bordes. Validar contraste sin ocultar rostros.
- Conservar categoría y nombre cuando existan. Sustituir «Descubrir» por una i dentro de un círculo alineada a la derecha a la altura del nombre. Usar trazo coherente con la tipografía, área táctil cómoda y etiqueta accesible.
- Mantener el giro de la tarjeta, el cierre y el uso de teclado. Si no hay contenido posterior útil, se propone ocultar el icono y desactivar el giro.
- Permitir statement vacío. Eliminar de la vista pública «Contenido pendiente», notas sobre el dossier, retratos sin aprobar y mensajes internos. Retirar pies y descripciones visibles de fotos, incluidos los de vistas ampliadas si existen. Conservar textos alternativos accesibles.

## 8. PC-06 | Sanity y adaptación dinámica

Sí es posible recentrar contenido al eliminar campos y ofrecer controles tipográficos desde Sanity. El centrado corresponde al diseño del frontend. Sanity permite definir campos opcionales y listas de opciones. Ver [validación de Sanity](https://www.sanity.io/docs/studio/validation) y [campos string](https://www.sanity.io/docs/studio/string-type).

Revisar todas las capas desde Studio hasta la página. El statement y eyebrow son obligatorios tanto en los esquemas editoriales como en [la validación interna](../src/content/schemas.ts). Revisar también [el proveedor](../src/content/providers/sanity.ts), tipos, consultas, contenido inicial, valores de respaldo y componentes. Retirar solo la regla de Studio puede impedir que la aplicación acepte el documento publicado.

| Tipo de dato | Política propuesta |
|---|---|
| Antetítulos, títulos editoriales, subtítulos, descripciones, roles, statements, pies de foto, mensajes y textos secundarios | Opcionales. Ocultar el elemento o bloque si falta contenido útil. |
| Enlaces sociales | Opcionales. Validar URL cuando exista. |
| Identificadores, rutas y relaciones funcionales | Conservar las validaciones necesarias para operar. |
| Correo y consentimiento | Mantener validación y consentimiento explícito. |

Distinguir un campo deliberadamente vacío de una configuración inicial ausente. Comprobar campos borrados, nulos, cadenas vacías y espacios. Evitar que reaparezcan datos iniciales o mensajes globales. Retirar márgenes y contenedores vacíos. Evitar perder el resto del documento por un campo opcional ausente.

Para títulos largos, ajustar primero ancho, tipografía responsive y distribución de líneas. Propuesta editorial para newsletter — Automático, Compacto, Estándar y Grande. Cada opción corresponde a valores del sistema de diseño. Evaluar un control de ancho solo si sigue siendo necesario. El modo automático debe funcionar sin intervención editorial. Evitar tamaños libres en píxeles y saltos rígidos en el texto.

## 9. PC-07 | Newsletter en la landing y página propia

Aplicar en la landing y en [la página de newsletter](../src/app/(site)/newsletter/page.tsx). Revisar newsletterTitle y heading, que se consumen desde documentos distintos. Verificar ambos valores publicados y evitar sobrescribir contenido ajeno.

**Título definitivo**

> Suscribite a nuestro newsletter

**Descripción definitiva**

> Viví de cerca el proceso de la Escuadrona y enterate de novedades y avances de la muestra.

Reducir el tamaño en ambas ubicaciones y ajustar el ancho de la columna para que en escritorio el título ocupe dos líneas equilibradas. Una distribución posible deja «Suscribite a nuestro» arriba y «newsletter» abajo. En móvil priorizar legibilidad y evitar desbordes. Acotar el cambio de SectionHeading a estas dos instancias.

## 10. PC-07B | Alta directa y consentimiento

Archivos de partida — [subscribe.ts](../src/lib/newsletter/subscribe.ts), [store-supabase.ts](../src/lib/newsletter/store-supabase.ts), [resend.ts](../src/lib/newsletter/resend.ts) y [subscribe-form.tsx](../src/components/newsletter/subscribe-form.tsx).

**Flujo observado** — Formulario, consentimiento, estado pending, correo de confirmación, clic, estado confirmed, pantalla de gestión y correo de bienvenida.

**Flujo solicitado en la reunión** — Formulario, consentimiento, alta activa, mensaje de éxito en la misma web y un único correo de bienvenida. Sin enlace de confirmación ni paso por gestión para altas nuevas.

Es viable técnicamente. Single Opt-in reduce pasos y deja sin verificar la propiedad del correo. Aumenta el riesgo de errores de dirección, altas de terceros y rebotes. Comprobar condiciones del proveedor y tratamiento aplicable al consentimiento antes de activar el flujo. Ver [consentimiento en Resend](https://resend.com/blog/how-to-properly-get-email-consent).

### Mensajes editables en Sanity

Compartir el texto de éxito entre ambos formularios. El actual está escrito en el componente y responde al estado check_email. Revisar también contrato de API, estados, errores y pruebas, evitando reutilizar un mensaje de confirmación pendiente en un alta ya activa.

**Mensaje propuesto para alta directa**, con el texto que el documento destinaba a la pantalla de confirmación

> Tu suscripción ha sido confirmada, recibirás novedades de Post-Cronos en tu correo.

**Mensaje del pedido original, solo si se mantiene doble confirmación**

> Revisá tu correo y confirmá la suscripción para recibir el newsletter.

### Reglas de funcionamiento

| Caso | Resultado esperado |
|---|---|
| Alta nueva válida | Registro activo, éxito en la web y una bienvenida. |
| Consentimiento ausente o email inválido | No registrar ni enviar. Informar el error. |
| Dirección ya activa | Evitar duplicados y nuevos correos innecesarios. |
| Solicitudes simultáneas o repetidas | Una sola alta y una sola bienvenida. |
| Baja anterior | Exigir una nueva solicitud explícita, respetar supresiones y verificar la política de reactivación. |
| Pendiente histórico | No activar en masa. Conservar enlaces anteriores válidos. |
| Falla de almacenamiento | No anunciar un alta inexistente. |
| Alta guardada, falla el envío | Distinguir ambos resultados y prever recuperación sin duplicar la suscripción. |

Preservar checkbox, fecha, fuente, texto y versión del consentimiento, limitación de solicitudes, protección frente a abuso, bajas y supresiones. Conservar gestión voluntaria y baja desde el footer. Revisar entregas repetidas y la compatibilidad con tokens anteriores.

## 11. PC-08 | Correos

Revisar [plantilla compartida](../src/lib/email/layout.ts), [correos transaccionales](../src/lib/newsletter/mail.ts), [ediciones](../src/lib/newsletter/render.ts) y [contacto](../src/lib/contact/email.ts). El encabezado compartido usa un isotipo PNG junto con la marca escrita en HTML. Algunos consumidores pasan explícitamente «Cartas desde 2060», por lo que cambiar únicamente el valor por defecto no basta.

### Cabecera y pie comunes

- Usar isotipo y logotipo oficiales completos. Se recomienda PNG transparente de alta resolución con URL absoluta, dimensiones de presentación y texto alternativo. Probar con imágenes bloqueadas y modo oscuro.
- Eliminar «Cartas desde 2060» y sus variantes de cabecera, preheaders y textos secundarios.
- En el pie incorporar marca oficial y Museo Evita. Eliminar «Córdoba - Argentina», «Un futuro posible para Córdoba», sus variantes y el guion sobrante. Mantener copyright y los enlaces funcionales pertinentes de gestión y baja.
- Revisar asunto, HTML, texto plano, preheader, vistas previas y estados secundarios. Aplicar identidad común al correo de contacto sin agregar acciones de suscripción ajenas a su función.

### Confirmación anterior, si continúa disponible

> Confirmá la suscripción para recibir avances de la muestra y novedades.

Para enlaces de confirmación histórica, mostrar el resultado de la operación sin abrir automáticamente el formulario de gestión o de baja. Usar el mensaje de confirmación indicado en PC-07B.

### Bienvenida

**Asunto y título**

> Ya sos parte de Post-Cronos

**Primer párrafo propuesto**

> Gracias por sumarte. Desde ahora vas a recibir las ediciones del newsletter: avances del proyecto, fechas de apertura y relatos de la Escuadrona.

**Segundo párrafo**

> Ya podés recorrer el archivo público en la web.

Se propone que el acceso de bienvenida vaya al archivo público. Confirmar el destino si se prefiere la portada del sitio.

### Ediciones

Conservar portada, título y cuerpo editorial, imágenes y bloques de contenido. Retirar «Edición - Newsletter», «Leer en línea», «Leela en el navegador», enlaces redundantes de lectura y botones duplicados. Dejar un único botón editorial **Ir a la web**, con la home como destino propuesto. Mantener enlaces funcionales de gestión y baja en el pie.

## 12. PC-08B | Gmail y entregabilidad

Gmail decide la categoría por destinatario. Promociones no equivale a spam. No se puede garantizar Principal. Referencias — [categorías de Gmail](https://support.google.com/mail/answer/3094499?hl=es), [directrices de Google](https://support.google.com/a/answer/81126?hl=es) y [reputación en Resend](https://resend.com/blog/6-steps-to-improve-your-sender-reputation-score).

Auditar SPF, DKIM, DMARC, alineación del remitente, dominio verificado en Resend, rebotes, quejas, supresiones y reputación. Revisar mensajes de prueba recibidos y distinguir autenticación, entrega y clasificación. El proyecto ya incluye List-Unsubscribe, List-Unsubscribe-Post y una ruta POST para bajas en un clic. Preservarlas y probarlas.

Mantener remitente consistente, asuntos claros, texto plano equivalente, HTML compatible, volumen gradual y frecuencia predecible. Reducir enlaces repetidos y vigilar rebotes al cambiar de modalidad de alta. La auditoría de infraestructura real queda pendiente.

## 13. PC-09 | Instagram, contacto y footer

Revisar [site-settings.ts](../src/sanity/schemas/site-settings.ts) y [site-footer.tsx](../src/components/layout/site-footer.tsx). El campo instagramUrl y la representación condicional del footer ya existen. Verificar el valor publicado y reutilizarlo en contacto. Mostrar icono y enlace externo accesible en ambos lugares. Si no hay URL, retirar el elemento sin dejar huecos.

### Distribución

1. Parte superior con marca, navegación y contacto recentrados, incluido Instagram.
2. Franja intermedia exclusivamente para sponsors publicados. Sin sponsors, retirar la franja completa, sus bordes y espacios.
3. Parte inferior con © 2026 Post-Cronos, Cabustra, Hora French y Museo Evita agrupados a la izquierda. By Handcode en el extremo derecho, enlazado a [Handcode](https://handcode.handcode-site.workers.dev/). Retirar «Un futuro posible para Córdoba».

Permitir reflujo en móvil sin perder jerarquía. Mantener los tres colaboradores institucionales independientes de los futuros patrocinadores. Propuesta de colección en configuración general de Sanity con nombre, logo, URL opcional, orden, visibilidad y texto alternativo. Comprobar cero, uno y varios patrocinadores con proporciones diferentes.

## 14. Decisiones y datos por corroborar

| Tema | Criterio para avanzar |
|---|---|
| Documento escrito frente a reunión | Priorizar el pedido posterior de alta directa. Conservar el texto de doble confirmación solo para el flujo anterior. |
| Primera artista | Emilia Benzo según el documento. Luz Novillo se interpreta como ejemplo del algoritmo. Confirmar el listado restante. |
| Cabustra y Hora French | Verificar sitios oficiales en los materiales del cliente. |
| Instagram | Consultar instagramUrl en producción. |
| Museo | Obtener original o vector oficial, confirmar enlace y revisar el tratamiento Chrome. |
| Botones de email | Se propone home para ediciones y archivo para bienvenida. |
| Producción | Verificar composición real, datos publicados, DNS, proveedor y restricciones de consentimiento. |

No inventar URLs, nombres, posiciones ni perfiles. Los puntos externos no bloquean el análisis y trabajo independiente.

## 15. Plan de ejecución

1. **Diagnóstico** — Leer AGENTS.md y la guía pertinente de la versión instalada en node_modules/next/dist/docs/ antes de escribir código. Revisar cambios locales, páginas y datos reales cuando haya acceso. Tomar capturas iniciales y precisar causas.
2. **Fundamentos** — PC-01 y PC-06. Preparar recursos y validaciones compatibles con el contenido publicado.
3. **Experiencia pública** — PC-02, PC-03, PC-04, PC-05 y PC-09. Comprobar estados responsive y vacíos.
4. **Newsletter y correo** — PC-07, PC-07B, PC-08 y PC-08B. Revisar almacenamiento, consentimiento, plantillas y entregabilidad.
5. **Verificación** — Ejecutar controles del repositorio, actualizar pruebas afectadas, revisar cambios visuales y documentar la edición desde Sanity. Usar entornos y destinatarios de prueba autorizados.

## 16. Matriz de aceptación pendiente de ejecución

Probar anchos de 375, 390, 768, 1024, 1440 y 1920 px, además de escritorio con poca altura. Registrar evidencia, entorno, resultado y pendientes.

| ID | Comprobación |
|---|---|
| QA-01 | Logotipo completo en reposo frente al SVG maestro. |
| QA-02 | Detalles completos durante hover y foco. |
| QA-03 | Hero centrado, casco y colaboradores visibles con enlaces correctos. |
| QA-04 | Flecha de scroll, navegación y movimiento reducido. |
| QA-05 | Presentación con texto corto centrado. |
| QA-06 | Presentación extensa sin recorte. |
| QA-07 | Recorrido sobre negro con título visible y sin superposición. |
| QA-08 | Newsletter en dos líneas en escritorio en ambas ubicaciones. |
| QA-09 | Degradado completo, icono, giro y tarjeta sin reverso. |
| QA-10 | Footer con y sin sponsors, Handcode enlazado. |
| QA-11 | Publicar sin antetítulo y verificar recentrado. |
| QA-12 | Publicar sin statement. |
| QA-13 | Borrar descripción sin recuperar valores iniciales ni notas pendientes. |
| QA-14 | Cambiar orden de artistas desde Sanity. |
| QA-15 | Lectura horizontal, teclado y ausencia de Hora duplicado. |
| QA-16 | Sala sin imágenes ni mensaje de construcción. |
| QA-17 | Sala con una imagen sin controles. |
| QA-18 | Carrusel con varias fotos, orden y aislamiento entre salas. |
| QA-19 | Cambiar Instagram en Sanity y comprobar contacto y footer. |
| QA-20 | Modificar el mensaje compartido del formulario. |
| QA-21 | Alta válida y registro de consentimiento. |
| QA-22 | Rechazo sin consentimiento. |
| QA-23 | Una única bienvenida y éxito sin redirección a gestión. |
| QA-24 | Solicitud duplicada sin registros ni envíos redundantes. |
| QA-25 | Baja funcional, incluida la de un clic. |
| QA-26 | Nueva solicitud tras una baja y respeto de supresiones. |
| QA-27 | Confirmaciones históricas compatibles sin activación masiva. |
| QA-28 | Logos correctos en Gmail y Outlook, móvil y modo oscuro. |
| QA-29 | Edición con un solo botón editorial y enlaces funcionales en el pie. |
| QA-30 | Textos retirados ausentes de HTML, texto plano y preheaders. |

Revisar también fallos de almacenamiento y envío, reintentos y concurrencia. Las pruebas existentes de tests/unit/newsletter y tests/unit/site/newsletter-copy.test.ts son puntos de partida.

## 17. Encargo maestro para Gentle Shell

> Actúa como responsable de investigación técnica, implementación y verificación de Post-Cronos. Usa este informe completo y el original del Museo Evita como materiales de trabajo. Verifica los hallazgos con el repositorio y el despliegue disponible antes de decidir la solución.
>
> Lee AGENTS.md y la documentación local de Next.js pertinente antes de escribir código. Respeta los cambios previos, los datos publicados y la identidad visual. Presenta un diagnóstico inicial y organiza el trabajo según las cinco fases de la sección 15. Cubre PC-01 a PC-09, incluidos PC-07B y PC-08B.
>
> Reutiliza componentes y colecciones existentes. Mantén el orden editorial, el comportamiento adaptable, la accesibilidad y la posibilidad de eliminar copy. Evita valores predeterminados que repongan contenido borrado. No fijes nombres, URLs ni medidas dependientes del contenido actual.
>
> Para el newsletter, prioriza un alta directa con una bienvenida, preservando consentimiento, seguridad, control de abuso, compatibilidad histórica y bajas. No actives pendientes en masa. No envíes campañas reales ni alteres datos de producción sin autorización específica. No prometas ubicación en Principal.
>
> Ejecuta las verificaciones aplicables y registra QA-01 a QA-30. Entrega diagnóstico final, estado por requerimiento, archivos modificados, cambios de Sanity, recursos gráficos, comportamiento de altas y bajas, resultados de pruebas, capturas comparativas, riesgos, guía editorial, configuraciones externas pendientes y evaluación de preparación para producción. Distingue lo implementado, lo verificado y lo pendiente.
