import { describe, expect, it } from "vitest";
import type { ProcessPhotoDocument } from "@/content/types";
import {
  resolveRoomProcessCopy,
  resolveRoomProcessSection,
  roomDisplayNumber,
} from "@/lib/rooms";

const settings = {
  processTitle: "El proceso",
  processSubtitle: "Selección de fotografías del montaje.",
};

function photo(id: string, position: number): ProcessPhotoDocument {
  return {
    id,
    schemaVersion: 1,
    publishedAt: null,
    content: {
      title: `Foto ${id}`,
      imageUrl: `/salas/${id}.webp`,
      imageAlt: `Alt de ${id}`,
      imageWidth: 1600,
      imageHeight: 1200,
      caption: "",
      credit: "",
      position,
    },
  };
}

describe("room display number", () => {
  it("uses the trimmed explicit room number when present", () => {
    expect(roomDisplayNumber({ number: " 03 " }, 5)).toBe("03");
    expect(roomDisplayNumber({ number: "Sala IX" }, 0)).toBe("Sala IX");
  });

  it("falls back to the zero-padded 1-based order when absent", () => {
    expect(roomDisplayNumber({}, 0)).toBe("01");
    expect(roomDisplayNumber({}, 1)).toBe("02");
    expect(roomDisplayNumber({}, 9)).toBe("10");
  });

  it("falls back to the order when the explicit value is blank", () => {
    expect(roomDisplayNumber({ number: "   " }, 2)).toBe("03");
  });

  it("handles boundary display numbers", () => {
    expect(roomDisplayNumber({}, 99)).toBe("100");
    expect(roomDisplayNumber({ number: "0" }, 3)).toBe("0");
    expect(roomDisplayNumber({ number: "  07  " }, 0)).toBe("07");
  });
});

describe("room process copy", () => {
  it("returns the room overrides when present", () => {
    expect(
      resolveRoomProcessCopy(
        {
          processTitle: "Proceso de La Distopía",
          processSubtitle: "Fotos del rodaje",
          processEmptyMessage: "La curaduría de la sala está en revisión.",
        },
        settings,
      ),
    ).toEqual({
      title: "Proceso de La Distopía",
      subtitle: "Fotos del rodaje",
      emptyMessage: "La curaduría de la sala está en revisión.",
    });
  });

  it("falls back to the global process title when the room title is empty", () => {
    expect(
      resolveRoomProcessCopy(
        { processTitle: "", processSubtitle: "", processEmptyMessage: "" },
        settings,
      ),
    ).toEqual({
      title: "El proceso",
      subtitle: undefined,
      emptyMessage: undefined,
    });
  });

  it("keeps a room subtitle set to a real value even when the title falls back", () => {
    expect(
      resolveRoomProcessCopy(
        { processTitle: "  ", processSubtitle: "Fotos del montaje", processEmptyMessage: " " },
        settings,
      ),
    ).toEqual({
      title: "El proceso",
      subtitle: "Fotos del montaje",
      emptyMessage: undefined,
    });
  });

  it("never falls back to the global subtitle or a default empty message", () => {
    const copy = resolveRoomProcessCopy(
      { processTitle: "", processSubtitle: "   ", processEmptyMessage: "  " },
      settings,
    );
    expect(copy.title).toBe("El proceso");
    expect(copy.subtitle).toBeUndefined();
    expect(copy.emptyMessage).toBeUndefined();
  });

  it("does not surface a construction or pending-approval message", () => {
    const copy = resolveRoomProcessCopy(
      { processTitle: "   ", processSubtitle: " ", processEmptyMessage: "  " },
      { processTitle: "Global", processSubtitle: "  " },
    );
    expect(copy).toEqual({ title: "Global", subtitle: undefined, emptyMessage: undefined });
    expect(JSON.stringify(copy)).not.toMatch(/construcción|próximamente|aprobada/i);
  });
});

describe("room process section", () => {
  const room = {
    showProcess: true,
    processTitle: "",
    processSubtitle: "",
    processEmptyMessage: "",
  };

  it("hides the section when the Studio toggle is off even with photos", () => {
    const section = resolveRoomProcessSection({
      room: { ...room, showProcess: false },
      settings,
      photos: [photo("a", 1), photo("b", 2)],
    });
    expect(section).toEqual({
      visible: false,
      mode: "hidden",
      photos: [],
      title: "El proceso",
      subtitle: undefined,
    });
  });

  it("hides the whole block with no photos, even when a title exists", () => {
    const section = resolveRoomProcessSection({
      room: { ...room, processTitle: "Proceso de la sala", processSubtitle: "Fotos del montaje" },
      settings,
      photos: [],
    });
    expect(section).toEqual({
      visible: false,
      mode: "hidden",
      photos: [],
      title: "Proceso de la sala",
      subtitle: "Fotos del montaje",
    });
  });

  it("never turns a leftover empty message into visible content", () => {
    const section = resolveRoomProcessSection({
      room: {
        ...room,
        processTitle: "  ",
        processSubtitle: "  ",
        processEmptyMessage: "La selección de fotografías todavía está siendo aprobada.",
      },
      settings,
      photos: [],
    });
    expect(section.visible).toBe(false);
    expect(JSON.stringify(section)).not.toMatch(/aprobada|construcción|pendiente/i);
  });

  it("treats an absent toggle as enabled and returns the single photo", () => {
    const only = photo("solo", 1);
    const section = resolveRoomProcessSection({
      room: { ...room, showProcess: undefined as unknown as boolean },
      settings,
      photos: [only],
    });
    expect(section).toEqual({
      visible: true,
      mode: "single",
      photos: [only],
      title: "El proceso",
      subtitle: undefined,
    });
  });

  it("renders the gallery for two or more photos in editorial order", () => {
    const photos = [photo("uno", 1), photo("dos", 2), photo("tres", 3)];
    const section = resolveRoomProcessSection({ room, settings, photos });
    expect(section).toEqual({
      visible: true,
      mode: "gallery",
      photos,
      title: "El proceso",
      subtitle: undefined,
    });
  });

  it("keeps the room title and subtitle overrides without global subtitle fallback", () => {
    const section = resolveRoomProcessSection({
      room: {
        ...room,
        processTitle: "Proceso de La Distopía",
        processSubtitle: "Fotos del rodaje",
      },
      settings,
      photos: [photo("uno", 1), photo("dos", 2)],
    });
    expect(section.title).toBe("Proceso de La Distopía");
    expect(section.subtitle).toBe("Fotos del rodaje");

    const blankSubtitle = resolveRoomProcessSection({
      room: { ...room, processTitle: "", processSubtitle: "   " },
      settings,
      photos: [photo("uno", 1)],
    });
    expect(blankSubtitle.title).toBe("El proceso");
    expect(blankSubtitle.subtitle).toBeUndefined();
  });
});
