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

export const structure: StructureResolver = (S) => {
  const escuadronaPhotos = S.documentTypeList("processPhoto").title("Fotos del proceso");
  const unassignedPhotos =
    typeof escuadronaPhotos.filter === "function"
      ? escuadronaPhotos.filter('_type == "processPhoto" && !defined(room)')
      : escuadronaPhotos;

  return S.list()
    .title("Contenido")
    .items([
      S.listItem()
        .title("Landing page · /")
        .id("landing-page")
        .child(
          S.list()
            .title("Landing page · /")
            .items([
              S.listItem()
                .title("Secciones de la landing")
                .id("landing-home-page")
                .child(
                  S.document()
                    .schemaType("homePage")
                    .documentId(SINGLETON_IDS.homePage)
                    .title("Secciones de la landing"),
                ),
              S.listItem()
                .title("¿Qué es Postcronos?")
                .id("landing-project")
                .child(
                  S.document()
                    .schemaType("project")
                    .documentId(SINGLETON_IDS.project)
                    .title("¿Qué es Postcronos?"),
                ),
            ]),
        ),
      S.listItem()
        .title("Salas · /salas")
        .id("rooms")
        .child(
          S.list()
            .title("Salas · /salas")
            .items([
              S.listItem()
                .title("Salas")
                .id("rooms-list")
                .child(
                  S.documentTypeList("room")
                    .title("Salas · /salas")
                    .defaultOrdering([{ field: "position", direction: "asc" }]),
                ),
              S.listItem()
                .title("Fotos de proceso por sala")
                .id("room-process-photos")
                .child(
                  S.documentTypeList("room")
                    .title("Fotos de proceso por sala")
                    .defaultOrdering([{ field: "position", direction: "asc" }])
                    .child((roomId) =>
                      S.documentTypeList("processPhoto")
                        .title("Fotos de proceso de la sala")
                        .filter('_type == "processPhoto" && room._ref == $roomId')
                        .params({ roomId })
                        .defaultOrdering([{ field: "position", direction: "asc" }])
                        .initialValueTemplates(
                          S.initialValueTemplateItem("processPhoto-room", { roomId }),
                        ),
                    ),
                ),
            ]),
        ),
      S.listItem()
        .title("La Escuadrona · /escuadrona")
        .id("escuadrona")
        .child(
          S.list()
            .title("La Escuadrona · /escuadrona")
            .items([
              S.listItem()
                .title("Página de La Escuadrona · /escuadrona")
                .id("escuadrona-page")
                .child(
                  S.document()
                    .schemaType("escuadronaPage")
                    .documentId(SINGLETON_IDS.escuadronaPage)
                    .title("Página de La Escuadrona · /escuadrona"),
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
              S.listItem()
                .title("Equipo")
                .id("team-members")
                .child(S.documentTypeList("teamMember").title("Equipo")),
              S.listItem()
                .title("Fotos del proceso")
                .id("process-photos")
                .child(unassignedPhotos),
            ]),
        ),
      S.listItem()
        .title("Newsletter · /newsletter")
        .id("newsletter")
        .child(
          S.list()
            .title("Newsletter · /newsletter")
            .items([
              S.listItem()
                .title("Página del newsletter · /newsletter")
                .id("newsletter-page")
                .child(
                  S.document()
                    .schemaType("newsletterPage")
                    .documentId(SINGLETON_IDS.newsletterPage)
                    .title("Página del newsletter · /newsletter"),
                ),
              S.listItem()
                .title("Ediciones del newsletter")
                .id("newsletter-editions")
                .child(
                  S.documentTypeList("newsletterEdition").title("Ediciones del newsletter"),
                ),
            ]),
        ),
      S.listItem()
        .title("Configuración del sitio")
        .id("site-settings")
        .child(
          S.document()
            .schemaType("siteSettings")
            .documentId(SINGLETON_IDS.siteSettings)
            .title("Configuración del sitio"),
        ),
    ]);
};
