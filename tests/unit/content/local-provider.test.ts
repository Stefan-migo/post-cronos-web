import { describe, expect, it } from "vitest";
import { createLocalContentProvider } from "@/content/providers/local";

describe("local provider", () => {
  it("validates and orders rooms by position", async () => {
    const rooms = await createLocalContentProvider().listRooms();
    expect(rooms).toHaveLength(3);
    expect(rooms.map((room) => room.content.position)).toEqual([1, 2, 3]);
    expect(rooms.map((room) => room.content.title)).toEqual([
      "La distopía",
      "La utopía",
      "La tienda de los deseos",
    ]);
    expect(rooms.every((room) => room.content.showProcess)).toBe(true);
  });

  it("orders team members by position and keeps the dossier names", async () => {
    const team = await createLocalContentProvider().listTeam();
    expect(team[0]?.id).toBe("team-hora-french");
    expect(team.map((member) => member.content.name)).toContain("Luz Novillo Corvalán");
  });

  it("ships the seeded process gallery without fixture plates", async () => {
    const provider = createLocalContentProvider();
    expect(await provider.listPublicNewsletters()).toHaveLength(1);
    const photos = await provider.listProcessPhotos();
    expect(photos).toHaveLength(10);
    expect(photos.some((photo) => photo.id.startsWith("fixture-"))).toBe(false);
  });

  it("serves fixtures only when explicitly enabled", async () => {
    const provider = createLocalContentProvider({ fixtures: true, now: () => new Date("2026-06-01T00:00:00Z") });
    const photos = await provider.listProcessPhotos();
    expect(photos).toHaveLength(14);
    expect(photos.filter((photo) => photo.id.startsWith("fixture-"))).toHaveLength(4);
    // `now` is injected before the real edition's release date, so only the two
    // released fixtures qualify; the future fixture never does.
    const editions = await provider.listPublicNewsletters();
    expect(editions.map((edition) => edition.slug)).toEqual([
      "edicion-02-muestra",
      "edicion-01-muestra",
    ]);
  });

  it("never exposes an unreleased edition through the by-slug lookup", async () => {
    const provider = createLocalContentProvider({
      fixtures: true,
      now: () => new Date("2026-06-01T00:00:00Z"),
    });
    expect(await provider.getPublicNewsletterBySlug("edicion-03-anticipada")).toBeNull();
    expect(await provider.getPublicNewsletterBySlug("edicion-02-muestra")).not.toBeNull();
  });

  it("returns the required singletons", async () => {
    const provider = createLocalContentProvider();
    const [home, project, artist, settings] = await Promise.all([
      provider.getHomeContent(),
      provider.getProject(),
      provider.getArtist(),
      provider.getSiteSettings(),
    ]);
    expect(home.content.title).toBe("Post-Cronos");
    expect(home.content.newsletterTitle).toBe("Suscribite a nuestro newsletter");
    expect(project.content.title).toBe("Post-Cronos");
    expect(artist.content.name).toBe("Hora French");
    expect(settings.content.contactEmail).toContain("@");
    expect(settings.content.subscribeSuccessMessage).toBe(
      "Tu suscripción ha sido confirmada, recibirás novedades de Post-Cronos en tu correo.",
    );
    expect(settings.content.sponsors).toEqual([]);
  });
});
