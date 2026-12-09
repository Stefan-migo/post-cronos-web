import type { NewsletterDocument } from "../types";

/**
 * Source: none. The dossier contains no newsletter, so the public archive ships
 * empty and renders its explicit "first edition has not been sent" state.
 *
 * Editions must arrive through the release gate: an edition becomes publicly
 * readable only once it was sent (`sentAt`) and released (`releasedAt`).
 * Set `CONTENT_FIXTURES=1` for development samples (see `fixtures.ts`).
 */
export const newsletterSeeds: NewsletterDocument[] = [];
