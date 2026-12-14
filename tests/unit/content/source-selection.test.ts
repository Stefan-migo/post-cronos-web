import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getContentProvider, resetContentProvider } from "@/content";

/**
 * The provider boundary must never guess. A missing or wrong configuration is a
 * visible error, never a silent fallback to seeds.
 */
describe("content source selection", () => {
  beforeEach(() => {
    resetContentProvider();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    resetContentProvider();
  });

  it("uses the local seeds when the source is explicit", () => {
    vi.stubEnv("CONTENT_SOURCE", "local");
    expect(getContentProvider().source).toBe("local");
  });

  it("refuses to pick a provider in a production build without CONTENT_SOURCE", () => {
    vi.stubEnv("CONTENT_SOURCE", "");
    vi.stubEnv("NODE_ENV", "production");
    expect(() => getContentProvider()).toThrow(/CONTENT_SOURCE is not configured/);
  });

  it("rejects an unknown source value", () => {
    vi.stubEnv("CONTENT_SOURCE", "substack");
    expect(() => getContentProvider()).toThrow(/not a supported source/);
  });

  it("rejects sanity without a project id or dataset instead of falling back to local", () => {
    vi.stubEnv("CONTENT_SOURCE", "sanity");
    vi.stubEnv("NEXT_PUBLIC_SANITY_PROJECT_ID", "");
    vi.stubEnv("NEXT_PUBLIC_SANITY_DATASET", "");
    expect(() => getContentProvider()).toThrow(/requires NEXT_PUBLIC_SANITY_PROJECT_ID/);
  });

  it("builds a sanity provider when the project id and dataset are present", () => {
    vi.stubEnv("CONTENT_SOURCE", "sanity");
    vi.stubEnv("NEXT_PUBLIC_SANITY_PROJECT_ID", "project");
    vi.stubEnv("NEXT_PUBLIC_SANITY_DATASET", "production");
    expect(getContentProvider().source).toBe("sanity");
  });
});
