import type { ProjectDocument } from "../types";

/**
 * Source: dossier pages 2-4 and 6. `venue` and `dateLabel` come from the cover
 * of the dossier; `docs/content-models.md` requires confirming both before they
 * are presented as final. The UI renders them with a "pendiente" marker driven
 * by `seeds/provenance.ts`, never as confirmed data.
 *
 * `visitInfo` is intentionally absent: the dossier has no address, hours or
 * accessibility information, and inventing any of them is out of bounds.
 */
export const projectSeed: ProjectDocument = {
  id: "project-post-cronos",
  schemaVersion: 1,
  publishedAt: null,
  content: {
    title: "Post-Cronos",
    description:
      "«El lugar que conocías sigue ahí, pero ya no lo reconocés.»\n\nPost-Cronos imagina cómo podría ser Córdoba en el año 2060 y lo hace con el público adentro: arte tradicional, diseño especulativo y tecnología inmersiva puestos al servicio de una pregunta simple.\n\n«No podemos crear lo que no podemos imaginar primero», dicen Dunne & Raby, y la muestra parte de esa idea: para construir el futuro, primero hay que dibujarlo. La propuesta es imaginar futuros deseables de una forma lúdica e inmersiva, y hacerlo en comunidad.\n\nEn la muestra, el público deja de ser espectador para convertirse en co-creador de su propio destino.",
    venue: "Museo Evita Palacio Ferreyra",
    dateLabel: "Julio 2027",
  },
};
