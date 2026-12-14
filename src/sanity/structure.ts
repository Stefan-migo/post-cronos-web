import type { StructureResolver } from "sanity/structure";

/**
 * Fixed document ids for the singleton documents. The provider reads them by
 * schema type, so the id only has to be stable across environments.
 */
export const SINGLETON_IDS = {
  siteSettings: "site-settings",
  homePage: "home-page",
  project: "project-post-cronos",
  escuadronaPage: "escuadrona-page",
  newsletterPage: "newsletter-page",
  artist: "artist-hora-french",
} as const;

export const COLLECTION_TYPES = [
  "room",
  "teamMember",
  "processPhoto",
  "newsletterEdition",
] as const;

export const structure: StructureResolver = (S) =>
  S.list()
    .title("Contenido")
    .items([
      S.listItem()
        .title("Configuración del sitio")
        .id("site-settings")
        .child(
          S.document()
            .schemaType("siteSettings")
            .documentId(SINGLETON_IDS.siteSettings)
            .title("Configuración del sitio"),
        ),
      S.listItem()
        .title("Página de inicio")
        .id("home-page")
        .child(
          S.document()
            .schemaType("homePage")
            .documentId(SINGLETON_IDS.homePage)
            .title("Página de inicio"),
        ),
      S.listItem()
        .title("Proyecto")
        .id("project-post-cronos")
        .child(
          S.document()
            .schemaType("project")
            .documentId(SINGLETON_IDS.project)
            .title("Proyecto"),
        ),
      S.listItem()
        .title("Página de La Escuadrona")
        .id("escuadrona-page")
        .child(
          S.document()
            .schemaType("escuadronaPage")
            .documentId(SINGLETON_IDS.escuadronaPage)
            .title("Página de La Escuadrona"),
        ),
      S.listItem()
        .title("Página del newsletter")
        .id("newsletter-page")
        .child(
          S.document()
            .schemaType("newsletterPage")
            .documentId(SINGLETON_IDS.newsletterPage)
            .title("Página del newsletter"),
        ),
      S.listItem()
        .title("Artista: Hora French")
        .id("artist-hora-french")
        .child(
          S.document()
            .schemaType("artist")
            .documentId(SINGLETON_IDS.artist)
            .title("Artista: Hora French"),
        ),
      S.divider(),
      S.documentTypeListItem("room").title("Salas"),
      S.documentTypeListItem("teamMember").title("Equipo"),
      S.documentTypeListItem("processPhoto").title("Fotos del proceso"),
      S.documentTypeListItem("newsletterEdition").title("Ediciones del newsletter"),
    ]);
