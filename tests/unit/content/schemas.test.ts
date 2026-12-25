import { describe, expect, it } from "vitest";
import {
  cardRatio,
  clearableText,
  homeContentSchema,
  mediaUrl,
  newsletterContentSchema,
  newsletterDocumentSchema,
  newsletterPageContentSchema,
  projectContentSchema,
  requiredText,
  roomContentSchema,
  roomDocumentSchema,
  siteSettingsContentSchema,
  teamContentSchema,
  webUrl,
} from "@/content/schemas";
import { fixtureNewsletters } from "@/content/seeds/fixtures";
import { newsletterPageSeed } from "@/content/seeds/newsletter-page";
import { newsletterSeeds } from "@/content/seeds/newsletters";
import { projectSeed } from "@/content/seeds/project";
import { roomSeeds } from "@/content/seeds/rooms";
import { teamSeeds } from "@/content/seeds/team";
import { homeSeed } from "@/content/seeds/home";
import { siteSettingsSeed } from "@/content/seeds/site-settings";

describe("text contracts", () => {
  it("rejects blank required text, which `required` alone would allow", () => {
    const schema = requiredText(10);
    expect(schema.safeParse("   ").success).toBe(false);
    expect(schema.safeParse("").success).toBe(false);
    expect(schema.safeParse("ok").success).toBe(true);
  });

  it("enforces the documented character limit", () => {
    const schema = requiredText(5);
    expect(schema.safeParse("123456").success).toBe(false);
  });

  it("rejects unknown keys instead of silently keeping them", () => {
    const room = roomSeeds[0]!;
    expect(
      roomDocumentSchema.safeParse({ ...room, unexpected: true }).success,
    ).toBe(false);
  });

  it("accepts absent or blank clearable text as an empty string", () => {
    const schema = clearableText(5);
    expect(schema.parse(undefined)).toBe("");
    expect(schema.parse("")).toBe("");
    expect(schema.parse("   ")).toBe("");
    expect(schema.parse(" ok ")).toBe("ok");
    expect(schema.safeParse("   ok   ").data).toBe("ok");
  });

  it("still rejects clearable text over its limit", () => {
    const schema = clearableText(5);
    expect(schema.safeParse("123456").success).toBe(false);
  });
});

describe("slug contract", () => {
  it("accepts the seeded lowercase hyphenated slugs", () => {
    for (const room of roomSeeds) {
      expect(roomDocumentSchema.safeParse(room).success, room.id).toBe(true);
    }
  });

  it("rejects uppercase, spaces, bars and trailing hyphens", () => {
    const room = roomSeeds[0]!;
    for (const slug of ["La-Distopia", "la distopia", "sala/uno", "la-distopia-", "-x"]) {
      expect(roomDocumentSchema.safeParse({ ...room, slug }).success, slug).toBe(false);
    }
  });
});

describe("url contracts", () => {
  it("accepts https and root-relative media paths", () => {
    expect(mediaUrl.safeParse("https://cdn.example.com/a.jpg").success).toBe(true);
    expect(mediaUrl.safeParse("/brand/isotipo.svg").success).toBe(true);
  });

  it("rejects http, protocol-relative and traversal paths", () => {
    expect(mediaUrl.safeParse("http://example.com/a.jpg").success).toBe(false);
    expect(mediaUrl.safeParse("//example.com/a.jpg").success).toBe(false);
    expect(mediaUrl.safeParse("/brand/../secret").success).toBe(false);
  });

  it("requires an absolute https origin for canonical site URLs", () => {
    expect(webUrl.safeParse("https://www.postcronos.com").success).toBe(true);
    expect(webUrl.safeParse("/relative").success).toBe(false);
  });
});

