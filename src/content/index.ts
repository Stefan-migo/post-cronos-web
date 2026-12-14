import type { ContentProvider } from "./types";
import { ContentConfigurationError } from "./types";
import { createLocalContentProvider } from "./providers/local";
import { createSanityContentProvider, SANITY_CACHE_TAG } from "./providers/sanity";

export * from "./types";
export { isPubliclyReadable, selectPublicEditions, findPublicEdition } from "./newsletter-release";
export { PLACEHOLDERS, LAUNCH_BLOCKERS, PENDING_STATEMENT } from "./seeds/provenance";
export { SANITY_CACHE_TAG };

const SUPPORTED_SOURCES = ["local", "sanity"] as const;

type ContentSource = (typeof SUPPORTED_SOURCES)[number];

const DEFAULT_SANITY_API_VERSION = "2026-12-01";
const DEFAULT_REVALIDATE_SECONDS = 300;

let cachedProvider: ContentProvider | null = null;
let warnedImplicitSource = false;

function resolveSource(): ContentSource {
  const configured = process.env.CONTENT_SOURCE?.trim().toLowerCase();

  if (!configured) {
    // Never pick a provider silently in a deployable build.
    if (process.env.NODE_ENV === "production") {
      throw new ContentConfigurationError(
        "CONTENT_SOURCE is not configured.",
        "Set CONTENT_SOURCE=local or CONTENT_SOURCE=sanity. See env.example.",
      );
    }
    if (!warnedImplicitSource) {
      warnedImplicitSource = true;
      console.warn(
        "[content] CONTENT_SOURCE is unset; using the local seed provider for development.",
      );
    }
    return "local";
  }

  if (!SUPPORTED_SOURCES.includes(configured as ContentSource)) {
    throw new ContentConfigurationError(
      `CONTENT_SOURCE="${configured}" is not a supported source.`,
      `Supported values: ${SUPPORTED_SOURCES.join(", ")}.`,
    );
  }

  return configured as ContentSource;
}

function buildProvider(): ContentProvider {
  const source = resolveSource();

  if (source === "local") {
    return createLocalContentProvider();
  }

  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID?.trim();
  const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET?.trim();
  if (!projectId || !dataset) {
    throw new ContentConfigurationError(
      "CONTENT_SOURCE=sanity requires NEXT_PUBLIC_SANITY_PROJECT_ID and NEXT_PUBLIC_SANITY_DATASET.",
      "A half-configured provider is an error; the site never falls back to seeds automatically.",
    );
  }

  const apiVersion = process.env.NEXT_PUBLIC_SANITY_API_VERSION?.trim() || DEFAULT_SANITY_API_VERSION;
  const readToken = process.env.SANITY_API_READ_TOKEN?.trim() || undefined;
  const revalidate = Number.parseInt(process.env.SANITY_REVALIDATE_SECONDS ?? "", 10);

  return createSanityContentProvider({
    projectId,
    dataset,
    apiVersion,
    readToken,
    revalidateSeconds:
      Number.isFinite(revalidate) && revalidate > 0 ? revalidate : DEFAULT_REVALIDATE_SECONDS,
  });
}

/**
 * The one entry point pages use. Content never reaches a component without
 * passing through this provider's validation.
 */
export function getContentProvider(): ContentProvider {
  cachedProvider ??= buildProvider();
  return cachedProvider;
}

/** Test seam: lets a suite build a provider with explicit options. */
export function resetContentProvider(): void {
  cachedProvider = null;
  warnedImplicitSource = false;
}
