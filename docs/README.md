# Plan de implementación de Post-Cronos

La web se preparará para consumir contenido publicado de una instalación independiente de HandCode CMS. Esta documentación define el alcance y los contratos propuestos; no acredita una integración operativa.

## Orden de lectura

1. [Inventario de contenido editable](content-models.md): modelos, campos y restricciones.
2. [Contrato de consumo](content-contract.md): proveedor local, futura API, publicación y fallos.
3. [Dependencias de HandCode](handcode-integration.md): trabajo pendiente y criterios de entrega.

## Decisiones acordadas

| Tema | Decisión |
|---|---|
| Inicio | Hero, proyecto y tres salas, introducción a Escuadrona, newsletter y contacto |
| Escuadrona | Página propia, Masonry inspirado en React Bits y giro por clic/toque/teclado |
| Proceso | Flex Carousel con fotografías administrables |
| Newsletter | Archivo y URL por edición; envío por email y liberación pública posterior |
| Administración | HandCode separado; sin segundo panel ni MCP dentro de Post-Cronos |
| Datos iniciales | Contenido local validado, con IDs estables y migración posterior controlada |
| Fuera de esta entrega | La ciudad dibuja su futuro; recreación web de las instalaciones interactivas |

## Referencias

- Dossier: `DOSSIER POST-CRONOS  (1).pdf`, en esta carpeta.
- [React Bits Masonry](https://www.reactbits.dev/components/masonry).
- [React Bits Flex Carousel](https://www.reactbits.dev/components/flex-carousel).
- Guía suministrada: «Construir un sitio preparado para HandCode CMS/MCP», versión 0.1, 9 de diciembre de 2026.
- Base de HandCode revisada: commit `f7034514813c797bc2a0c59811893b40a324a7fa`. Se leyeron modelos, rutas y tracking; no se ejecutaron pruebas ni se verificó un despliegue.

## Próximo paso

Validar estos contratos con la evolución de HandCode antes de crear los modelos del cliente. Después, implementar el proveedor local y la web con los mismos contratos. La nómina definitiva, los textos, los originales gráficos y las reglas del newsletter siguen pendientes de contenido o decisión.
