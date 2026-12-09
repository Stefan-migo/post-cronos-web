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

  it("rejects handcode without a base URL instead of falling back to local", () => {
    vi.stubEnv("CONTENT_SOURCE", "handcode");
    vi.stubEnv("HANDCODE_CMS_URL", "");
    expect(() => getContentProvider()).toThrow(/requires HANDCODE_CMS_URL/);
  });

  it("builds a handcode provider when the base URL is present", () => {
    vi.stubEnv("CONTENT_SOURCE", "handcode");
    vi.stubEnv("HANDCODE_CMS_URL", "https://cms.example.com");
    expect(getContentProvider().source).toBe("handcode");
  });
});
