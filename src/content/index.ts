import type { ContentProvider } from "./types";
import { ContentConfigurationError } from "./types";
import { createLocalContentProvider } from "./providers/local";
import { createHandCodeContentProvider } from "./providers/handcode";

export * from "./types";
export { isPubliclyReadable, selectPublicEditions, findPublicEdition } from "./newsletter-release";
export { credits } from "./credits";
export { PLACEHOLDERS, LAUNCH_BLOCKERS, PENDING_STATEMENT } from "./seeds/provenance";

const SUPPORTED_SOURCES = ["local", "handcode"] as const;

type ContentSource = (typeof SUPPORTED_SOURCES)[number];

let cachedProvider: ContentProvider | null = null;
let warnedImplicitSource = false;

function resolveSource(): ContentSource {
  const configured = process.env.CONTENT_SOURCE?.trim().toLowerCase();

  if (!configured) {
    // Never pick a provider silently in a deployable build.
    if (process.env.NODE_ENV === "production") {
      throw new ContentConfigurationError(
        "CONTENT_SOURCE is not configured.",
        "Set CONTENT_SOURCE=local or CONTENT_SOURCE=handcode. See .env.example.",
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

  const baseUrl = process.env.HANDCODE_CMS_URL?.trim();
  if (!baseUrl) {
    throw new ContentConfigurationError(
      "CONTENT_SOURCE=handcode requires HANDCODE_CMS_URL.",
      "A half-configured provider is an error; the site never falls back to seeds automatically.",
    );
  }

  const revalidate = Number.parseInt(process.env.HANDCODE_REVALIDATE_SECONDS ?? "", 10);

  return createHandCodeContentProvider({
    baseUrl,
    revalidateSeconds: Number.isFinite(revalidate) && revalidate > 0 ? revalidate : undefined,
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
