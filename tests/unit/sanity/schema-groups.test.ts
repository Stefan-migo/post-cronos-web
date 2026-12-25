import { describe, expect, it } from "vitest";
import { homePage } from "@/sanity/schemas/home-page";
import { project } from "@/sanity/schemas/project";
import { room } from "@/sanity/schemas/room";
import { processPhoto } from "@/sanity/schemas/process-photo";
import { escuadronaPage } from "@/sanity/schemas/escuadrona-page";
import { newsletterPage } from "@/sanity/schemas/newsletter-page";
import { siteSettings } from "@/sanity/schemas/site-settings";
import { teamMember } from "@/sanity/schemas/team-member";
import { buildStructure, type StubNode } from "./structure-stub";
import { createSanityContentProvider } from "@/content/providers/sanity";
import { newsletterPageSeed } from "@/content/seeds/newsletter-page";
import { projectSeed } from "@/content/seeds/project";
import { roomSeeds } from "@/content/seeds/rooms";

type Field = { name: string; title?: string; description?: string; group?: string; fields?: Field[] };
type Schema = { name: string; groups?: { name: string; title?: string }[]; fields?: Field[] };

const EXPECTED: Record<string, { groups: [string, string][]; fields: string[] }> = {
  homePage: {
    groups: [["hero", "Hero"], ["recorrido", "Recorrido"], ["escuadrona", "Escuadrona"], ["newsletter", "Newsletter"], ["contacto", "Contacto"], ["seo", "SEO"]],
    fields: ["title", "tagline", "projectIntro", "journeyTitle", "journeyIntro", "roomsCtaLabel", "teamTitle", "teamIntro", "teamCtaLabel", "teamImage", "teamImageAlt", "newsletterTitle", "newsletterIntro", "newsletterListTitle", "newsletterCtaLabel", "contactTitle", "contactLede", "contactMailtoLabel", "backgroundImage", "helmetImage", "heroImageAlt", "seoTitle", "seoDescription"],
  },
  project: {
    groups: [["contenido", "Textos"], ["cita", "Cita"], ["fechaSede", "Fecha y sede"], ["recorrido", "Recorrido"]],
    fields: ["title", "subtitle", "description", "venue", "venueCaption", "dateLabel", "dateCaption", "visitInfo", "quote", "quoteSource", "closingLine", "journeyImage", "journeyImageAlt", "sectionImage", "sectionImageAlt"],
  },
  room: {
    groups: [["portada", "Portada"], ["proceso", "Proceso"], ["orden", "Orden"]],
    fields: ["title", "number", "slug", "summary", "image", "imageAlt", "processTitle", "processSubtitle", "processEmptyMessage", "showProcess", "position"],
  },
  escuadronaPage: {
    groups: [["portada", "Portada"], ["artista", "Artista"], ["equipo", "Equipo"], ["creditos", "Créditos"]],
    fields: ["eyebrow", "heading", "intro", "artistRoleLabel", "teamGridTitle", "creditsTitle", "backgroundImage", "backgroundAlt", "credits"],
  },
  newsletterPage: {
    groups: [["portada", "Portada"], ["archivo", "Archivo"], ["edicion", "Edición"]],
    fields: ["heading", "intro", "note", "heroImage", "heroImageAlt", "archiveTitle", "archiveCountTemplate", "archiveEmptyTitle", "archiveEmptyBody", "editionBackLabel", "editionContinueLabel", "editionClosingNote", "editionManagePrompt", "editionManageLabel", "editionReadLabel"],
  },
  siteSettings: {
    groups: [["general", "General"], ["contacto", "Contacto y redes"], ["proceso", "Sección Proceso"], ["newsletter", "Newsletter"], ["seo", "SEO"], ["pie", "Pie de página"], ["sponsors", "Sponsors"]],
    fields: ["title", "contactEmail", "instagramUrl", "websiteUrl", "footerCredit", "processTitle", "processSubtitle", "roomNumberLabel", "teamSeoTitle", "newsletterSeoTitle", "teamSeoDescription", "newsletterSeoDescription", "subscribeSuccessMessage", "sponsors"],
  },
};

