import type { NewsletterDocument, ProcessPhotoDocument } from "../types";

/**
 * Development-only fixtures.
 *
 * Loaded only when `CONTENT_FIXTURES=1`. The plates are generated placeholders
 * that say so inside the image, and the sample editions are marked as samples
 * in their own titles. `npm run check:launch` refuses to pass while fixtures
 * are enabled, so they can never be mistaken for approved content.
 */
export const fixtureProcessPhotos: ProcessPhotoDocument[] = [
  {
    id: "fixture-proceso-01",
    schemaVersion: 1,
    publishedAt: null,
    content: {
      title: "Placa de muestra 01",
      imageUrl: "/fixtures/placa-01.svg",
      imageAlt: "Placa de muestra con la leyenda fotografía pendiente de aprobación.",
      imageWidth: 1200,
      imageHeight: 1500,
      caption: "Reemplazar por fotografía del proceso con crédito aprobado.",
      credit: "MUESTRA DE DESARROLLO",
      position: 1,
    },
  },
  {
    id: "fixture-proceso-02",
    schemaVersion: 1,
    publishedAt: null,
    content: {
      title: "Placa de muestra 02",
      imageUrl: "/fixtures/placa-02.svg",
      imageAlt: "Placa de muestra con la leyenda fotografía pendiente de aprobación.",
      imageWidth: 1600,
      imageHeight: 1000,
      caption: "Reemplazar por fotografía del proceso con crédito aprobado.",
      credit: "MUESTRA DE DESARROLLO",
      position: 2,
    },
  },
  {
    id: "fixture-proceso-03",
    schemaVersion: 1,
    publishedAt: null,
    content: {
      title: "Placa de muestra 03",
      imageUrl: "/fixtures/placa-03.svg",
      imageAlt: "Placa de muestra con la leyenda fotografía pendiente de aprobación.",
      imageWidth: 1200,
      imageHeight: 1200,
      caption: "Reemplazar por fotografía del proceso con crédito aprobado.",
      credit: "MUESTRA DE DESARROLLO",
      position: 3,
    },
  },
  {
    id: "fixture-proceso-04",
    schemaVersion: 1,
    publishedAt: null,
    content: {
      title: "Placa de muestra 04",
      imageUrl: "/fixtures/placa-04.svg",
      imageAlt: "Placa de muestra con la leyenda fotografía pendiente de aprobación.",
      imageWidth: 1000,
      imageHeight: 1400,
      caption: "Reemplazar por fotografía del proceso con crédito aprobado.",
      credit: "MUESTRA DE DESARROLLO",
      position: 4,
    },
  },
];

export const fixtureNewsletters: NewsletterDocument[] = [
  {
    id: "fixture-edicion-02",
    schemaVersion: 1,
    slug: "edicion-02-muestra",
    publishedAt: null,
    content: {
      title: "Edición 02 — Muestra de desarrollo",
      excerpt:
        "Edición de muestra para verificar el archivo, la lectura y el sitemap. No describe contenido aprobado.",
      body: [
        { kind: "paragraph", text: "Este cuerpo existe para probar el render de bloques." },
        { kind: "heading", text: "Una sala solarpunk" },
        {
          kind: "paragraph",
          text: "Luz, sonido y proyecciones envolventes en un entorno natural y verde, con organismos vivos.",
        },
        { kind: "quote", text: "Es una invitación, no una advertencia." },
        { kind: "list", items: ["Primer elemento de una lista", "Segundo elemento"] },
      ],
      sentAt: "2026-02-01T12:00:00-03:00",
      releasedAt: "2026-02-03T12:00:00-03:00",
      seoTitle: "Edición 02 — Muestra de desarrollo",
      seoDescription: "Edición de muestra usada para verificar el archivo público del newsletter.",
    },
  },
  {
    id: "fixture-edicion-01",
    schemaVersion: 1,
    slug: "edicion-01-muestra",
    publishedAt: null,
    content: {
      title: "Edición 01 — Muestra de desarrollo",
      excerpt: "Primera edición de muestra, ya enviada y liberada.",
      body: [
        { kind: "paragraph", text: "Cuerpo de muestra de la primera edición." },
        { kind: "paragraph", text: "Segundo párrafo para comprobar el ritmo de lectura." },
      ],
      sentAt: "2026-01-01T12:00:00-03:00",
      releasedAt: "2026-01-02T12:00:00-03:00",
      seoTitle: "Edición 01 — Muestra de desarrollo",
      seoDescription: "Edición de muestra usada para verificar el archivo público del newsletter.",
    },
  },
  {
    id: "fixture-edicion-anticipada",
    schemaVersion: 1,
    slug: "edicion-03-anticipada",
    publishedAt: null,
    content: {
      title: "Edición 03 — Aún no pública",
      excerpt:
        "Edición programada a futuro: nunca debe aparecer en el archivo, el sitemap ni una respuesta HTTP.",
      body: [{ kind: "paragraph", text: "Si este texto se ve en el navegador, el portón falló." }],
      sentAt: "2099-07-01T12:00:00-03:00",
      releasedAt: "2099-07-10T12:00:00-03:00",
      seoTitle: "Edición 03 — Aún no pública",
      seoDescription: "Edición futura usada para verificar que el contenido no liberado no se filtra.",
    },
  },
];
