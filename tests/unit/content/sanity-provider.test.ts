import { describe, expect, it } from "vitest";
import {
  createSanityContentProvider,
  stripNulls,
  toDocumentId,
  type SanityProviderOptions,
} from "@/content/providers/sanity";
import { homeSeed } from "@/content/seeds/home";
import { newsletterPageSeed } from "@/content/seeds/newsletter-page";
import { roomSeeds } from "@/content/seeds/rooms";
import { siteSettingsSeed } from "@/content/seeds/site-settings";
import { ContentContractError, ContentUnavailableError } from "@/content/types";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

type QueryOutcome = unknown | Response;

function providerWith(
  resultFor: (query: string) => QueryOutcome,
  overrides: Partial<SanityProviderOptions> = {},
) {
  const calls: { url: URL; init?: RequestInit }[] = [];
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input));
    calls.push({ url, init });
    const outcome = resultFor(url.searchParams.get("query") ?? "");
    if (outcome instanceof Response) return outcome;
    return jsonResponse({ result: outcome });
  }) as typeof fetch;

  const provider = createSanityContentProvider({
    projectId: "project",
    dataset: "production",
    apiVersion: "2026-12-01",
    fetchImpl,
    ...overrides,
  });
  return { provider, calls };
}

function rawNewsletterEdition(
  id: string,
  slug: string,
  timestamps: { sentAt?: string | null; releasedAt?: string | null } = {},
) {
  return {
    _id: id,
    _updatedAt: "2026-11-23T15:00:00.000Z",
    slug,
    content: {
      title: "#1: Mundos",
      excerpt: "Primera entrega de la bitácora.",
      sentAt: "2026-11-23T12:00:00-03:00",
      releasedAt: "2026-11-23T12:00:00-03:00",
      seoTitle: "#1: Mundos — Bitácora de Post-Cronos",
      seoDescription: "Primera entrega de la bitácora del proceso.",
      body: [
        { _type: "block", style: "normal", children: [{ text: "Texto de prueba" }] },
      ],
      ...timestamps,
    },
  };
}

describe("sanity provider — home singleton", () => {
  it("projects a homePage answer into a valid HomeDocument and drops GROQ nulls", async () => {
    const updatedAt = "2026-12-01T10:00:00.000Z";
    const backgroundUrl =
      "https://cdn.sanity.io/images/project/production/fondo-1920x1080.jpg";
    const { provider, calls } = providerWith(() => ({
      _id: "home-page",
      _updatedAt: updatedAt,
      content: {
        ...homeSeed.content,
        backgroundUrl,
        helmetUrl: null,
      },
    }));

    const home = await provider.getHomeContent();

    expect(home.id).toBe("home-page");
    expect(home.schemaVersion).toBe(1);
    expect(home.publishedAt).toBe(updatedAt);
    expect(home.content.title).toBe("Post-Cronos");
    expect(home.content.backgroundUrl).toBe(backgroundUrl);
    expect("helmetUrl" in home.content).toBe(false);

    expect(calls).toHaveLength(1);
    const call = calls[0]!;
    expect(call.url.origin).toBe("https://project.api.sanity.io");
    expect(call.url.pathname).toBe("/v2026-12-01/data/query/production");
    const init = call.init as RequestInit & {
      next?: { revalidate?: number; tags?: string[] };
    };
    expect(init.next).toEqual({ revalidate: 300, tags: ["sanity"] });
  });
});

describe("sanity provider — newsletterPage singleton", () => {
  it("projects the hero image and archive labels into a valid NewsletterPageDocument", async () => {
    const heroImageUrl =
      "https://cdn.sanity.io/images/project/production/cartas-desde-2060.webp";
    const { provider, calls } = providerWith(() => ({
      _id: "newsletter-page",
      _updatedAt: "2026-12-01T10:00:00.000Z",
      content: {
        ...newsletterPageSeed.content,
        heroImageUrl,
        heroImageAlt: "Cartas desde 2060 sobre fondo nocturno",
        archiveCountTemplate: "{count} ediciones públicas",
        archiveEmptyTitle: "Archivo vacío",
        archiveEmptyBody: "Todavía no hay ediciones públicas.",
        editionReadLabel: "Leer edición",
      },
    }));

    const page = await provider.getNewsletterPage();

    expect(page.id).toBe("newsletter-page");
    expect(page.content.heroImageUrl).toBe(heroImageUrl);
    expect(page.content.heroImageAlt).toBe("Cartas desde 2060 sobre fondo nocturno");
    expect(page.content.archiveCountTemplate).toBe("{count} ediciones públicas");
    expect(page.content.archiveEmptyTitle).toBe("Archivo vacío");
    expect(page.content.archiveEmptyBody).toBe("Todavía no hay ediciones públicas.");
    expect(page.content.editionReadLabel).toBe("Leer edición");

    const query = calls[0]!.url.searchParams.get("query") ?? "";
    expect(query).toContain('"heroImageUrl": heroImage.asset->url');
    expect(query).toContain("heroImageAlt");
    expect(query).toContain("archiveCountTemplate");
    expect(query).toContain("archiveEmptyTitle");
    expect(query).toContain("archiveEmptyBody");
    expect(query).toContain("editionReadLabel");
  });
});

