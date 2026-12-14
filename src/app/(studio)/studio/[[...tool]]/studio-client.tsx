"use client";

import { NextStudio } from "next-sanity/studio";
import sanityConfig from "@/sanity/sanity.config";

/**
 * The Studio config bundles Studio code that must only be resolved in the
 * browser/client graph, never in the React Server Components layer. Keeping
 * the `<NextStudio />` boundary in a Client Component leaves the route file a
 * Server Component so it can still export `metadata` and `viewport`.
 */
export default function StudioClient() {
  return <NextStudio config={sanityConfig} />;
}
