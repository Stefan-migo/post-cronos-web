/**
 * Public Sanity configuration read from `NEXT_PUBLIC_*` variables.
 *
 * These values are safe to ship to the browser. Tokens are deliberately not
 * read here: any secret (read/write token) must stay on the server.
 */
export const DEFAULT_SANITY_API_VERSION = "2026-12-01";

const rawProjectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID?.trim();
const rawDataset = process.env.NEXT_PUBLIC_SANITY_DATASET?.trim();
const rawApiVersion = process.env.NEXT_PUBLIC_SANITY_API_VERSION?.trim();

export const sanityProjectId =
  rawProjectId && rawProjectId.length > 0 ? rawProjectId : undefined;
export const sanityDataset = rawDataset && rawDataset.length > 0 ? rawDataset : undefined;
export const sanityApiVersion =
  rawApiVersion && rawApiVersion.length > 0 ? rawApiVersion : DEFAULT_SANITY_API_VERSION;

export const isSanityConfigured = Boolean(sanityProjectId && sanityDataset);

export const sanityEnv = {
  projectId: sanityProjectId,
  dataset: sanityDataset,
  apiVersion: sanityApiVersion,
} as const;

/** Public env variable names still missing for the Studio to boot. */
export function missingSanityEnv(): string[] {
  const missing: string[] = [];
  if (!sanityProjectId) missing.push("NEXT_PUBLIC_SANITY_PROJECT_ID");
  if (!sanityDataset) missing.push("NEXT_PUBLIC_SANITY_DATASET");
  return missing;
}
