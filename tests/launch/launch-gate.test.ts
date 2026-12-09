import { describe, expect, it } from "vitest";
import {
  LAUNCH_BLOCKERS,
  PENDING_STATEMENT,
  PLACEHOLDERS,
  placeholderIds,
} from "@/content/seeds/provenance";
import { teamSeeds } from "@/content/seeds/team";
import { processPhotoSeeds } from "@/content/seeds/process-photos";
import { newsletterSeeds } from "@/content/seeds/newsletters";
import { roomSeeds } from "@/content/seeds/rooms";

/**
 * Launch gate — deliberately outside `npm test`.
 *
 * `npm run check:launch` answers one question: is this content set allowed to be
 * presented as final? It fails while placeholders exist, while mandatory
 * collections are empty, or while development fixtures are enabled. That is the
 * "placeholders excluded from launch" requirement made executable instead of
 * promised in prose.
 */
describe("launch readiness", () => {
  it("is not running with development fixtures enabled", () => {
    expect(
      process.env.CONTENT_FIXTURES === "1",
      "CONTENT_FIXTURES=1 loads sample plates and sample editions. Never launch with fixtures on.",
    ).toBe(false);
  });

  it("has no placeholder documents", () => {
    expect(
      placeholderIds(),
      `These documents still carry unapproved content:\n${placeholderIds()
        .map((id) => `  - ${id}: ${PLACEHOLDERS[id]}`)
        .join("\n")}`,
    ).toEqual([]);
  });

  it("has no pending statement copy in the team collection", () => {
    const pending = teamSeeds
      .filter((member) => member.content.statement.trim() === PENDING_STATEMENT)
      .map((member) => member.id);
    expect(pending, `Team members still waiting for an approved statement: ${pending.join(", ")}`).toEqual(
      [],
    );
  });

  it("publishes the three required rooms", () => {
    const titles = roomSeeds.map((room) => room.content.title);
    expect(titles).toEqual(["La distopía", "La utopía", "La tienda de los deseos"]);
  });

  it("has at least one approved process photograph", () => {
    expect(processPhotoSeeds.length).toBeGreaterThan(0);
  });

  it("has at least one sent and released newsletter edition", () => {
    expect(newsletterSeeds.length).toBeGreaterThan(0);
  });

  it("keeps the editorial blockers list as the record of what is missing", () => {
    expect(LAUNCH_BLOCKERS.length).toBeGreaterThan(0);
  });
});
