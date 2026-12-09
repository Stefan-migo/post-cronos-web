# Estado de la integración con HandCode

Este documento separa dos cosas que es fácil confundir: **web preparada para HandCode** (lo que este
repositorio ya implementa) e **integración comprobada y operativa** (lo que HandCode todavía no ofrece).

Base revisada: commit `f7034514813c797bc2a0c59811893b40a324a7fa`, idéntico al HEAD observado en
`D:\proyect\HandcodeCMS\handcode-cms`. No se modificó ni se ejecutó ese repositorio.

## Lo que HandCode sirve hoy

Verificado leyendo el código de las rutas, no la documentación:

| Capacidad | Estado real |
| --- | --- |
| `GET /api/cms/v1/content/{model}` | Existe, pero con `model` limitado por un literal en el código: sólo `works`. |
| `GET /api/cms/v1/singletons/{model}` | Existe, limitado a `home`. Sin `slug` en la respuesta. |
| Paginación | `limit` (máx. 100) y `offset`. Sin filtros, sin orden, sin búsqueda por slug. |
| Envelope | Lista: `{ data: [...], pagination: { limit, offset, total } }`. Singleton: `{ data: {...} }`. |
| Documento | `{ document_id, slug?, data, schema_version, published_at }`. |
| Errores | `{ code, message, requestId }`; `404 NOT_FOUND`, `400 INVALID_PAGINATION`, `500 INTERNAL_ERROR`. |
| Borradores | Estructuralmente inaccesibles: las rutas leen sólo snapshots publicados. |
| Globals | **No existe endpoint.** |
| Medios / R2 | **No existe.** El esquema incluso prohíbe archivos en campos URL. |
| Preview | **No existe.** `PREVIEW_SECRET` está declarado y sin uso. |
| Negociación de `schema_version` | **No existe.** Se devuelve un entero y no se negocia. |
| `ETag` / `Cache-Control` | **No se envían.** |
| API de escritura | **No existe ruta** (`/api/cms` editorial ausente). |

Además, `anon` puede leer `cms.publications` completo por PostgREST: la restricción a `works` y `home`
es del HTTP API, no de los grants de base.

## Lo que este sitio implementa (web preparada)

`src/content/providers/handcode.ts`, escrito exactamente contra las formas de arriba:

- Valida el envelope y cada documento con los mismos esquemas zod que usa el proveedor local.
- Recorre toda la paginación y ordena editorialmente por `position`/ID después de completar las páginas.
- Rechaza una `schema_version` desconocida con error explícito, en lugar de degradar.
- Timeout de 8 s, reintentos acotados sólo ante 5xx/429/red, sin reintentar 4xx ni ocultar errores de contrato.
- Diferencia `404` (no hay snapshot publicado) de «el CMS está caído».
- Reutiliza respuestas con `revalidate` configurable (TTL inicial 300 s).
- Configuración incompleta (`CONTENT_SOURCE=handcode` sin `HANDCODE_CMS_URL`) falla de forma visible; nunca
  cae de vuelta a seeds.

Cubierto por pruebas (`tests/unit/content/handcode-provider.test.ts`): mapeo de singleton, paginación
completa, versión incompatible, 404, contrato inválido, globals ausente, newsletters rechazadas y CMS
inalcanzable.

## Lo que falta del lado de HandCode (bloquea cambiar `CONTENT_SOURCE`)

| ID | Necesidad | Efecto observado hoy en el sitio |
| --- | --- | --- |
| HC-01 | Registrar los modelos de `docs/content-models.md` en la instalación | Ningún modelo del sitio existe en el CMS. |
| HC-02 | Servir colecciones, singletons **y globals** del cliente, sin literales en el código | `siteSettings` es imposible por HTTP: el sitio responde error de configuración. |
| HC-03 | Editor, aprobación y preview reales | No hay preview; el sitio no lo finge. |
| HC-04 | Propagación y invalidación | Sin `ETag`/`Cache-Control`; el TTL es una suposición hasta acordarlo. |
| HC-05 | Biblioteca de medios y subida a R2 | Sin medios: los campos de imagen quedan opcionales (ver `DECISIONS.md` D4). |
| HC-06 | Formato editorial del cuerpo | El sitio acepta una unión de bloques validada (D6). |
| HC-07 | Fechas, programación y acceso anticipado | El sitio se niega a leer newsletters por HTTP: la API pública no tiene frontera de liberación. |
| HC-08 | Contratos/versionado e importación idempotente | Sin importación: los seeds son la única fuente. |

## Cómo pasar a HandCode cuando HC-01/HC-02 estén

1. Convertir los seeds en una importación idempotente, preservando `id` y `slug` (HC-08).
2. Comparar recuentos y contenido antes del corte.
3. Definir `CONTENT_SOURCE=handcode` y `HANDCODE_CMS_URL` en el entorno de staging.
4. Verificar en staging: guardar un borrador no cambia la web; una aprobación obsoleta se rechaza; la
   caída del CMS no sustituye contenido válido por vacío; la publicación se refleja y se recupera.
5. Recién después, retirar los seeds como fuente editable. Sin sincronización bidireccional.

## Criterios de aceptación

**Sitio preparado** — cumplido salvo los puntos marcados:

- [x] Modelos y restricciones del inventario materializados en validadores.
- [ ] Seeds con contenido real aprobado e IDs estables; placeholders excluidos del lanzamiento.
      → IDs estables y placeholders inventariados; `npm run check:launch` falla, como debe.
- [x] Proveedor local intercambiable y componentes independientes del origen.
- [x] Masonry con flip accesible y tamaño estable.
- [x] Hero por capas, con movimiento reducido y composición móvil; capa del casco marcada como provisional.
- [x] Dependencias pendientes visibles; ningún panel, preview ni subida presentados como operativos.

**Integración entregable** — no cumplido: depende del trabajo de HandCode listado arriba.
