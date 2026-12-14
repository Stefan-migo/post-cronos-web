import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { processPhotoContentSchema, roomContentSchema } from "@/content/schemas";
import { projectSeed } from "@/content/seeds/project";
import { roomSeeds } from "@/content/seeds/rooms";

const PUBLIC_DIR = fileURLToPath(new URL("../../../public", import.meta.url));

type Size = { width: number; height: number };

/**
 * Reads the real canvas size out of the WebP bitstream containment header.
 * The seeded `imageWidth`/`imageHeight` are verified against this, never
 * against themselves, so a swapped or mis-sized file fails the test.
 */
function webpSize(bytes: Buffer): Size {
  if (bytes.toString("ascii", 0, 4) !== "RIFF" || bytes.toString("ascii", 8, 12) !== "WEBP") {
    throw new Error("not a RIFF/WEBP file");
  }

  for (let offset = 12; offset + 8 <= bytes.length; ) {
    const fourcc = bytes.toString("ascii", offset, offset + 4);
    const length = bytes.readUInt32LE(offset + 4);
    const payload = offset + 8;

    if (fourcc === "VP8X") {
      return {
        width: bytes.readUIntLE(payload + 4, 3) + 1,
        height: bytes.readUIntLE(payload + 7, 3) + 1,
      };
    }

    if (fourcc === "VP8L") {
      const bits = bytes.readUInt32LE(payload + 1);
      return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
    }

    if (fourcc === "VP8 ") {
      const start = payload + 3;
      if (bytes[start] !== 0x9d || bytes[start + 1] !== 0x01 || bytes[start + 2] !== 0x2a) {
        throw new Error("invalid VP8 start code");
      }
      return {
        width: bytes.readUInt16LE(start + 3) & 0x3fff,
        height: bytes.readUInt16LE(start + 5) & 0x3fff,
      };
    }

    // Chunks are padded to an even byte count.
    offset = payload + length + (length % 2);
  }

  throw new Error("no VP8/VP8L/VP8X chunk found");
}

function publicSize(url: string): Size {
  const file = join(PUBLIC_DIR, url.replace(/^\//, ""));
  if (!existsSync(file)) throw new Error(`missing asset ${file}`);
  return webpSize(readFileSync(file));
}

/** Editorial mapping, fixed by L16: file numbers do not follow room order. */
const EXPECTED_ROOMS = [
  {
    slug: "la-distopia",
    title: "La distopía",
    imageUrl: "/salas/la-distopia.webp",
    imageAlt:
      "Pasillo de La distopía: muros cubiertos de dibujos a pluma y dos vitrinas con cascos iluminados, uno ámbar y otro verde.",
    imageWidth: 1920,
    imageHeight: 1080,
  },
  {
    slug: "la-utopia",
    title: "La utopía",
    imageUrl: "/salas/la-utopia.webp",
    imageAlt:
      "La utopía: sala oscura sobre piso de madera con un muro de paneles de luz y una mesa circular iluminada.",
    imageWidth: 1418,
    imageHeight: 790,
  },
  {
    slug: "la-tienda-de-los-deseos",
    title: "La tienda de los deseos",
    imageUrl: "/salas/la-tienda-de-los-deseos.webp",
    imageAlt:
      "La tienda de los deseos: vegetación exuberante y objetos domésticos oxidados entre proyecciones verdes.",
    imageWidth: 1803,
    imageHeight: 856,
  },
] as const;

const JOURNEY_URL = "/muestra/recorrido-planta.webp";
const JOURNEY_ALT =
  "Planta isométrica del Palacio Ferreyra: las tres salas rectangulares alrededor de un patio central oscuro, unidas por cuatro pasillos en loop.";

describe("room imagery", () => {
  it("keeps the seeded ids, slugs and titles that the room pages depend on", () => {
    expect(roomSeeds.map((room) => ({ id: room.id, slug: room.slug }))).toEqual(
      EXPECTED_ROOMS.map((room) => ({
        id: `room-${room.slug.replace(/^la-/, "")}`,
        slug: room.slug,
      })),
    );
    expect(roomSeeds.map((room) => room.content.title)).toEqual(
      EXPECTED_ROOMS.map((room) => room.title),
    );
  });

  it("parses every seeded room and points each one at an existing file", () => {
    for (const room of roomSeeds) {
      const expected = EXPECTED_ROOMS.find((candidate) => candidate.slug === room.slug);
      expect(expected, `unexpected room ${room.slug}`).toBeDefined();

      const parsed = roomContentSchema.safeParse(room.content);
      expect(parsed.success, `${room.id}: ${JSON.stringify(parsed.error?.issues)}`).toBe(true);

      expect(room.content.imageUrl, room.id).toBe(expected!.imageUrl);
      expect(room.content.imageAlt, room.id).toBe(expected!.imageAlt);

      const real = publicSize(room.content.imageUrl!);
      expect(real, room.id).toEqual({ width: expected!.imageWidth, height: expected!.imageHeight });
      expect({ width: room.content.imageWidth, height: room.content.imageHeight }, room.id).toEqual(
        real,
      );
    }
  });

  it("publishes the journey plan and measures it from the file header", () => {
    const content = projectSeed.content;
    expect(content.journeyImageUrl).toBe(JOURNEY_URL);
    expect(content.journeyImageAlt).toBe(JOURNEY_ALT);
    expect(publicSize(JOURNEY_URL)).toEqual({ width: 1772, height: 803 });
  });
});

describe("process photo room binding", () => {
  const photo = {
    title: "Montaje de los paneles de luz",
    imageUrl: "/salas/la-utopia.webp",
    imageAlt: "Paneles de luz apilados antes del montaje.",
    imageWidth: 1418,
    imageHeight: 790,
    credit: "Fotografía: Hora French",
    position: 1,
  };

  it("stays optional so a photograph can belong to no room page", () => {
    const parsed = processPhotoContentSchema.safeParse(photo);
    expect(parsed.success, JSON.stringify(parsed.error?.issues)).toBe(true);
  });

  it("accepts the slug of the room the photograph belongs to", () => {
    const parsed = processPhotoContentSchema.safeParse({ ...photo, roomSlug: "la-utopia" });
    expect(parsed.success, JSON.stringify(parsed.error?.issues)).toBe(true);
    expect(parsed.data?.roomSlug).toBe("la-utopia");
  });

  it("rejects a room binding that is not a slug", () => {
    for (const roomSlug of ["La Utopía", "la utopia", "la-utopia-", ""]) {
      const parsed = processPhotoContentSchema.safeParse({ ...photo, roomSlug });
      expect(parsed.success, roomSlug).toBe(false);
    }
  });

  it("still rejects an unknown key, because the object is strict", () => {
    const parsed = processPhotoContentSchema.safeParse({ ...photo, room: "la-utopia" });
    expect(parsed.success).toBe(false);
  });
});
