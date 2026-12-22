import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HERO_PARTNERS } from "@/components/hero/hero-partners";
import { ScrollCue } from "@/components/hero/scroll-cue";

const EXPECTED_PARTNERS = [
  {
    src: "/brand/cabustra.svg",
    label: "Cabustra Entertainment",
    href: "https://cabustra.com/",
  },
  {
    src: "/brand/hora-french.svg",
    label: "Hora French",
    href: "https://horafrench.com/",
  },
  {
    src: "/brand/museo-evita-blanco.svg",
    label: "Museo Evita Palacio Ferreyra",
    href: undefined,
  },
] as const;

describe("hero partners", () => {
  it("lists the three verified partner sites with their exact URLs and labels", () => {
    expect(HERO_PARTNERS).toHaveLength(3);
    expect(
      HERO_PARTNERS.map(({ src, label, href }) => ({ src, label, href })),
    ).toEqual(EXPECTED_PARTNERS);
  });

  it("only links partners that have an official https destination and leaves the museum unlinked", () => {
    for (const partner of HERO_PARTNERS) {
      if (partner.href !== undefined) {
        expect(partner.href.startsWith("https://")).toBe(true);
      }
      expect(partner.label.trim().length).toBeGreaterThan(0);
    }
    const museum = HERO_PARTNERS.find((partner) => partner.label.startsWith("Museo Evita"));
    expect(museum?.href).toBeUndefined();
    expect(HERO_PARTNERS.filter((partner) => partner.href !== undefined)).toHaveLength(2);
  });
});

describe("hero scroll cue", () => {
  it("targets the presentation section with a Spanish accessible name", () => {
    const markup = renderToStaticMarkup(createElement(ScrollCue));
    expect(markup).toContain('href="#muestra"');
    expect(markup).toContain('aria-label="Ir a la presentación"');
    expect(markup).toContain("scroll-cue");
  });
});
