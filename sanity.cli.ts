import { defineCliConfig } from "sanity/cli";

/**
 * Sanity CLI configuration for this repository's embedded Studio.
 * Project id and dataset are public identifiers (they already ship to the
 * browser through NEXT_PUBLIC_SANITY_*); the fallbacks only spare the CLI from
 * needing Next's .env loading. Never put a token here.
 */
const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID?.trim() || "b5cyj6aj";
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET?.trim() || "production";

export default defineCliConfig({
  api: { projectId, dataset },
});
