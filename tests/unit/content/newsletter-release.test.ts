import { describe, expect, it } from "vitest";
import {
  findPublicEdition,
  isPubliclyReadable,
  selectPublicEditions,
} from "@/content/newsletter-release";
import { fixtureNewsletters } from "@/content/seeds/fixtures";
import type { NewsletterDocument } from "@/content/types";

const released = fixtureNewsletters.find((e) => e.id === "fixture-edicion-02")!;
const future = fixtureNewsletters.find((e) => e.id === "fixture-edicion-anticipada")!;

function withTimes(sentAt: string | undefined, releasedAt: string | undefined): NewsletterDocument {
  return {
    ...released,
    content: { ...released.content, sentAt, releasedAt },
  };
}

describe("newsletter release boundary", () => {
  it("refuses an edition that was never released", () => {
    expect(isPubliclyReadable(future, new Date("2026-06-01T00:00:00Z"))).toBe(false);
  });

  it("refuses an edition whose release date has not arrived", () => {
    expect(isPubliclyReadable(released, new Date("2026-02-02T00:00:00Z"))).toBe(false);
  });

  it("allows an edition after its release date", () => {
    expect(isPubliclyReadable(released, new Date("2026-02-04T00:00:00Z"))).toBe(true);
  });

  it("refuses a release that predates its own send", () => {
    const inconsistent = withTimes("2026-03-10T00:00:00Z", "2026-03-01T00:00:00Z");
    expect(isPubliclyReadable(inconsistent, new Date("2026-04-01T00:00:00Z"))).toBe(false);
  });

  it("refuses an edition with no send and no release metadata", () => {
    expect(isPubliclyReadable(withTimes(undefined, undefined), new Date("2030-01-01T00:00:00Z"))).toBe(
      false,
    );
    expect(
      isPubliclyReadable(withTimes("2026-01-01T00:00:00Z", undefined), new Date("2030-01-01T00:00:00Z")),
    ).toBe(false);
  });

  it("filters and orders the public list, newest release first", () => {
    const editions = selectPublicEditions(fixtureNewsletters, new Date("2026-06-01T00:00:00Z"));
    expect(editions.map((edition) => edition.id)).toEqual([
      "fixture-edicion-02",
      "fixture-edicion-01",
    ]);
  });

  it("keeps an unreleased edition unfindable by slug, so a direct URL cannot leak it", () => {
    const now = new Date("2026-06-01T00:00:00Z");
    expect(findPublicEdition(fixtureNewsletters, "edicion-03-anticipada", now)).toBeNull();
  });
});
