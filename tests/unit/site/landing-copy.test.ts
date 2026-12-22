import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SectionHeading } from "@/components/ui/section-heading";

describe("SectionHeading optional editorial guards", () => {
  it("renders nothing when the title is blank, keeping the rest of the page safe", () => {
    for (const title of ["", "   "]) {
      expect(renderToStaticMarkup(createElement(SectionHeading, { title }))).toBe("");
      expect(
        renderToStaticMarkup(
          createElement(SectionHeading, { title, lede: "Una descripción", id: "heading" }),
        ),
      ).toBe("");
    }
  });

  it("omits the lede when it is blank instead of leaving an empty paragraph", () => {
    const markup = renderToStaticMarkup(
      createElement(SectionHeading, { title: "Título editorial", lede: "   " }),
    );
    expect(markup).toContain("Título editorial");
    expect(markup).not.toContain("<p");
  });
});

describe("SectionHeading newsletter compact size", () => {
  it("keeps the existing default sizing for every page that does not opt in", () => {
    const markup = renderToStaticMarkup(createElement(SectionHeading, { title: "Título" }));
    expect(markup).toContain("display-md max-w-[22ch] text-starlight");
  });

  it("applies the reduced compact size only when requested by the newsletter instances", () => {
    const markup = renderToStaticMarkup(
      createElement(SectionHeading, {
        title: "Suscribite a nuestro newsletter",
        size: "compact",
      }),
    );
    expect(markup).toContain("display-sm");
    expect(markup).not.toContain("display-md");
    expect(markup).toContain("Suscribite a nuestro newsletter");
  });
});
