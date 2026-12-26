import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { InstagramLink } from "@/components/ui/instagram-link";
import {
  HANDCODE_URL,
  INSTITUTIONAL_PARTNERS,
  instagramHref,
  publishedSponsors,
} from "@/lib/footer";

const sponsor = (name: string, position: number, visible = true, url?: string) => ({
  name,
  logoUrl: `/brand/${name}.svg`,
  logoAlt: `${name} logo`,
  ...(url ? { url } : {}),
  position,
  visible,
});

describe("publishedSponsors", () => {
  it("keeps only visible sponsors ordered by position ascending", () => {
    const sponsors = [
      sponsor("Tercero", 30),
      sponsor("Oculto", 10, false),
      sponsor("Primero", 10),
      sponsor("Segundo", 20),
    ];
    expect(publishedSponsors({ sponsors }).map((item) => item.name)).toEqual([
      "Primero",
      "Segundo",
      "Tercero",
    ]);
  });

  it("keeps original order on position ties", () => {
    const sponsors = [sponsor("A", 5), sponsor("B", 5), sponsor("C", 1), sponsor("D", 5)];
    expect(publishedSponsors({ sponsors }).map((item) => item.name)).toEqual([
      "C",
      "A",
      "B",
      "D",
    ]);
  });

  it("returns an empty list when there are no visible sponsors", () => {
    expect(publishedSponsors({ sponsors: [] })).toEqual([]);
    expect(publishedSponsors({ sponsors: [sponsor("Oculto", 1, false)] })).toEqual([]);
  });
});

describe("instagramHref", () => {
  it("returns the trimmed URL when present", () => {
    expect(instagramHref({ instagramUrl: "  https://instagram.com/postcronos  " })).toBe(
      "https://instagram.com/postcronos",
    );
  });

  it("returns null when the URL is absent or blank", () => {
    expect(instagramHref({})).toBeNull();
    expect(instagramHref({ instagramUrl: "" })).toBeNull();
    expect(instagramHref({ instagramUrl: "   " })).toBeNull();
  });
});

describe("footer constants", () => {
  it("links Handcode to the verified site", () => {
    expect(HANDCODE_URL).toBe("https://handcode.handcode-site.workers.dev/");
  });

  it("lists the three institutional partners as marks with their names and logo sources", () => {
    expect(INSTITUTIONAL_PARTNERS.map((partner) => partner.name)).toEqual([
      "Cabustra",
      "Hora French",
      "Museo Evita",
    ]);
    expect(INSTITUTIONAL_PARTNERS.map((partner) => partner.src)).toEqual([
      "/brand/cabustra.svg",
      "/brand/hora-french.svg",
      "/brand/museo-evita-blanco.svg",
    ]);
    expect(INSTITUTIONAL_PARTNERS.map((partner) => partner.href)).toEqual([
      "https://cabustra.com/",
      "https://horafrench.com/",
      undefined,
    ]);
  });
});

describe("InstagramLink", () => {
  it("renders nothing when there is no URL", () => {
    for (const url of [undefined, null, "", "   "]) {
      expect(renderToStaticMarkup(createElement(InstagramLink, { url }))).toBe("");
    }
  });

  it("renders an accessible external link with a decorative icon", () => {
    const markup = renderToStaticMarkup(
      createElement(InstagramLink, { url: "https://instagram.com/postcronos" }),
    );
    expect(markup).toContain('href="https://instagram.com/postcronos"');
    expect(markup).toContain('target="_blank"');
    expect(markup).toContain('rel="noopener noreferrer"');
    expect(markup).toContain("Instagram");
    expect(markup).toContain("se abre en una pestaña nueva");
    expect(markup).toMatch(/<svg[^>]*aria-hidden="true"/);
  });
});
