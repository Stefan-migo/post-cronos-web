# Plan de implementación de Post-Cronos

La web consume contenido editorial desde **Sanity**, con su Studio embebido en `/studio`, o desde los
seeds locales versionados en desarrollo y tests. Esta documentación define el alcance y los contratos;
no acredita por sí sola una integración operativa con credenciales reales.

## Orden de lectura

1. [Integración con Sanity](sanity-integration.md): qué se edita dónde, Studio, CORS, webhook, seeds y envío.
2. [Inventario de contenido editable](content-models.md): tipos Sanity, campos y restricciones.
3. [Contrato de consumo](content-contract.md): proveedores `local`/`sanity`, caché, fallos y newsletters.

## Decisiones acordadas

| Tema | Decisión |
|---|---|
| Inicio | Hero, proyecto y tres salas, introducción a Escuadrona, newsletter y contacto |
| Escuadrona | Página propia, Masonry inspirado en React Bits y giro por clic/toque/teclado |
| Proceso | Grid con hover y lightbox en `/salas/<slug>`; carrusel Flex en `/escuadrona`; fotografías administrables (`processPhoto`) |
| Newsletter | Archivo y URL por edición; envío por email y liberación pública posterior |
| Administración | Sanity Studio embebido en `/studio`; sin segundo panel ni MCP dentro de Post-Cronos |
| Datos iniciales | Contenido local validado, con IDs estables y carga idempotente a Sanity con `seed:sanity` |
| Fuera de esta entrega | La ciudad dibuja su futuro; recreación web de las instalaciones interactivas |

## Referencias

- Dossier: `DOSSIER POST-CRONOS  (1).pdf`, en esta carpeta.
- [React Bits Masonry](https://www.reactbits.dev/components/masonry).
- [React Bits Flex Carousel](https://www.reactbits.dev/components/flex-carousel).
- Documentación de Sanity: https://www.sanity.io/docs

## Próximo paso

Cargar los seeds con `npm run seed:sanity`, configurar el origen del sitio en CORS y el webhook
`/api/revalidate/sanity`, y avanzar con la nómina definitiva, los textos, los originales gráficos y las
reglas pendientes del newsletter.
