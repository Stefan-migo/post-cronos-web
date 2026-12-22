import type { NewsletterPageDocument } from "../types";

/**
 * Copy of `/newsletter` and the reading page. The archive intro repeats the
 * landing intro on purpose: each page has its own editable field so one can
 * change without the other.
 */
export const newsletterPageSeed: NewsletterPageDocument = {
  id: "newsletter-page",
  schemaVersion: 1,
  publishedAt: null,
  content: {
    heading: "Suscribite a nuestro newsletter",
    intro:
      "Viví de cerca el proceso de la Escuadrona y enterate de novedades y avances de la muestra.",
    note: "No hace falta confirmar ningún enlace: tu suscripción queda activa al instante. Podés darte de baja cuando quieras desde cualquier correo o desde Gestión de suscripción.",
    heroImageUrl: "/newsletter/cartas-desde-2060.webp",
    archiveTitle: "Archivo",
    archiveCountTemplate: "{count} ediciones públicas",
    archiveEmptyTitle: "Archivo vacío",
    archiveEmptyBody:
      "Todavía no hay ediciones públicas. Cada edición aparece acá después de su envío por correo y de su liberación pública; mientras tanto no existe una URL que la exponga.",
    editionReadLabel: "Leer edición",
    editionBackLabel: "← Archivo",
    editionContinueLabel: "Seguir leyendo",
    editionClosingNote: "Esta edición también se envió por correo.",
    editionManagePrompt: "Si cambiaste de opinión,",
    editionManageLabel: "gestioná tu suscripción",
  },
};
