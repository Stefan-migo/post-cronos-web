import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ProcessGrid } from "@/components/gallery/process-grid";
import { RoomProcessCarousel } from "@/components/gallery/room-process-carousel";
import type { ProcessPhotoDocument } from "@/content/types";

function photo(
  id: string,
  title: string,
  imageAlt: string,
  position: number,
): ProcessPhotoDocument {
  return {
    id,
    schemaVersion: 1,
    publishedAt: null,
    content: {
      title,
      imageUrl: `/escuadrona/proceso/${id}.webp`,
      imageAlt,
      imageWidth: 1600,
      imageHeight: 1200,
      caption: "",
      credit: "Registro de proceso · Escuadrona",
      position,
    },
  };
}

const first = photo("proceso-01", "Pintura sobre la mesa", "Alt de la primera foto", 0);
const second = photo("proceso-02", "Trabajo con respiradores", "Alt de la segunda foto", 1);

describe("RoomProcessCarousel render", () => {
  it("renders previous/next controls and a named carousel region for 2+ photos", () => {
    const markup = renderToStaticMarkup(
      createElement(RoomProcessCarousel, { photos: [first, second], label: "Proceso de la sala" }),
    );
    expect(markup).toContain('role="region"');
    expect(markup).toContain('aria-roledescription="carrusel"');
    expect(markup).toContain('aria-label="Proceso de la sala: fotografías del proceso"');
    expect(markup).toContain('aria-label="Imagen anterior"');
    expect(markup).toContain('aria-label="Imagen siguiente"');
    expect(markup).toContain('alt="Alt de la primera foto"');
    expect(markup).toContain("1 / 2");
  });

  it("renders either photo as the active image (both alts are wired)", () => {
    const forward = renderToStaticMarkup(
      createElement(RoomProcessCarousel, { photos: [first, second], label: "Proceso" }),
    );
    const reversed = renderToStaticMarkup(
      createElement(RoomProcessCarousel, { photos: [second, first], label: "Proceso" }),
    );
    expect(forward).toContain('alt="Alt de la primera foto"');
    expect(reversed).toContain('alt="Alt de la segunda foto"');
    for (const markup of [forward, reversed]) {
      expect(markup).toContain('aria-label="Imagen anterior"');
      expect(markup).toContain('aria-label="Imagen siguiente"');
    }
  });

  it("renders a single photo without navigation controls", () => {
    const markup = renderToStaticMarkup(
      createElement(RoomProcessCarousel, { photos: [first], label: "Proceso" }),
    );
    expect(markup).not.toContain("Imagen anterior");
    expect(markup).not.toContain("Imagen siguiente");
    expect(markup).not.toContain('aria-roledescription="carrusel"');
    expect(markup).toContain('alt="Alt de la primera foto"');
  });

  it("renders nothing with zero photos", () => {
    expect(
      renderToStaticMarkup(createElement(RoomProcessCarousel, { photos: [], label: "Proceso" })),
    ).toBe("");
  });
});

describe("ProcessGrid render", () => {
  it("never renders the empty message or a carousel when there are no photos", () => {
    const markup = renderToStaticMarkup(
      createElement(ProcessGrid, {
        photos: [],
        title: "Proceso",
        subtitle: "",
        emptyMessage: "Mensaje",
      }),
    );
    expect(markup).toContain("Proceso");
    expect(markup).not.toContain("Mensaje");
    expect(markup).not.toContain("carrusel");
    expect(markup).not.toContain('role="region"');
  });

  it("renders nothing at all with no photos and no useful text", () => {
    const markup = renderToStaticMarkup(
      createElement(ProcessGrid, {
        photos: [],
        title: "",
        subtitle: "",
        emptyMessage: "Mensaje",
      }),
    );
    expect(markup).toBe("");
  });
});
