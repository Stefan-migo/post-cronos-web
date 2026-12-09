import type { ArtistDocument } from "../types";

/**
 * Source: dossier page 10, the only artist biography the document contains.
 * Quoted works are the dossier's own captions.
 */
export const artistSeed: ArtistDocument = {
  id: "artist-hora-french",
  schemaVersion: 1,
  publishedAt: null,
  content: {
    name: "Hora French",
    bio: "Hora French (Córdoba, 1982) construye universos surrealistas desde el dibujo. Lleva veinte años entre el street art, la dirección de arte para cine, la animación y las instalaciones inmersivas.\n\nEntre sus trabajos se cuentan REESCH (Luxemburgo, Capital Europea de la Cultura), Ficción (Museo Emilio Caraffa), Animal Moribus (film) y Animalario (murales).\n\nPost-Cronos es su primera muestra como dirección de una instalación inmersiva de esta escala: un laboratorio social sobre el tiempo, imaginado junto a la Escuadrona y abierto a la voz de la ciudad.",
  },
};