describe("seeded documents", () => {
  it("validates every seeded room", () => {
    for (const room of roomSeeds) {
      const result = roomContentSchema.safeParse(room.content);
      expect(result.success, `room ${room.id}: ${JSON.stringify(result.error?.issues)}`).toBe(true);
    }
  });

  it("validates every seeded team member and keeps card ratios inside the enum", () => {
    for (const member of teamSeeds) {
      expect(teamContentSchema.safeParse(member.content).success, member.id).toBe(true);
      expect(cardRatio.options).toContain(member.content.cardRatio);
    }
  });

  it("validates the home singleton", () => {
    expect(homeContentSchema.safeParse(homeSeed.content).success).toBe(true);
  });

  it("validates the published inaugural edition", () => {
    expect(newsletterSeeds).toHaveLength(1);
    const edition = newsletterSeeds[0]!;
    const parsed = newsletterDocumentSchema.safeParse(edition);
    expect(parsed.success, JSON.stringify(parsed.error?.issues)).toBe(true);
    expect(edition.content.title).toBe("#1: Mundos");
    expect(edition.content.body.length).toBeGreaterThan(5);
  });
});

describe("optional content fields", () => {
  it("accepts the new optional room fields and a room without them", () => {
    const room = roomSeeds[0]!;
    const parsed = roomContentSchema.safeParse({
      ...room.content,
      number: "04",
      processTitle: "Proceso de la sala",
      processSubtitle: "Imágenes del montaje.",
      processEmptyMessage: "Todavía no hay fotografías aprobadas.",
      showProcess: false,
    });
    expect(parsed.success, JSON.stringify(parsed.error?.issues)).toBe(true);
    if (parsed.success) {
      expect(parsed.data.number).toBe("04");
      expect(parsed.data.processTitle).toBe("Proceso de la sala");
      expect(parsed.data.processSubtitle).toBe("Imágenes del montaje.");
      expect(parsed.data.processEmptyMessage).toBe("Todavía no hay fotografías aprobadas.");
      expect(parsed.data.showProcess).toBe(false);
    }

    const legacyRoom: Record<string, unknown> = { ...room.content };
    delete legacyRoom.number;
    delete legacyRoom.processTitle;
    delete legacyRoom.processSubtitle;
    delete legacyRoom.processEmptyMessage;
    delete legacyRoom.showProcess;
    const legacyParsed = roomContentSchema.safeParse(legacyRoom);
    expect(legacyParsed.success, JSON.stringify(legacyParsed.error?.issues)).toBe(true);
    if (legacyParsed.success) {
      expect("number" in legacyParsed.data).toBe(false);
      expect(legacyParsed.data.processTitle).toBe("");
      expect(legacyParsed.data.processSubtitle).toBe("");
      expect(legacyParsed.data.processEmptyMessage).toBe("");
      expect(legacyParsed.data.showProcess).toBe(true);
    }
    expect(roomContentSchema.safeParse({ ...room.content, unexpected: "x" }).success).toBe(false);
  });

  it("parses the seeded rooms with showProcess enabled", () => {
    for (const room of roomSeeds) {
      expect(room.content.showProcess, room.id).toBe(true);
      const parsed = roomContentSchema.safeParse(room.content);
      expect(parsed.success, `${room.id}: ${JSON.stringify(parsed.error?.issues)}`).toBe(true);
      if (parsed.success) expect(parsed.data.showProcess).toBe(true);
    }
  });

  it("accepts the optional project subtitle and parses the seeded project without it", () => {
    expect(projectSeed.content.subtitle).toBe("");
    const seededParsed = projectContentSchema.safeParse(projectSeed.content);
    expect(seededParsed.success, JSON.stringify(seededParsed.error?.issues)).toBe(true);
    if (seededParsed.success) {
      expect(seededParsed.data.subtitle).toBe("");
      expect(seededParsed.data.visitInfo).toBe("");
    }
    const parsed = projectContentSchema.safeParse({
      ...projectSeed.content,
      subtitle: "Un laboratorio social sobre el tiempo",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.subtitle).toBe("Un laboratorio social sobre el tiempo");
    }
    expect(projectContentSchema.safeParse({ ...projectSeed.content, unexpected: "x" }).success).toBe(
      false,
    );
  });

  it("parses cleared editorial fields as empty strings across the contract", () => {
    const project = projectContentSchema.parse({
      title: "Post-Cronos",
      description: "Un laboratorio social.",
      venueCaption: "Sede",
      dateCaption: "Fecha",
    });
    for (const [key, value] of Object.entries({
      subtitle: project.subtitle,
      venue: project.venue,
      dateLabel: project.dateLabel,
      visitInfo: project.visitInfo,
      quote: project.quote,
      quoteSource: project.quoteSource,
      closingLine: project.closingLine,
    })) {
      expect(value, key).toBe("");
    }

    const room = roomContentSchema.parse({ title: "La distopía", position: 1 });
    expect(room.summary).toBe("");
    expect(room.processTitle).toBe("");
    expect(room.processSubtitle).toBe("");
    expect(room.processEmptyMessage).toBe("");
    expect(room.showProcess).toBe(true);

    const team = teamContentSchema.parse({
      name: "Hora French",
      cardRatio: "portrait",
      featured: true,
      position: 1,
    });
    expect(team.role).toBe("");
    expect(team.statement).toBe("");

    const page = newsletterPageContentSchema.parse({
      archiveTitle: "Archivo",
      editionBackLabel: "← Archivo",
      editionContinueLabel: "Seguir leyendo",
      editionManageLabel: "gestioná tu suscripción",
    });
    expect(page.heading).toBe("");
    expect(page.intro).toBe("");
    expect(page.note).toBe("");
    expect(page.editionClosingNote).toBe("");
    expect(page.editionManagePrompt).toBe("");
  });

  it("accepts the new optional newsletterPage fields and a page without them", () => {
    const seeded = newsletterPageSeed.content;
    expect(newsletterPageContentSchema.safeParse(seeded).success).toBe(true);
    const parsed = newsletterPageContentSchema.safeParse({
      ...seeded,
      heroImageUrl: "https://cdn.example.com/cartas-desde-2060.webp",
      heroImageAlt: "Cartas desde 2060",
      archiveCountTemplate: "{count} ediciones públicas",
      archiveEmptyTitle: "Archivo vacío",
      archiveEmptyBody: "Todavía no hay ediciones públicas.",
      editionReadLabel: "Leer edición",
    });
    expect(parsed.success, JSON.stringify(parsed.error?.issues)).toBe(true);
    if (parsed.success) {
      expect(parsed.data.heroImageUrl).toBe("https://cdn.example.com/cartas-desde-2060.webp");
      expect(parsed.data.heroImageAlt).toBe("Cartas desde 2060");
      expect(parsed.data.archiveCountTemplate).toBe("{count} ediciones públicas");
      expect(parsed.data.archiveEmptyTitle).toBe("Archivo vacío");
      expect(parsed.data.archiveEmptyBody).toBe("Todavía no hay ediciones públicas.");
      expect(parsed.data.editionReadLabel).toBe("Leer edición");
    }

    const legacyPage = { ...seeded };
    delete legacyPage.heroImageUrl;
    delete legacyPage.heroImageAlt;
    delete legacyPage.archiveCountTemplate;
    delete legacyPage.archiveEmptyTitle;
    delete legacyPage.archiveEmptyBody;
    delete legacyPage.editionReadLabel;
    expect(newsletterPageContentSchema.safeParse(legacyPage).success).toBe(true);
    expect(newsletterPageContentSchema.safeParse({ ...seeded, unexpected: "x" }).success).toBe(false);
  });
});

