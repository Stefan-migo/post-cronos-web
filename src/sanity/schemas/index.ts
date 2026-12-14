import { artist } from "./artist";
import { escuadronaPage } from "./escuadrona-page";
import { homePage } from "./home-page";
import { newsletterEdition } from "./newsletter-edition";
import { newsletterPage } from "./newsletter-page";
import { processPhoto } from "./process-photo";
import { project } from "./project";
import { room } from "./room";
import { siteSettings } from "./site-settings";
import { teamMember } from "./team-member";

/**
 * Every document type in the Studio. Singletons (siteSettings, homePage,
 * project, escuadronaPage, newsletterPage, artist) are fixed-id documents;
 * collections (room, teamMember, processPhoto, newsletterEdition) are listed
 * as document lists in `src/sanity/structure.ts`.
 */
export const schemaTypes = [
  siteSettings,
  homePage,
  project,
  escuadronaPage,
  newsletterPage,
  artist,
  room,
  teamMember,
  processPhoto,
  newsletterEdition,
];
