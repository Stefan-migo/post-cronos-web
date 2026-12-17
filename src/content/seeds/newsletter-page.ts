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
    heading: "Cartas desde 2060",
    intro:
      "Una carta desde 2060. Suscribite para recibir las ediciones del newsletter: avances de la muestra, el proceso de la Escuadrona y las preguntas que abre cada sala.",
    note: "La suscripción se confirma por correo. Hasta que confirmes el enlace, no recibís ninguna edición. El acceso con Google no es necesario y no otorga ningún permiso editorial.",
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
