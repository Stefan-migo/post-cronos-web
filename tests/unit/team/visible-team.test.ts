import { describe, expect, it } from "vitest";
import { cardMembers, hasBackContent } from "@/components/team/visible-team";
import type { TeamDocument } from "@/content/types";
import { teamSeeds } from "@/content/seeds/team";

function member(
  id: string,
  overrides: Partial<TeamDocument["content"]> = {},
): TeamDocument {
  return {
    id,
    schemaVersion: 1,
    slug: id,
    publishedAt: null,
    content: {
      name: id,
      role: "",
      statement: "",
      cardRatio: "square",
      featured: false,
      position: 1,
      ...overrides,
    },
  };
}

describe("visible team cards", () => {
  it("excludes featured members and preserves the incoming order", () => {
    const members = [
      member("first", { position: 1 }),
      member("featured", { featured: true, position: 2 }),
      member("second", { position: 3 }),
      member("third", { featured: true, position: 4 }),
    ];

    expect(cardMembers(members).map((entry) => entry.id)).toEqual(["first", "second"]);
  });

  it("keeps the seeded card order without the featured artist", () => {
    const cards = cardMembers(teamSeeds);

    expect(cards.some((entry) => entry.content.featured)).toBe(false);
    expect(cards.map((entry) => entry.content.name)).toEqual(
      teamSeeds
        .filter((entry) => !entry.content.featured)
        .map((entry) => entry.content.name),
    );
  });

  it("does not mutate the input list", () => {
    const members = [member("a"), member("b", { featured: true })];
    cardMembers(members);
    expect(members).toHaveLength(2);
  });

  it("treats a blank statement without links as no useful back content", () => {
    expect(hasBackContent(member("empty", { statement: "   " }))).toBe(false);
    expect(hasBackContent(member("with-statement", { statement: "Texto" }))).toBe(true);
    expect(hasBackContent(member("with-site", { websiteUrl: "https://example.com" }))).toBe(true);
    expect(hasBackContent(member("with-social", { socialUrl: "https://example.com" }))).toBe(true);
  });
});
