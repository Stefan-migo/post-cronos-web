import type { HomeDocument } from "../types";

/**
 * Source: dossier pages 1-4 and 6, adapted to short web copy. No claim here
 * goes beyond the dossier text.
 */
export const homeSeed: HomeDocument = {
  id: "home-post-cronos",
  schemaVersion: 1,
  publishedAt: null,
  content: {
    title: "Post-Cronos",
    tagline: "Un futuro posible para Córdoba.",
    projectIntro:
      "Post-Cronos es una instalación inmersiva de Hora French que imagina cómo podría ser Córdoba en el año 2060. El recorrido combina arte, tecnología y participación colectiva para pensar qué futuro queremos construir.\n\nUn laboratorio social sobre el tiempo convertido en una muestra. Tiende un puente entre los miedos y las esperanzas actuales y la Córdoba posible de 2060: fusiona arte tradicional, diseño especulativo y tecnología inmersiva para convertir el Palacio Ferreyra en una máquina del tiempo.\n\nEs una invitación, no una advertencia.",
    journeyTitle: "El recorrido",
    journeyIntro:
      "Tres salas del Palacio Ferreyra y un circuito en loop: cuatro pasillos rodean el recorrido, como un viaje que siempre vuelve a empezar. El visitante entra como espectador y sale como viajero que dejó su huella en el futuro.",
    roomsCtaLabel: "Conocé la sala",
    teamTitle: "Escuadrona",
    teamIntro:
      "Dirección, curaduría, producción y construcción material: la Escuadrona es el equipo que hizo posible Post-Cronos. Artistas, coordinadores y asistentes que convirtieron una idea sobre 2060 en tres salas para recorrer.",
    teamCtaLabel: "Conocé a la Escuadrona",
    teamImageUrl: "/escuadrona/escuadrona-landing.webp",
    teamImageAlt:
      "Dos integrantes de la Escuadrona pintan con esponjas sobre un pliego extendido en la mesa de trabajo.",
    newsletterTitle: "Cartas desde 2060",
    newsletterIntro:
      "Una carta desde 2060. Suscribite para recibir las ediciones del newsletter: avances de la muestra, el proceso de la Escuadrona y las preguntas que abre cada sala.",
    newsletterListTitle: "Últimas ediciones",
    newsletterCtaLabel: "Ver archivo",
    contactTitle: "Prensa, sponsors y colaboraciones",
    contactLede: "Elegí el motivo y contanos qué necesitás. Leemos todo lo que llega.",
    contactMailtoLabel: "También podés escribir a",
    // Hero layers are built from repository brand assets; see docs/DECISIONS.md.
    heroImageAlt:
      "Composición estrellada de Post-Cronos: un casco de astronauta flota frente al símbolo de la muestra y un haz de luz sale de su visor hacia la marca.",
    seoTitle: "Post-Cronos — Un futuro posible para Córdoba",
    seoDescription:
      "Instalación inmersiva de Hora French que imagina la Córdoba de 2060. Arte, tecnología y participación colectiva en el Palacio Ferreyra.",
  },
};