describe("sanity provider — siteSettings singleton", () => {
  it("projects the shared success message and sponsors while keeping explicit empty strings", async () => {
    const { provider, calls } = providerWith(() => ({
      _id: "site-settings",
      _updatedAt: "2026-12-01T10:00:00.000Z",
      content: {
        ...siteSettingsSeed.content,
        processSubtitle: "",
        subscribeSuccessMessage:
          "Tu suscripción ha sido confirmada, recibirás novedades de Post-Cronos en tu correo.",
        sponsors: [
          {
            name: "Sponsor ejemplo",
            logoUrl: "https://cdn.sanity.io/images/project/production/sponsor.png",
            logoAlt: "",
            url: "https://sponsor.example.com",
            position: 1,
            visible: true,
          },
        ],
      },
    }));

    const settings = await provider.getSiteSettings();

    expect(settings.content.processSubtitle).toBe("");
    expect(settings.content.subscribeSuccessMessage).toBe(
      "Tu suscripción ha sido confirmada, recibirás novedades de Post-Cronos en tu correo.",
    );
    expect(settings.content.sponsors).toEqual([
      {
        name: "Sponsor ejemplo",
        logoUrl: "https://cdn.sanity.io/images/project/production/sponsor.png",
        logoAlt: "",
        url: "https://sponsor.example.com",
        position: 1,
        visible: true,
      },
    ]);

    const query = calls[0]!.url.searchParams.get("query") ?? "";
    expect(query).toContain("subscribeSuccessMessage");
    expect(query).toContain(
      '"sponsors": sponsors[]{ name, "logoUrl": logo.asset->url, logoAlt, url, position, visible }',
    );
  });

  it("defaults absent sponsors to an empty list and preserves the saved message", async () => {
    const { provider } = providerWith(() => ({
      _id: "site-settings",
      _updatedAt: "2026-12-01T10:00:00.000Z",
      content: { ...siteSettingsSeed.content, sponsors: null, subscribeSuccessMessage: "" },
    }));
    const settings = await provider.getSiteSettings();
    expect(settings.content.sponsors).toEqual([]);
    expect(settings.content.subscribeSuccessMessage).toBe("");
  });
});

describe("sanity provider — rooms collection", () => {
  it("projects the room number, process copy fields and the showProcess toggle", async () => {
    const { provider, calls } = providerWith(() => [
      {
        _id: "room-la-distopia",
        _updatedAt: "2026-12-01T10:00:00.000Z",
        slug: "la-distopia",
        content: {
          ...roomSeeds[0]!.content,
          number: "01",
          processTitle: "Proceso de La distopía",
          processSubtitle: "Imágenes del montaje.",
          processEmptyMessage: "La selección sigue en revisión.",
          showProcess: false,
        },
      },
    ]);

    const rooms = await provider.listRooms();

    expect(rooms).toHaveLength(1);
    expect(rooms[0]!.slug).toBe("la-distopia");
    expect(rooms[0]!.content).toMatchObject({
      number: "01",
      processTitle: "Proceso de La distopía",
      processSubtitle: "Imágenes del montaje.",
      processEmptyMessage: "La selección sigue en revisión.",
      showProcess: false,
    });

    const query = calls[0]!.url.searchParams.get("query") ?? "";
    for (const field of [
      "number",
      "processTitle",
      "processSubtitle",
      "processEmptyMessage",
      "showProcess",
    ]) {
      expect(query).toContain(field);
    }
  });
});