describe("S1/S2 — schema groups and field assignment", () => {
  for (const schema of [homePage, project, room, escuadronaPage, newsletterPage, siteSettings] as Schema[]) {
    it(`${schema.name} declares the expected Spanish groups and assigns every field`, () => {
      const expected = EXPECTED[schema.name]!;
      expect((schema.groups ?? []).map((g) => [g.name, g.title])).toEqual(expected.groups);
      const names = new Set((schema.groups ?? []).map((g) => g.name));
      const fields = schema.fields ?? [];
      expect(fields.map((f) => f.name)).toEqual(expected.fields);
      for (const field of fields) {
        expect(typeof field.group === "string" && names.has(field.group), `${schema.name}.${field.name}`).toBe(true);
        expect(typeof field.title === "string" && field.title.trim().length > 0, `${schema.name}.${field.name}`).toBe(true);
      }
    });
  }

  it("marks legacy projectIntro and gives new fields Spanish descriptions", () => {
    const find = (schema: Schema, name: string) => (schema.fields ?? []).find((f) => f.name === name)!;
    expect(find(homePage as Schema, "projectIntro").description).toMatch(/legado/i);
    for (const [schema, name] of [
      [project, "subtitle"], [room, "number"], [room, "processTitle"], [room, "processSubtitle"],
      [room, "processEmptyMessage"], [room, "showProcess"], [newsletterPage, "heroImage"], [newsletterPage, "heroImageAlt"],
      [newsletterPage, "archiveCountTemplate"], [newsletterPage, "archiveEmptyTitle"],
      [newsletterPage, "archiveEmptyBody"], [newsletterPage, "editionReadLabel"],
      [teamMember, "statement"], [escuadronaPage, "eyebrow"], [escuadronaPage, "intro"],
      [siteSettings, "subscribeSuccessMessage"], [siteSettings, "sponsors"],
    ] as [Schema, string][]) {
      const field = find(schema, name);
      expect(typeof field.title === "string" && field.title.length > 0, name).toBe(true);
      expect(typeof field.description === "string" && field.description.length > 0, name).toBe(true);
    }
  });

  it("explains in Spanish that clearable editorial fields hide or stop their element", () => {
    const find = (schema: Schema, name: string) => (schema.fields ?? []).find((f) => f.name === name)!;
    expect(find(teamMember as Schema, "statement").description).toMatch(/se sigue girando/i);
    expect(find(teamMember as Schema, "statement").description).toMatch(/no gira si no tiene declaración/i);
    expect(find(escuadronaPage as Schema, "eyebrow").description).toMatch(/no se muestra/i);
    expect(find(escuadronaPage as Schema, "intro").description).toMatch(/no se muestra/i);
    expect(find(room as Schema, "processSubtitle").description).toMatch(/no se reemplaza/i);
    expect(find(room as Schema, "processEmptyMessage").description).toMatch(/no se muestra/i);
    expect(find(room as Schema, "showProcess").description).toMatch(/oculta/i);
  });

  it("keeps the room reference optional and explains the Escuadrona fallback", () => {
    const schema = processPhoto as unknown as Schema;
    const field = schema.fields?.find((f) => f.name === "room");
    expect(field).toMatchObject({ name: "room", type: "reference" });
    expect(field?.description).toMatch(/Escuadrona/i);
    expect(field?.description).toMatch(/sin sala/i);
  });

  it("assigns roomNumberLabel to the general group", () => {
    const field = (siteSettings as Schema).fields?.find((f) => f.name === "roomNumberLabel");
    expect(field?.group).toBe("general");
  });

  it("gives every listItem a unique stable id", () => {
    const root = buildStructure();
    const all: StubNode[] = [];
    const walk = (n: StubNode) => {
      all.push(n);
      for (const i of Array.isArray(n.items) ? n.items : []) walk(i);
      if (n.child) walk(n.child);
    };
    walk(root);
    const ids = all.filter((n) => n.kind === "listItem").map((n) => n.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids.every((id) => typeof id === "string" && id.length > 0)).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("S4/S6/S7 — seed invariants and GROQ null tolerance", () => {
  it("keeps room numbers 01/02/03 without per-room process overrides", () => {
    expect(roomSeeds.map((r) => r.content.number)).toEqual(["01", "02", "03"]);
    for (const roomSeed of roomSeeds) {
      expect(roomSeed.content.processTitle).toBe("");
      expect(roomSeed.content.processSubtitle).toBe("");
      expect(roomSeed.content.processEmptyMessage).toBe("");
      expect(roomSeed.content.showProcess).toBe(true);
    }
  });

  it("matches current newsletter copy defaults; heroImageAlt stays absent for the empty-alt fallback", () => {
    const content = newsletterPageSeed.content;
    expect(content.heroImageUrl).toBe("/newsletter/cartas-desde-2060.webp");
    expect(content.archiveCountTemplate).toBe("{count} ediciones públicas");
    expect(content.archiveEmptyTitle).toBe("Archivo vacío");
    expect(content.editionReadLabel).toBe("Leer edición");
    expect("heroImageAlt" in content).toBe(false);
  });

  it("drops null new fields from GROQ responses and projects them in the queries", async () => {
    const queries: string[] = [];
    const fetchImpl = (async (input: string | URL | Request) => {
      const query = new URL(String(input)).searchParams.get("query") ?? "";
      queries.push(query);
      let result: unknown = { _id: "project-post-cronos", _updatedAt: "2026-12-01T00:00:00Z", content: { ...projectSeed.content, subtitle: null } };
      if (query.includes('_type == "newsletterPage"')) {
        const content: Record<string, unknown> = { ...newsletterPageSeed.content, heroImageUrl: null, heroImageAlt: null, archiveCountTemplate: null, archiveEmptyTitle: null, archiveEmptyBody: null, editionReadLabel: null };
        result = { _id: "newsletter-page", _updatedAt: "2026-12-01T00:00:00Z", content };
      } else if (query.includes('_type == "room"')) {
        const content: Record<string, unknown> = { ...roomSeeds[0]!.content, number: null, processTitle: null, processSubtitle: null, processEmptyMessage: null, showProcess: null };
        result = [{ _id: "room-la-distopia", _updatedAt: "2026-12-01T00:00:00Z", slug: "la-distopia", content }];
      }
      return new Response(JSON.stringify({ result }), { status: 200, headers: { "content-type": "application/json" } });
    }) as typeof fetch;
    const provider = createSanityContentProvider({ projectId: "p", dataset: "d", apiVersion: "2026-12-01", fetchImpl });

    const projectDoc = await provider.getProject();
    expect(projectDoc.content.subtitle).toBe("");
    const page = await provider.getNewsletterPage();
    for (const key of ["heroImageUrl", "heroImageAlt", "archiveCountTemplate", "archiveEmptyTitle", "archiveEmptyBody", "editionReadLabel"]) {
      expect(key in page.content, key).toBe(false);
    }
    const rooms = await provider.listRooms();
    expect("number" in rooms[0]!.content).toBe(false);
    for (const key of ["processTitle", "processSubtitle", "processEmptyMessage"]) {
      expect(rooms[0]!.content[key as "processTitle" | "processSubtitle" | "processEmptyMessage"]).toBe("");
    }
    expect(rooms[0]!.content.showProcess).toBe(true);
    expect(queries[0]).toContain("subtitle");
    expect(queries[1]).toContain('"heroImageUrl": heroImage.asset->url');
    expect(queries[2]).toContain("processEmptyMessage");
    expect(queries[2]).toContain("showProcess");
  });
});
