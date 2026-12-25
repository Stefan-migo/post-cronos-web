import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ProcessGallery } from "@/components/gallery/process-gallery";
import type { ProcessPhotoDocument } from "@/content/types";
import { resolveRoomProcessSection } from "@/lib/rooms";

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

const settings = {
  processTitle: "El proceso",
  processSubtitle: "Selección de fotografías del montaje.",
};

const room = {
  showProcess: true,
  processTitle: "",
  processSubtitle: "",
  processEmptyMessage: "",
};

function renderRoomSection(photos: ProcessPhotoDocument[], showProcess = true, roomOverrides = {}) {
  const section = resolveRoomProcessSection({
    room: { ...room, showProcess, ...roomOverrides },
    settings,
    photos,
  });
  if (!section.visible) return "";
  return renderToStaticMarkup(
    createElement(ProcessGallery, {
      photos: section.photos,
      title: section.title,
      subtitle: section.subtitle,
    }),
  );
}

describe("ProcessGallery render", () => {
  it("renders nothing with zero photos", () => {
    const markup = renderToStaticMarkup(
      createElement(ProcessGallery, { photos: [], title: "El proceso" }),
    );
    expect(markup).toBe("");
  });

  it("renders a single photo without carousel controls", () => {
    const markup = renderToStaticMarkup(
      createElement(ProcessGallery, {
        photos: [first],
        title: "El proceso",
        subtitle: "Fotos del montaje",
      }),
    );
    expect(markup).toContain("El proceso");
    expect(markup).toContain("Fotos del montaje");
    expect(markup).toContain('alt="Alt de la primera foto"');
    expect(markup).not.toContain("Imagen anterior");
    expect(markup).not.toContain("Imagen siguiente");
    expect(markup).not.toContain('aria-roledescription="carrusel"');
  });

  it("renders the Escuadrona Flex gallery band for 2+ photos", () => {
    const markup = renderToStaticMarkup(
      createElement(ProcessGallery, {
        photos: [first, second],
        title: "El proceso",
        subtitle: "Fotos del montaje",
      }),
    );
    expect(markup).toContain('aria-labelledby="process-title"');
    expect(markup).toContain('<h2 id="process-title"');
    expect(markup).toContain("El proceso");
    expect(markup).toContain("Fotos del montaje");
    expect(markup).toContain("height:clamp(22rem, 46vw, 40rem)");
    expect(markup).not.toContain('aria-label="Imagen anterior"');
  });
});

describe("room process section render", () => {
  it("renders nothing when the Studio toggle is off or there are no photos", () => {
    expect(renderRoomSection([first, second], false)).toBe("");
    expect(renderRoomSection([], true, { processTitle: "Proceso de la sala" })).toBe("");
  });

  it("renders the single photo for one room photo", () => {
    const markup = renderRoomSection([first]);
    expect(markup).toContain('alt="Alt de la primera foto"');
    expect(markup).not.toContain('aria-roledescription="carrusel"');
  });

  it("renders the shared gallery for two or more room photos with room copy", () => {
    const markup = renderRoomSection([first, second], true, {
      processTitle: "Proceso de La Distopía",
      processSubtitle: "Fotos del montaje",
    });
    expect(markup).toContain("Proceso de La Distopía");
    expect(markup).toContain("Fotos del montaje");
    expect(markup).toContain('aria-labelledby="process-title"');
    expect(markup).toContain("height:clamp(22rem, 46vw, 40rem)");
  });
});
