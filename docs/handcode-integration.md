# Dependencias para integrar HandCode

Post-Cronos puede comenzar con contenido local. La entrega de administración depende de completar y verificar las capacidades siguientes en una instalación propia. Esta lista no autoriza cambios en el repositorio HandCode ni declara tareas implementadas.

## Base revisada

Commit `f7034514813c797bc2a0c59811893b40a324a7fa`, coincidente con la guía suministrada. Se revisaron el registry, los modelos MIDI, las rutas públicas y `odd/tasks/fase-1-midi.md`.

Se observaron tipos planos, lectura pública restringida a `works` y `home`, T4a registrada y T4b/T6/T7 pendientes en el tracking. Media y MCP pertenecen a fases posteriores. Revalidar el commit efectivo antes de integrar; no se ejecutó la suite ni se certificó producción.

## Trabajo a coordinar

| ID | Necesidad | Responsable propuesto | Condición de cierre |
|---|---|---|---|
| HC-01 | Configurar modelos Post-Cronos del inventario | Instalación/configuración CMS | Registry y validadores aceptan los documentos previstos, sin alterar modelos de otro cliente |
| HC-02 | Lectura de colecciones, singletons y globals del cliente | Equipo HandCode | Endpoints documentados, paginación y errores probados; solo snapshots autorizados |
| HC-03 | Editor, aprobación y preview reales | Equipo HandCode + sitio para preview | Borrador aislado; autorización y conflicto de versión comprobados; preview del sitio real |
| HC-04 | Propagación a la web | Equipo HandCode + sitio | Publicación identifica versión visible; invalidación/build recuperable tras fallo |
| HC-05 | Biblioteca y subida a R2 | Equipo HandCode | Carga autorizada, referencias estables, metadatos y publicación; sin biblioteca paralela |
| HC-06 | Formato editorial de newsletters | Equipo HandCode + sitio | Modelo validado y render seguro para email/web; formato soportado por el editor |
| HC-07 | Fechas, programación y acceso anticipado | Integración de newsletters + HandCode | Fechas validadas, zona horaria explícita, publicación automática y ausencia de filtraciones públicas |
| HC-08 | Contratos/versionado e importación | Equipo HandCode + sitio | Release/commit fijado, carga idempotente y política de migración probada |

No se necesita MCP para lanzar la web consumidora. Su futuro adaptador debe operar a través de los mismos permisos y servicios editoriales. Post-Cronos no implementará un servidor MCP propio.

## Operación privada del sitio

| Área | Alcance que debe resolverse |
|---|---|
| Suscripción | Email confirmado, consentimiento explícito y Google opcional separado de membresía CMS |
| Resend | Envío de prueba, programación, snapshot enviado, bajas, rebotes y reintentos sin duplicados |
| Contacto | Validación, protección contra abuso, clasificación de consulta y entrega al destinatario configurado |
| Identidad | Separar suscriptores, editores y operadores; ningún alta pública otorga rol editorial |
| Infraestructura | Cuentas propias, secretos de servidor, dominio y remitentes autenticados; definir buzón corporativo aparte |

La ubicación de los datos operativos privados se definirá antes de implementar. Si se usa Supabase, aplicar permisos/RLS correspondientes y no exponerlos mediante la API editorial pública. No duplicar el núcleo editorial para almacenar el contenido de newsletters.

## Decisiones pendientes

1. Newsletter general por calendario o secuencia desde la primera edición para cada alta. La recomendación inicial es bienvenida y próximos envíos generales; falta confirmación del equipo.
2. Intervalo entre envío y publicación pública. Las 48 horas son un ejemplo propuesto, no un valor aprobado.
3. Formato inicial del cuerpo: texto plano o extensión editorial con imágenes/enlaces/subtítulos.
4. Caducidad y alcance del acceso anticipado; qué sucede con esos enlaces tras la liberación o retirada.
5. Hosting del sitio y mecanismos efectivos de caché, propagación y programación.
6. Disponibilidad de media en HandCode para el lanzamiento. Si sigue pendiente, acordar carga inicial gestionada por desarrollo con URLs estables; no presentar esa alternativa como autoservicio.

## Aceptación: sitio preparado

- [ ] Modelos y restricciones del inventario materializados en validadores.
- [ ] Seeds con contenido real aprobado e IDs estables; placeholders excluidos del lanzamiento.
- [ ] Proveedor local intercambiable y componentes independientes del origen.
- [ ] Masonry con flip accesible y tamaño estable, probado con textos límite en móvil.
- [ ] Hero con capas originales, movimiento reducido y composición móvil verificados.
- [ ] Dependencias pendientes visibles; ningún panel, preview o subida presentado como operativo antes de tiempo.

## Aceptación: integración entregable

- [ ] Endpoints reales del cliente y validación runtime del adaptador.
- [ ] Paginación completa y orden editorial correcto.
- [ ] Importación inicial comprobada y HandCode como única fuente editable.
- [ ] Guardar borrador no cambia la web; una aprobación obsoleta se rechaza.
- [ ] Preview autorizado sin filtraciones a caché, sitemap o indexación.
- [ ] Publicación se refleja en staging y puede recuperarse después de un fallo de propagación.
- [ ] Caída del CMS no sustituye contenido válido por vacío o seeds antiguos.
- [ ] Usuarios ajenos al equipo no pueden editar ni aprobar.
- [ ] Newsletter anticipado inaccesible públicamente incluso por URL directa/API/metadatos.
- [ ] Suscripción, envío, baja y liberación pública probados de punta a punta.
- [ ] Carga multimedia probada, si forma parte de la entrega acordada.
- [ ] Instalación, backups, recuperación y titularidad de cuentas documentados.

## Secuencia propuesta

Inventario y contratos → validadores/proveedor local → diseño y web pública → contratos HandCode disponibles → integración y migración → staging y entrega. El prototipo del hero puede avanzar en paralelo al trabajo del CMS cuando estén disponibles los recursos gráficos.