describe("sanity provider — newsletter body conversion", () => {
  it("maps Portable Text nodes into the validated block union", async () => {
    const imageSrc = "https://cdn.sanity.io/images/project/production/foto-1200x800.jpg";
    const { provider } = providerWith(() => [{
      _id: "newsletter-edicion-01-mundos",
      _updatedAt: "2026-11-23T15:00:00.000Z",
      slug: "edicion-01-mundos",
      content: {
        title: "#1: Mundos",
        excerpt: "Primera entrega de la bitácora.",
        sentAt: "2026-11-23T12:00:00-03:00",
        releasedAt: "2026-11-23T12:00:00-03:00",
        seoTitle: "#1: Mundos — Bitácora de Post-Cronos",
        seoDescription: "Primera entrega de la bitácora del proceso.",
        body: [
          { _type: "block", style: "normal", children: [{ text: "Un párrafo." }] },
          { _type: "block", style: "h2", children: [{ text: "Un título." }] },
          { _type: "block", style: "h3", children: [{ text: "Un subtítulo." }] },
          { _type: "block", style: "blockquote", children: [{ text: "Una cita." }] },
          { _type: "block", listItem: "bullet", children: [{ text: "Viñeta uno" }] },
          { _type: "block", listItem: "bullet", children: [{ text: "Viñeta dos" }] },
          { _type: "block", style: "normal", children: [{ text: "Entre listas." }] },
          { _type: "block", listItem: "number", children: [{ text: "Ítem uno" }] },
          { _type: "block", listItem: "number", children: [{ text: "Ítem dos" }] },
          {
            _type: "newsletterImage",
            src: imageSrc,
            width: 1200,
            height: 800,
            alt: "Foto del taller",
            caption: "El portón de chapa",
            credit: "Fotografía: Escuadrona",
          },
        ],
      },
    }]);

    const editions = await provider.listPublicNewsletters(
      new Date("2026-12-01T00:00:00Z"),
    );

    expect(editions).toHaveLength(1);
    const edition = editions[0]!;
    expect(edition.id).toBe("newsletter-edicion-01-mundos");
    expect(edition.slug).toBe("edicion-01-mundos");
    expect(edition.content.body).toEqual([
      { kind: "paragraph", text: "Un párrafo." },
      { kind: "heading", text: "Un título." },
      { kind: "heading", text: "Un subtítulo." },
      { kind: "quote", text: "Una cita." },
      { kind: "list", items: ["Viñeta uno", "Viñeta dos"] },
      { kind: "paragraph", text: "Entre listas." },
      { kind: "list", items: ["Ítem uno", "Ítem dos"] },
      {
        kind: "image",
        src: imageSrc,
        alt: "Foto del taller",
        width: 1200,
        height: 800,
        caption: "El portón de chapa",
        credit: "Fotografía: Escuadrona",
      },
    ]);
  });

  it("maps a newsletterGallery node into a validated gallery block with ordered images", async () => {
    const first = "https://cdn.sanity.io/images/project/production/galeria-1.jpg";
    const second = "https://cdn.sanity.io/images/project/production/galeria-2.jpg";
    const third = "https://cdn.sanity.io/images/project/production/galeria-3.jpg";
    const { provider, calls } = providerWith(() => [
      {
        _id: "newsletter-edicion-02-galeria",
        _updatedAt: "2026-11-24T15:00:00.000Z",
        slug: "edicion-02-galeria",
        content: {
          title: "#2: Galería",
          excerpt: "Segunda entrega de la bitácora.",
          sentAt: "2026-11-24T12:00:00-03:00",
          releasedAt: "2026-11-24T12:00:00-03:00",
          seoTitle: "#2: Galería — Bitácora de Post-Cronos",
          seoDescription: "Segunda entrega de la bitácora del proceso.",
          body: [
            {
              _type: "newsletterGallery",
              columns: "2",
              images: [
                {
                  src: first,
                  width: 1200,
                  height: 800,
                  alt: "Taller uno",
                  caption: "Primera foto",
                  credit: "Fotografía: Escuadrona",
                },
                {
                  src: second,
                  width: 800,
                  height: 1200,
                  alt: "Taller dos",
                  caption: "   ",
                  credit: "Fotografía: Escuadrona",
                },
                {
                  src: third,
                  width: 1600,
                  height: 900,
                  alt: "Taller tres",
                  caption: null,
                  credit: "Archivo",
                },
              ],
            },
          ],
        },
      },
    ]);

    const editions = await provider.listPublicNewsletters(new Date("2026-12-01T00:00:00Z"));

    const query = calls[0]!.url.searchParams.get("query") ?? "";
    expect(query).toContain('_type == "newsletterGallery"');
    expect(editions).toHaveLength(1);
    const body = editions[0]!.content.body;
    expect(body).toEqual([
      {
        kind: "gallery",
        columns: 2,
        images: [
          {
            src: first,
            width: 1200,
            height: 800,
            alt: "Taller uno",
            caption: "Primera foto",
            credit: "Fotografía: Escuadrona",
          },
          {
            src: second,
            width: 800,
            height: 1200,
            alt: "Taller dos",
            credit: "Fotografía: Escuadrona",
          },
          {
            src: third,
            width: 1600,
            height: 900,
            alt: "Taller tres",
            credit: "Archivo",
          },
        ],
      },
    ]);
    expect("caption" in (body[0] as { images: Record<string, unknown>[] }).images[1]!).toBe(false);
    expect("caption" in (body[0] as { images: Record<string, unknown>[] }).images[2]!).toBe(false);
  });
});