describe("site settings sponsors and newsletter copy", () => {
  const base = siteSettingsSeed.content;
  const sponsor = {
    name: "Sponsor ejemplo",
    logoUrl: "https://cdn.example.com/sponsor.png",
    logoAlt: "Logo de Sponsor ejemplo",
    url: "https://sponsor.example.com",
    position: 1,
    visible: true,
  };

  it("accepts an empty or absent sponsors array", () => {
    expect(siteSettingsContentSchema.parse({ ...base, sponsors: [] }).sponsors).toEqual([]);
    const withoutSponsors: Record<string, unknown> = { ...base };
    delete withoutSponsors.sponsors;
    expect(siteSettingsContentSchema.parse(withoutSponsors).sponsors).toEqual([]);
  });

  it("accepts valid sponsor items and applies the visible/logoAlt defaults", () => {
    const parsed = siteSettingsContentSchema.parse({
      ...base,
      sponsors: [{ name: sponsor.name, logoUrl: sponsor.logoUrl, position: 0 }],
    });
    expect(parsed.sponsors).toEqual([
      {
        name: sponsor.name,
        logoUrl: sponsor.logoUrl,
        logoAlt: "",
        position: 0,
        visible: true,
      },
    ]);

    const withUrl = siteSettingsContentSchema.parse({ ...base, sponsors: [sponsor] });
    expect(withUrl.sponsors[0]).toMatchObject({
      url: "https://sponsor.example.com",
      visible: true,
    });
  });

  it("rejects invalid sponsor urls, positions, missing logos and too many items", () => {
    const invalid: Record<string, unknown>[] = [
      { ...sponsor, url: "http://sponsor.example.com" },
      { ...sponsor, url: "not-a-url" },
      { ...sponsor, position: -1 },
      { ...sponsor, position: 1.5 },
      { name: sponsor.name, position: 0 },
      { ...sponsor, name: "   " },
      { ...sponsor, logoAlt: "x".repeat(241) },
    ];
    for (const item of invalid) {
      expect(
        siteSettingsContentSchema.safeParse({ ...base, sponsors: [item] }).success,
        JSON.stringify(item),
      ).toBe(false);
    }
    expect(
      siteSettingsContentSchema.safeParse({
        ...base,
        sponsors: Array.from({ length: 13 }, (_, index) => ({ ...sponsor, position: index })),
      }).success,
    ).toBe(false);
  });

  it("carries the PC-07 newsletter copy and the shared success message in the seeds", () => {
    expect(homeSeed.content.newsletterTitle).toBe("Suscribite a nuestro newsletter");
    expect(homeSeed.content.newsletterIntro).toBe(
      "Viví de cerca el proceso de la Escuadrona y enterate de novedades y avances de la muestra.",
    );
    expect(newsletterPageSeed.content.heading).toBe("Suscribite a nuestro newsletter");
    expect(newsletterPageSeed.content.intro).toBe(
      "Viví de cerca el proceso de la Escuadrona y enterate de novedades y avances de la muestra.",
    );
    expect(newsletterPageSeed.content.note).toBe(
      "No hace falta confirmar ningún enlace: tu suscripción queda activa al instante. Podés darte de baja cuando quieras desde cualquier correo o desde Gestión de suscripción.",
    );
    expect(siteSettingsSeed.content.subscribeSuccessMessage).toBe(
      "Tu suscripción ha sido confirmada, recibirás novedades de Post-Cronos en tu correo.",
    );
    expect(siteSettingsSeed.content.sponsors).toEqual([]);
  });
});

describe("newsletter contract", () => {
  const base = fixtureNewsletters[0]!.content;

  it("accepts a well-formed edition", () => {
    expect(newsletterContentSchema.safeParse(base).success).toBe(true);
  });

  it("requires coverAlt when a cover is present", () => {
    const withCover = {
      ...base,
      coverUrl: "https://cdn.example.com/cover.jpg",
      coverAlt: undefined,
    };
    expect(newsletterContentSchema.safeParse(withCover).success).toBe(false);
  });

  it("rejects an unknown block kind", () => {
    const withHtml = { ...base, body: [{ kind: "html", text: "<script />" }] };
    expect(newsletterContentSchema.safeParse(withHtml).success).toBe(false);
  });

  it("requires at least one body block", () => {
    expect(newsletterContentSchema.safeParse({ ...base, body: [] }).success).toBe(false);
  });
});
