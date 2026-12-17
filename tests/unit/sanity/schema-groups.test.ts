import { describe, expect, it } from "vitest";
import { homePage } from "@/sanity/schemas/home-page";
import { project } from "@/sanity/schemas/project";
import { room } from "@/sanity/schemas/room";
import { escuadronaPage } from "@/sanity/schemas/escuadrona-page";
import { newsletterPage } from "@/sanity/schemas/newsletter-page";
import { siteSettings } from "@/sanity/schemas/site-settings";
import { structure } from "@/sanity/structure";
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
    fields: ["title", "number", "slug", "summary", "image", "imageAlt", "processTitle", "processSubtitle", "processEmptyMessage", "position"],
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
    groups: [["general", "General"], ["contacto", "Contacto y redes"], ["proceso", "Sección Proceso"], ["seo", "SEO"], ["pie", "Pie de página"]],
    fields: ["title", "contactEmail", "instagramUrl", "websiteUrl", "footerCredit", "processTitle", "processSubtitle", "roomNumberLabel", "teamSeoTitle", "newsletterSeoTitle", "teamSeoDescription", "newsletterSeoDescription"],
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
      [room, "processEmptyMessage"], [newsletterPage, "heroImage"], [newsletterPage, "heroImageAlt"],
      [newsletterPage, "archiveCountTemplate"], [newsletterPage, "archiveEmptyTitle"],
      [newsletterPage, "archiveEmptyBody"], [newsletterPage, "editionReadLabel"],
    ] as [Schema, string][]) {
      const field = find(schema, name);
      expect(typeof field.title === "string" && field.title.length > 0, name).toBe(true);
      expect(typeof field.description === "string" && field.description.length > 0, name).toBe(true);
    }
  });

  it("gives every listItem a unique stable id", () => {
    type Node = { kind: string; id?: string; title?: string; items?: Node[]; child?: Node };
    const make = (kind: string, node: Node): Node => {
      const m: Record<string, (v: never) => unknown> = {
        title: (v: string) => { node.title = v; return proxy; },
        id: (v: string) => { node.id = v; return proxy; },
        items: (v: Node[]) => { node.items = v; return proxy; },
        child: (v: Node) => { node.child = v; return proxy; },
        schemaType: () => proxy, documentId: () => proxy, defaultOrdering: () => proxy,
      };
      const proxy: Node = new Proxy(node, { get(t, p: string) { if (p in t) return Reflect.get(t, p); if (p in m) return m[p]; return undefined; } });
      node.kind = kind;
      return proxy;
    };
    const stub = { list: () => make("list", {} as Node), listItem: () => make("listItem", {} as Node), document: () => make("document", {} as Node), documentTypeList: () => make("documentTypeList", {} as Node) };
    const root = structure(stub as never, {} as never) as unknown as Node;
    const all: Node[] = [];
    const walk = (n: Node) => {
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
      expect(roomSeed.content.processTitle).toBeUndefined();
      expect(roomSeed.content.processSubtitle).toBeUndefined();
      expect(roomSeed.content.processEmptyMessage).toBeUndefined();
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
        const content: Record<string, unknown> = { ...roomSeeds[0]!.content, number: null, processTitle: null, processSubtitle: null, processEmptyMessage: null };
        result = [{ _id: "room-la-distopia", _updatedAt: "2026-12-01T00:00:00Z", slug: "la-distopia", content }];
      }
      return new Response(JSON.stringify({ result }), { status: 200, headers: { "content-type": "application/json" } });
    }) as typeof fetch;
    const provider = createSanityContentProvider({ projectId: "p", dataset: "d", apiVersion: "2026-12-01", fetchImpl });

    const projectDoc = await provider.getProject();
    expect("subtitle" in projectDoc.content).toBe(false);
    const page = await provider.getNewsletterPage();
    for (const key of ["heroImageUrl", "heroImageAlt", "archiveCountTemplate", "archiveEmptyTitle", "archiveEmptyBody", "editionReadLabel"]) {
      expect(key in page.content, key).toBe(false);
    }
    const rooms = await provider.listRooms();
    for (const key of ["number", "processTitle", "processSubtitle", "processEmptyMessage"]) {
      expect(key in rooms[0]!.content, key).toBe(false);
    }
    expect(queries[0]).toContain("subtitle");
    expect(queries[1]).toContain('"heroImageUrl": heroImage.asset->url');
    expect(queries[2]).toContain("processEmptyMessage");
  });
});
