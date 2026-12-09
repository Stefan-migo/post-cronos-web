/**
 * Full technical credits from dossier page 11 («FICHA TÉCNICA»).
 *
 * These are credits, not profiles: the inventory has no credit-list model and
 * `docs/content-models.md` forbids turning every credit into an individual
 * `team` document. Until a model exists they live here as validated data, so
 * no component carries editorial strings.
 */
export interface CreditGroup {
  readonly label: string;
  readonly people: readonly string[];
  readonly note?: string;
}

export const credits: readonly CreditGroup[] = [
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
];
