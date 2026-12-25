import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TeamCard } from "@/components/team/team-card";
import type { TeamDocument } from "@/content/types";

function member(overrides: Partial<TeamDocument["content"]> = {}): TeamDocument {
  return {
    id: "team-test",
    schemaVersion: 1,
    slug: "team-test",
    publishedAt: null,
    content: {
      name: "Nombre Prueba",
      role: "Rol",
      statement: "",
      cardRatio: "square",
      featured: false,
      position: 1,
      ...overrides,
    },
  };
}

function render(entry: TeamDocument, open: boolean): string {
  return renderToStaticMarkup(
    createElement(TeamCard, {
      member: entry,
      open,
      onToggle: () => {},
      entranceDelay: 0,
    }),
  );
}

function frontButtonTag(markup: string): string {
  return /<button[^>]*aria-label="Abrir presentación[^"]*"[^>]*>/.exec(markup)?.[0] ?? "";
}

function backSectionTag(markup: string): string {
  return /<section[^>]*aria-label="Presentación de[^"]*"[^>]*>/.exec(markup)?.[0] ?? "";
}

describe("TeamCard flip behaviour", () => {
  it("stays flippable with a blank statement when the member has a link", () => {
    for (const links of [
      { websiteUrl: "https://example.com/web" },
      { socialUrl: "https://example.com/social" },
    ]) {
      const markup = render(member({ statement: "   ", ...links }), false);
      expect(frontButtonTag(markup)).not.toBe("");
      expect(markup).toContain("Cerrar");
      expect(markup).toContain(`href="${Object.values(links)[0]}"`);
    }
  });

  it("keeps only the facing side interactive", () => {
    const entry = member({ statement: "Declaración" });

    const closed = render(entry, false);
    expect(backSectionTag(closed)).toContain("inert");
    expect(frontButtonTag(closed)).not.toContain("inert");

    const open = render(entry, true);
    expect(backSectionTag(open)).not.toContain("inert");
    expect(frontButtonTag(open)).toContain("inert");
  });

  it("renders a front-only card when there is no statement and no link", () => {
    const markup = render(member({ statement: "", websiteUrl: undefined, socialUrl: undefined }), false);
    expect(markup).not.toContain("Abrir presentación");
    expect(markup).not.toContain("Cerrar");
  });

  it("lets the flipped face receive pointer events while the front stops taking them", () => {
    const css = readFileSync(
      path.join(process.cwd(), "src/components/team/team-card.module.css"),
      "utf8",
    );
    expect(css).toMatch(/\.open \.front\s*\{[^}]*pointer-events:\s*none/);
    expect(css).toMatch(/\.open \.back\s*\{[^}]*pointer-events:\s*auto/);
    expect(css).toMatch(/\.back\s*\{[^}]*pointer-events:\s*none/);
  });
});
