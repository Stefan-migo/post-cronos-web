import type { RoomDocument } from "../types";

/**
 * Source: dossier pages 7-9, verbatim, only trimmed to web length.
 * Slugs stay as they are because each one is already the room page URL:
 * `/salas/<slug>` (S19).
 *
 * Every room ships a photograph, rendered by the landing accordion and by its
 * own page, so `imageUrl`/`imageAlt`/`imageWidth`/`imageHeight` are present on
 * all three seeds. Files live in `public/salas/`, converted with ffmpeg from
 * the art-direction renders at native width and WebP quality 82.
 * Note the deliberate mismatch with the source file names: `sala3.png` is La
 * utopía and `sala2.png` is La tienda de los deseos (see L16).
 */
export const roomSeeds: RoomDocument[] = [
  {
    id: "room-distopia",
    schemaVersion: 1,
    slug: "la-distopia",
    publishedAt: null,
    content: {
      title: "La distopía",
      number: "01",
      summary:
        "Un laberinto denso. Frisos gráficos, maquetas arquitectónicas de la Escuadrona y esculturas de moda especulativa muestran el futuro que no queremos.",
      imageUrl: "/salas/la-distopia.webp",
      imageAlt:
        "Pasillo de La distopía: muros cubiertos de dibujos a pluma y dos vitrinas con cascos iluminados, uno ámbar y otro verde.",
      imageWidth: 1920,
      imageHeight: 1080,
      processTitle: "",
      processSubtitle: "",
      processEmptyMessage: "",
      showProcess: true,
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
      number: "02",
      summary:
        "Una sala solarpunk de pura experiencia sensorial. Luz, sonido y proyecciones envolventes en un entorno natural y verde, con organismos vivos.",
      imageUrl: "/salas/la-utopia.webp",
      imageAlt:
        "La utopía: sala oscura sobre piso de madera con un muro de paneles de luz y una mesa circular iluminada.",
      imageWidth: 1418,
      imageHeight: 790,
      processTitle: "",
      processSubtitle: "",
      processEmptyMessage: "",
      showProcess: true,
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
      number: "03",
      summary:
        "El cierre del viaje. Cada visitante expresa su visión del futuro con escritos, dibujos y audios, y la inteligencia artificial la transforma en imagen en tiempo real.",
      imageUrl: "/salas/la-tienda-de-los-deseos.webp",
      imageAlt:
        "La tienda de los deseos: vegetación exuberante y objetos domésticos oxidados entre proyecciones verdes.",
      imageWidth: 1803,
      imageHeight: 856,
      processTitle: "",
      processSubtitle: "",
      processEmptyMessage: "",
      showProcess: true,
      position: 3,
    },
  },
];
