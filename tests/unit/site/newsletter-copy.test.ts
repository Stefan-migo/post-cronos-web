import { describe, expect, it } from "vitest";
import {
  DEFAULT_ARCHIVE_COUNT_TEMPLATE,
  DEFAULT_ARCHIVE_EMPTY_BODY,
  DEFAULT_ARCHIVE_EMPTY_TITLE,
  DEFAULT_EDITION_READ_LABEL,
  DEFAULT_NEWSLETTER_HERO_IMAGE,
  formatArchiveCount,
} from "@/lib/newsletter-copy";

describe("newsletter copy defaults", () => {
  it("keeps the current UI strings as defaults", () => {
    expect(DEFAULT_NEWSLETTER_HERO_IMAGE).toBe("/newsletter/cartas-desde-2060.webp");
    expect(DEFAULT_ARCHIVE_COUNT_TEMPLATE).toBe("{count} ediciones públicas");
    expect(DEFAULT_ARCHIVE_EMPTY_TITLE).toBe("Archivo vacío");
    expect(DEFAULT_ARCHIVE_EMPTY_BODY).toBe(
      "Todavía no hay ediciones públicas. Cada edición aparece acá después de su envío por correo y de su liberación pública; mientras tanto no existe una URL que la exponga.",
    );
    expect(DEFAULT_EDITION_READ_LABEL).toBe("Leer edición");
  });
});

describe("archive count template", () => {
  it("formats counts with the default template when the template is absent", () => {
    expect(formatArchiveCount(undefined, 0)).toBe("0 ediciones públicas");
    expect(formatArchiveCount(undefined, 1)).toBe("1 ediciones públicas");
    expect(formatArchiveCount(undefined, 5)).toBe("5 ediciones públicas");
  });

  it("replaces every {count} token in a custom template", () => {
    expect(formatArchiveCount("{count} de {count} ediciones en archivo", 5)).toBe(
      "5 de 5 ediciones en archivo",
    );
    expect(formatArchiveCount("Ediciones públicas: {count}", 0)).toBe(
      "Ediciones públicas: 0",
    );
  });

  it("falls back to the default template when the value is blank", () => {
    expect(formatArchiveCount("   ", 3)).toBe("3 ediciones públicas");
  });

  it("handles repeated tokens, templates without tokens and whitespace-only templates", () => {
    expect(formatArchiveCount("{count}/{count}", 2)).toBe("2/2");
    expect(formatArchiveCount("sin token", 2)).toBe("sin token");
    expect(formatArchiveCount("  ", 7)).toBe("7 ediciones públicas");
  });
});
