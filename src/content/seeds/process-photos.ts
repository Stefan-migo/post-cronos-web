import type { ProcessPhotoDocument } from "../types";

/**
 * Process photography shown in the "/escuadrona" flex carousel.
 *
 * The ten photographs are the provisional selection handed over for the
 * front-end pass (originals in `docs/imagenes carousel escuadrona/`); they get
 * replaced from Sanity once the editorial set is approved. Titles are working
 * labels, alt texts describe what each frame shows, and `credit` names the
 * Escuadrona as the source of the register until the photographer credit
 * arrives with the CMS.
 */
const credit = "Registro de proceso · Escuadrona";

function photo(
  index: number,
  title: string,
  file: string,
  imageWidth: number,
  imageHeight: number,
  imageAlt: string,
): ProcessPhotoDocument {
  return {
    id: `proceso-${String(index).padStart(2, "0")}`,
    schemaVersion: 1,
    publishedAt: null,
    content: {
      title,
      imageUrl: `/escuadrona/proceso/${file}`,
      imageAlt,
      imageWidth,
      imageHeight,
      caption: "",
      credit,
      position: index - 1,
    },
  };
}

export const processPhotoSeeds: ProcessPhotoDocument[] = [
  photo(
    1,
    "Pintura sobre la mesa",
    "08-pintura-sobre-mesa.webp",
    1600,
    1200,
    "Dos integrantes de la Escuadrona pintan con esponjas sobre un pliego extendido en la mesa de trabajo.",
  ),
  photo(
    2,
    "Trabajo con respiradores",
    "01-amolado-con-respiradores.webp",
    1067,
    1600,
    "Dos integrantes de la Escuadrona con respiradores trabajan inclinadas sobre una pieza en el taller.",
  ),
  photo(
    3,
    "Dibujo mural",
    "04-dibujo-mural.webp",
    1600,
    1200,
    "Un artista interviene con un marcador un dibujo mural de gran formato.",
  ),
  photo(
    4,
    "Dibujo de gran formato",
    "03-dibujo-de-gran-formato.webp",
    1200,
    1600,
    "Un artista dibuja inclinado sobre un pliego de gran formato.",
  ),
  photo(
    5,
    "Volúmenes de papel",
    "05-volumenes-de-papel.webp",
    1600,
    1200,
    "Volúmenes geométricos de papel plegado sobre la mesa de trabajo.",
  ),
  photo(
    6,
    "Mezcla de pintura",
    "07-mezcla-de-pintura.webp",
    1200,
    1600,
    "Manos revolviendo pintura violeta en un balde sobre la mesa de trabajo.",
  ),
  photo(
    7,
    "Corte de una pieza",
    "09-corte-de-pieza.webp",
    1600,
    1200,
    "Manos cortando una plancha blanca con un cutter sobre la mesa del taller.",
  ),
  photo(
    8,
    "Trabajo en el taller",
    "02-trabajo-en-taller.webp",
    1200,
    1600,
    "Una persona sentada frente a una estructura de madera trabaja en el taller.",
  ),
  photo(
    9,
    "Tinta y herramientas",
    "06-tinta-y-herramientas.webp",
    1600,
    1200,
    "Un tintero, un termo y herramientas de dibujo sobre la mesa del taller.",
  ),
  photo(
    10,
    "Dibujo sobre panel",
    "10-dibujo-en-panel.webp",
    1600,
    1200,
    "Un artista dibuja de espaldas sobre un panel blanco de gran formato.",
  ),
];
