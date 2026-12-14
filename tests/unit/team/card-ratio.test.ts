import { describe, expect, it } from "vitest";
import { cardAspectRatio } from "@/components/team/card-ratio";
import { cardRatio } from "@/content/schemas";

/** The Escuadrona grid shows exactly two card sizes, never a tiny one. */
describe("team card aspect ratio", () => {
  it("renders portrait cards at 3:4", () => {
    expect(cardAspectRatio("portrait")).toBe("3 / 4");
  });

  it("renders square cards at 1:1", () => {
    expect(cardAspectRatio("square")).toBe("1 / 1");
  });

  it("maps the retired landscape value to the square card", () => {
    expect(cardAspectRatio("landscape")).toBe("1 / 1");
  });

  it("only ever produces two ratios, so every card stays tall enough", () => {
    const ratios = new Set(cardRatio.options.map((option) => cardAspectRatio(option)));
    expect([...ratios].sort()).toEqual(["1 / 1", "3 / 4"]);
  });
});
