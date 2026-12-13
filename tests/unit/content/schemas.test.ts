import { describe, expect, it } from "vitest";
import {
  homeContentSchema,
  mediaUrl,
  newsletterContentSchema,
  newsletterDocumentSchema,
  requiredText,
  roomContentSchema,
  roomDocumentSchema,
  teamContentSchema,
  webUrl,
} from "@/content/schemas";
import { fixtureNewsletters } from "@/content/seeds/fixtures";
import { newsletterSeeds } from "@/content/seeds/newsletters";
import { roomSeeds } from "@/content/seeds/rooms";
import { teamSeeds } from "@/content/seeds/team";
import { homeSeed } from "@/content/seeds/home";

describe("text contracts", () => {
  it("rejects blank required text, which `required` alone would allow", () => {
    const schema = requiredText(10);
    expect(schema.safeParse("   ").success).toBe(false);
    expect(schema.safeParse("").success).toBe(false);
    expect(schema.safeParse("ok").success).toBe(true);
  });

  it("enforces the documented character limit", () => {
    const schema = requiredText(5);
    expect(schema.safeParse("123456").success).toBe(false);
  });

  it("rejects unknown keys instead of silently keeping them", () => {
    const room = roomSeeds[0]!;
    expect(
      roomDocumentSchema.safeParse({ ...room, unexpected: true }).success,
    ).toBe(false);
  });
});

describe("slug contract", () => {
  it("accepts the seeded lowercase hyphenated slugs", () => {
    for (const room of roomSeeds) {
      expect(roomDocumentSchema.safeParse(room).success, room.id).toBe(true);
    }
  });

  it("rejects uppercase, spaces, bars and trailing hyphens", () => {
    const room = roomSeeds[0]!;
    for (const slug of ["La-Distopia", "la distopia", "sala/uno", "la-distopia-", "-x"]) {
      expect(roomDocumentSchema.safeParse({ ...room, slug }).success, slug).toBe(false);
    }
  });
});

describe("url contracts", () => {
  it("accepts https and root-relative media paths", () => {
    expect(mediaUrl.safeParse("https://cdn.example.com/a.jpg").success).toBe(true);
    expect(mediaUrl.safeParse("/brand/isotipo.svg").success).toBe(true);
  });

  it("rejects http, protocol-relative and traversal paths", () => {
    expect(mediaUrl.safeParse("http://example.com/a.jpg").success).toBe(false);
    expect(mediaUrl.safeParse("//example.com/a.jpg").success).toBe(false);
    expect(mediaUrl.safeParse("/brand/../secret").success).toBe(false);
  });

  it("requires an absolute https origin for canonical site URLs", () => {
    expect(webUrl.safeParse("https://www.postcronos.com").success).toBe(true);
    expect(webUrl.safeParse("/relative").success).toBe(false);
  });
});

describe("seeded documents", () => {
  it("validates every seeded room", () => {
    for (const room of roomSeeds) {
      const result = roomContentSchema.safeParse(room.content);
      expect(result.success, `room ${room.id}: ${JSON.stringify(result.error?.issues)}`).toBe(true);
    }
  });

  it("validates every seeded team member and keeps card ratios inside the enum", () => {
    for (const member of teamSeeds) {
      expect(teamContentSchema.safeParse(member.content).success, member.id).toBe(true);
      expect(["portrait", "square", "landscape"]).toContain(member.content.cardRatio);
    }
  });

  it("validates the home singleton", () => {
    expect(homeContentSchema.safeParse(homeSeed.content).success).toBe(true);
  });

  it("validates the published inaugural edition", () => {
    expect(newsletterSeeds).toHaveLength(1);
    const edition = newsletterSeeds[0]!;
    const parsed = newsletterDocumentSchema.safeParse(edition);
    expect(parsed.success, JSON.stringify(parsed.error?.issues)).toBe(true);
    expect(edition.content.title).toBe("#1: Mundos");
    expect(edition.content.body.length).toBeGreaterThan(5);
  });
});

describe("newsletter contract", () => {
  const base = fixtureNewsletters[0]!.content;

  it("accepts a well-formed edition", () => {
    expect(newsletterContentSchema.safeParse(base).success).toBe(true);
  });

  it("requires coverAlt when a cover is present", () => {
    const withCover = {
      ...base,
      coverUrl: "https://cdn.example.com/cover.jpg",
      coverAlt: undefined,
    };
    expect(newsletterContentSchema.safeParse(withCover).success).toBe(false);
  });

  it("rejects an unknown block kind", () => {
    const withHtml = { ...base, body: [{ kind: "html", text: "<script />" }] };
    expect(newsletterContentSchema.safeParse(withHtml).success).toBe(false);
  });

  it("requires at least one body block", () => {
    expect(newsletterContentSchema.safeParse({ ...base, body: [] }).success).toBe(false);
  });
});
