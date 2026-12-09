import type { ProcessPhotoDocument } from "../types";

/**
 * Source: none yet. The repository holds no process photography, and
 * `processPhotos` requires an alt text and a credit per document, so the
 * collection ships empty and the gallery renders its "nothing to show" state.
 *
 * Set `CONTENT_FIXTURES=1` to load clearly-labelled development plates instead
 * (see `fixtures.ts`). Never ship that flag.
 */
export const processPhotoSeeds: ProcessPhotoDocument[] = [];
