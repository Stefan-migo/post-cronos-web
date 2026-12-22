import { describe, expect, it } from "vitest";
import {
  resolveRoomProcessCopy,
  resolveRoomProcessView,
  roomDisplayNumber,
} from "@/lib/rooms";

const settings = {
  processTitle: "El proceso",
  processSubtitle: "Selección de fotografías del montaje.",
};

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

describe("room process view", () => {
  const empty = { title: "", subtitle: "", emptyMessage: "" };

  it("hides the whole block with no photos and no useful text", () => {
    expect(resolveRoomProcessView({ ...empty, photoCount: 0 })).toEqual({
      visible: false,
      mode: "hidden",
      showHeading: false,
      showSubtitle: false,
      showMedia: false,
      showControls: false,
    });
  });

  it("never turns a leftover empty message into visible content", () => {
    expect(
      resolveRoomProcessView({
        title: "  ",
        subtitle: "  ",
        emptyMessage: "La selección de fotografías todavía está siendo aprobada.",
        photoCount: 0,
      }),
    ).toEqual({
      visible: false,
      mode: "hidden",
      showHeading: false,
      showSubtitle: false,
      showMedia: false,
      showControls: false,
    });
  });

  it("renders only the text when there are no photos but a title exists", () => {
    expect(
      resolveRoomProcessView({ ...empty, title: "El proceso", photoCount: 0 }),
    ).toEqual({
      visible: true,
      mode: "text",
      showHeading: true,
      showSubtitle: false,
      showMedia: false,
      showControls: false,
    });
  });

  it("renders only the subtitle when there are no photos and no title", () => {
    expect(
      resolveRoomProcessView({ ...empty, subtitle: "Fotos del montaje", photoCount: 0 }),
    ).toEqual({
      visible: true,
      mode: "text",
      showHeading: false,
      showSubtitle: true,
      showMedia: false,
      showControls: false,
    });
  });

  it("shows a single image without navigation controls for one photo", () => {
    expect(
      resolveRoomProcessView({ ...empty, title: "El proceso", photoCount: 1 }),
    ).toEqual({
      visible: true,
      mode: "single",
      showHeading: true,
      showSubtitle: false,
      showMedia: true,
      showControls: false,
    });
  });

  it("enables carousel navigation from two photos on", () => {
    for (const photoCount of [2, 3, 12]) {
      expect(resolveRoomProcessView({ ...empty, title: "El proceso", photoCount })).toEqual({
        visible: true,
        mode: "carousel",
        showHeading: true,
        showSubtitle: false,
        showMedia: true,
        showControls: true,
      });
    }
  });

  it("keeps the heading and subtitle together when both are present", () => {
    expect(
      resolveRoomProcessView({
        title: "El proceso",
        subtitle: "Fotos del montaje",
        emptyMessage: "",
        photoCount: 4,
      }),
    ).toEqual({
      visible: true,
      mode: "carousel",
      showHeading: true,
      showSubtitle: true,
      showMedia: true,
      showControls: true,
    });
  });
});
