import type { RoomDocument } from "../types";

/**
 * Source: dossier pages 7-9, verbatim, only trimmed to web length.
 * Slugs are anchors inside the landing page, not routes.
 * No room photography exists yet, so `imageUrl` stays absent.
 */
export const roomSeeds: RoomDocument[] = [
  {
    id: "room-distopia",
    schemaVersion: 1,
    slug: "la-distopia",
    publishedAt: null,
    content: {
      title: "La distopía",
      summary:
        "Un laberinto denso. Frisos gráficos, maquetas arquitectónicas de la Escuadrona y esculturas de moda especulativa muestran el futuro que no queremos.",
      position: 1,
    },
  },
  {
    id: "room-utopia",
    schemaVersion: 1,
    slug: "la-utopia",
    publishedAt: null,
    content: {
      title: "La utopía",
      summary:
        "Una sala solarpunk de pura experiencia sensorial. Luz, sonido y proyecciones envolventes en un entorno natural y verde, con organismos vivos.",
      position: 2,
    },
  },
  {
    id: "room-tienda-de-los-deseos",
    schemaVersion: 1,
    slug: "la-tienda-de-los-deseos",
    publishedAt: null,
    content: {
      title: "La tienda de los deseos",
      summary:
        "El cierre del viaje. Cada visitante expresa su visión del futuro con escritos, dibujos y audios, y la inteligencia artificial la transforma en imagen en tiempo real.",
      position: 3,
    },
  },
];
