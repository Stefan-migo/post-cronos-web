import type { ProjectDocument } from "../types";

/**
 * Source: dossier pages 2-4 and 6. `venue` and `dateLabel` are confirmed by the
 * project (Museo Evita Palacio Ferreyra, julio de 2027) and are shown as final
 * data, without a "pendiente" marker.
 *
 * `visitInfo` is intentionally empty: the dossier has no address, hours or
 * accessibility information, and inventing any of them is out of bounds. The
 * explicit empty string keeps the clearable contract field present.
 */
export const projectSeed: ProjectDocument = {
  id: "project-post-cronos",
  schemaVersion: 1,
  publishedAt: null,
  content: {
    title: "Post-Cronos",
    subtitle: "",
    description:
      "Un laboratorio social sobre el tiempo convertido en una muestra.\n\nPost-Cronos es una instalación inmersiva de Hora French que imagina cómo podría ser Córdoba en el año 2060. Tiende un puente entre los miedos y las esperanzas actuales y la Córdoba posible de 2060. Fusiona arte tradicional, diseño especulativo y tecnología inmersiva para convertir el Palacio Ferreyra en una máquina del tiempo.\n\nEl lugar que conocías sigue ahí, pero ya no lo reconocés: el recorrido combina arte, tecnología y participación colectiva para pensar qué futuro queremos construir.\n\nPost-Cronos parte de la simple idea de que, para construir el futuro, primero hay que dibujarlo. La muestra propone imaginar futuros deseables, de una forma lúdica e inmersiva, y hacerlo en comunidad.\n\nEn la muestra, el público deja de ser espectador para convertirse en co-creador de su propio destino.",
    venue: "Museo Evita Palacio Ferreyra",
    venueCaption: "Sede",
    dateLabel: "Julio 2027",
    dateCaption: "Fecha",
    visitInfo: "",
    quote: "No podemos crear lo que no podemos imaginar primero.",
    quoteSource: "Dunne & Raby",
    closingLine: "Es una invitación, no una advertencia.",
    journeyImageUrl: "/muestra/recorrido-planta.webp",
    journeyImageAlt:
      "Planta isométrica del Palacio Ferreyra: las tres salas rectangulares alrededor de un patio central oscuro, unidas por cuatro pasillos en loop.",
    sectionImageUrl: "/muestra/observador-2060.webp",
    sectionImageAlt:
      "Figura con máscara esférica negra que mira por un catalejo dorado, cubierta por un velo bordado que se despliega sobre un fondo azul profundo.",
  },
};
