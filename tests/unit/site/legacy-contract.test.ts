import { describe, expect, it } from "vitest";
import {
  newsletterPageContentSchema,
  projectContentSchema,
  roomContentSchema,
} from "@/content/schemas";

describe("legacy documents without the new optional fields", () => {
  it("still parses a room with only title, summary and position", () => {
    const parsed = roomContentSchema.parse({
      title: "La distopía",
      summary: "Un laberinto denso.",
      position: 1,
    });
    expect(parsed.title).toBe("La distopía");
    expect("number" in parsed).toBe(false);
  });

  it("still parses a newsletterPage with only the original required keys", () => {
    const parsed = newsletterPageContentSchema.parse({
      heading: "Cartas desde 2060",
      intro: "Una carta desde 2060.",
      note: "La suscripción se confirma por correo.",
      archiveTitle: "Archivo",
      editionBackLabel: "← Archivo",
      editionContinueLabel: "Seguir leyendo",
      editionClosingNote: "Esta edición también se envió por correo.",
      editionManagePrompt: "Si cambiaste de opinión,",
      editionManageLabel: "gestioná tu suscripción",
    });
    expect(parsed.archiveTitle).toBe("Archivo");
    expect("archiveCountTemplate" in parsed).toBe(false);
  });

  it("still parses a project without subtitle and normalizes it to an empty string", () => {
    const parsed = projectContentSchema.parse({
      title: "Post-Cronos",
      description: "Un laboratorio social sobre el tiempo.",
      venueCaption: "Sede",
      dateCaption: "Fecha",
    });
    expect(parsed.title).toBe("Post-Cronos");
    expect(parsed.subtitle).toBe("");
  });
});