describe("sanity provider — newsletter release boundary", () => {
  it("hides editions missing sentAt/releasedAt or released in the future and orders newest first", async () => {
    const now = new Date("2026-12-01T00:00:00Z");
    const editions = [
      rawNewsletterEdition("newsletter-edicion-a", "edicion-a", {
        sentAt: "2026-10-01T12:00:00Z",
        releasedAt: "2026-10-02T12:00:00Z",
      }),
      rawNewsletterEdition("newsletter-edicion-b", "edicion-b", {
        sentAt: "2026-11-20T12:00:00Z",
        releasedAt: "2026-11-21T12:00:00Z",
      }),
      rawNewsletterEdition("newsletter-sin-envio", "sin-envio", {
        sentAt: null,
        releasedAt: "2026-11-10T12:00:00Z",
      }),
      rawNewsletterEdition("newsletter-sin-liberacion", "sin-liberacion", {
        sentAt: "2026-11-10T12:00:00Z",
        releasedAt: null,
      }),
      rawNewsletterEdition("newsletter-futura", "edicion-futura", {
        sentAt: "2026-11-25T12:00:00Z",
        releasedAt: "2026-12-10T12:00:00Z",
      }),
    ];
    const { provider } = providerWith(() => editions, {
      now: () => now,
    });

    const listed = await provider.listPublicNewsletters();
    expect(listed.map((edition) => edition.slug)).toEqual(["edicion-b", "edicion-a"]);
    expect(await provider.getPublicNewsletterBySlug("edicion-futura")).toBeNull();
    expect(await provider.getPublicNewsletterBySlug("sin-envio")).toBeNull();
    expect((await provider.getPublicNewsletterBySlug("edicion-b"))?.slug).toBe("edicion-b");
  });
});

describe("sanity provider — failure modes", () => {
  it("throws ContentContractError when a singleton is missing", async () => {
    const { provider } = providerWith(() => null);
    await expect(provider.getHomeContent()).rejects.toBeInstanceOf(ContentContractError);
  });

  it("throws ContentUnavailableError after one bounded retry on HTTP 500", async () => {
    const { provider, calls } = providerWith(() =>
      jsonResponse({ error: { message: "upstream failure" } }, 500),
    );
    await expect(provider.getHomeContent()).rejects.toBeInstanceOf(ContentUnavailableError);
    expect(calls).toHaveLength(2);
  });

  it("throws ContentContractError when a document violates the Zod contract", async () => {
    const { provider } = providerWith(() => ({
      _id: "home-page",
      _updatedAt: "2026-12-01T10:00:00.000Z",
      content: { ...homeSeed.content, title: "   " },
    }));
    await expect(provider.getHomeContent()).rejects.toBeInstanceOf(ContentContractError);
  });

  it("treats a 404 on a collection as an error, not an empty list", async () => {
    const { provider, calls } = providerWith(() =>
      jsonResponse({ error: { message: "not found" } }, 404),
    );
    await expect(provider.listRooms()).rejects.toBeInstanceOf(ContentUnavailableError);
    expect(calls).toHaveLength(1);
  });
});

describe("toDocumentId and stripNulls", () => {
  it("derives stable ids from draft prefixes, uppercase, punctuation and leading digits", () => {
    expect(toDocumentId("drafts.room-la-distopia")).toBe("room-la-distopia");
    expect(toDocumentId("versions.abc-123")).toBe("abc-123");
    expect(toDocumentId("Team__Luz Novillo!!")).toBe("team-luz-novillo");
    expect(toDocumentId("2026-edicion-01")).toBe("2026-edicion-01");
    expect(toDocumentId("///")).toBe("document");
  });

  it("removes nested nulls and undefined values while preserving arrays", () => {
    const cleaned = stripNulls({
      keep: "value",
      drop: null,
      omitted: undefined,
      nested: {
        keep: 1,
        drop: null,
        deeper: {
          drop: null,
          list: [1, null, { keep: "x", drop: null }],
        },
      },
      array: ["a", { keep: true, drop: null }],
    });

    expect(cleaned).toEqual({
      keep: "value",
      nested: {
        keep: 1,
        deeper: {
          list: [1, null, { keep: "x" }],
        },
      },
      array: ["a", { keep: true }],
    });
    expect(Array.isArray(stripNulls([null, { drop: null }]))).toBe(true);
  });

  it("keeps explicit empty strings while dropping null and undefined", () => {
    expect(stripNulls({ keep: "", blank: "   ", drop: null, omitted: undefined })).toEqual({
      keep: "",
      blank: "   ",
    });
  });
});
