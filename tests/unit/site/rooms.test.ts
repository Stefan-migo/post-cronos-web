import { describe, expect, it } from "vitest";
import {
  DEFAULT_ROOM_PROCESS_EMPTY_MESSAGE,
  resolveRoomProcessCopy,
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

  it("falls back to site settings for title and subtitle and to the default empty message", () => {
    expect(
      resolveRoomProcessCopy(
        { processTitle: "", processSubtitle: "", processEmptyMessage: "" },
        settings,
      ),
    ).toEqual({
      title: "El proceso",
      subtitle: "Selección de fotografías del montaje.",
      emptyMessage: DEFAULT_ROOM_PROCESS_EMPTY_MESSAGE,
    });
  });

  it("leaves the subtitle undefined when neither the room nor settings define one", () => {
    const copy = resolveRoomProcessCopy(
      { processTitle: "", processSubtitle: "", processEmptyMessage: "" },
      { processTitle: "El proceso", processSubtitle: "" },
    );
    expect(copy.title).toBe("El proceso");
    expect(copy.subtitle).toBeUndefined();
    expect(copy.emptyMessage).toBe("La selección de fotografías todavía está siendo aprobada.");
  });

  it("falls back when both room and global process overrides are blank", () => {
    expect(
      resolveRoomProcessCopy(
        { processTitle: "   ", processSubtitle: " ", processEmptyMessage: "  " },
        { processTitle: "Global", processSubtitle: "  " },
      ),
    ).toEqual({
      title: "Global",
      subtitle: undefined,
      emptyMessage: DEFAULT_ROOM_PROCESS_EMPTY_MESSAGE,
    });
  });
});
