import type { EscuadronaPageDocument } from "../types";

/**
 * Copy of `/escuadrona` plus the technical credits from dossier page 11
 * («FICHA TÉCNICA»). Credits are not profiles: they keep their own ordered
 * list instead of becoming `teamMember` documents.
 */
export const escuadronaPageSeed: EscuadronaPageDocument = {
  id: "escuadrona-page",
  schemaVersion: 1,
  publishedAt: null,
  content: {
    eyebrow: "Hora French · Post-Cronos",
    heading: "Escuadrona",
    intro:
      "La Escuadrona firma la dirección, la curaduría, la producción y la construcción material de Post-Cronos. Estas son las personas que lo hacen posible.",
    artistRoleLabel: "Dirección",
    teamGridTitle: "Quiénes construyen Post-Cronos",
    creditsTitle: "Créditos",
    backgroundUrl: "/escuadrona/escuadrona-hero.webp",
    backgroundAlt:
      "Dos integrantes de la Escuadrona con respiradores trabajan sobre una pieza en el taller.",
    credits: [
      { label: "Dirección", people: ["Hora French"] },
      { label: "Curaduría", people: ["Luz Novillo Corvalán"] },
      { label: "Producción general", people: ["Emilia Benzo"] },
      { label: "Producción ejecutiva", people: ["Gastón Revol"] },
      { label: "Producción y Comunicación", people: ["Daniel Santos", "Camila Jorquera Vocos"] },
      { label: "Coordinación Sala Solarpunk", people: ["Noe de los Pájaros"] },
      { label: "Coordinación Arte Cinético", people: ["Pablo Lavezzari"] },
      { label: "Coordinación Maqueta Sala 1", people: ["Nicolás Cabral"] },
      {
        label: "Coordinación Organismos Vivos",
        people: ["Natalia Fernández"],
        note: "Asistente: Maribel Nicolal",
      },
      { label: "Iluminación", people: ["Sebastián Ferrero"] },
      { label: "Escultura", people: ["Juan Pablo Peralta", "Federica Jachymiak"] },
      { label: "Dibujo", people: ["Hora French", "Gino Trefilio", "Jorge Adalpi"] },
      {
        label: "Artistas invitados",
        people: ["Lucas Aguirre (video)", "Octavio Revol Molina (hologramas)"],
      },
      { label: "Asistencia de escenografía", people: ["Estefanía Martínez", "Claudia Domingues"] },
      { label: "Asistencia de producción", people: ["Teo Jachuk"] },
      {
        label: "Prácticas profesionales Diseño Industrial, FAUD",
        people: ["Lourdes Palaver", "María Paz Quintas", "Paola Castañeda"],
        note: "Tutor: Diego Speroni",
      },
    ],
  },
};
