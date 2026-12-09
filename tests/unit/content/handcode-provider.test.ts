import { describe, expect, it } from "vitest";
import { createHandCodeContentProvider } from "@/content/providers/handcode";
import {
  ContentConfigurationError,
  ContentContractError,
  ContentNotFoundError,
  ContentUnavailableError,
  IncompatibleSchemaVersionError,
} from "@/content/types";
import { homeSeed } from "@/content/seeds/home";
import { roomSeeds } from "@/content/seeds/rooms";

const BASE = "https://cms.example.com";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function published(data: unknown, overrides: Record<string, unknown> = {}) {
  return {
    document_id: "doc-1",
    data,
    schema_version: 1,
    published_at: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function providerWith(
  handler: (url: string) => Response | Promise<Response>,
  calls: string[] = [],
) {
  return createHandCodeContentProvider({
    baseUrl: BASE,
    fetchImpl: (async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString();
      calls.push(url);
      return handler(url);
    }) as typeof fetch,
  });
}

describe("handcode adapter", () => {
  it("maps a singleton envelope into a site document", async () => {
    const provider = providerWith(() => json({ data: published(homeSeed.content) }));
    const home = await provider.getHomeContent();
    expect(home.id).toBe("doc-1");
    expect(home.schemaVersion).toBe(1);
    expect(home.publishedAt).toBe("2026-01-01T00:00:00.000Z");
    expect(home.content.title).toBe("Post-Cronos");
  });

  it("walks every page of a collection and keeps editorial order", async () => {
    const calls: string[] = [];
    const provider = providerWith((url) => {
      const offset = Number(new URL(url).searchParams.get("offset") ?? "0");
      const items = roomSeeds.map((room) =>
        published(room.content, { document_id: room.id, slug: room.slug }),
      );
      const page = items.slice(offset, offset + 2);
      return json({ data: page, pagination: { limit: 2, offset, total: items.length } });
    }, calls);

    const rooms = await provider.listRooms();
    expect(rooms).toHaveLength(3);
    expect(calls).toHaveLength(2);
    expect(rooms.map((room) => room.content.position)).toEqual([1, 2, 3]);
  });

  it("fails loudly on a schema version it does not understand", async () => {
    const provider = providerWith(() => json({ data: published(homeSeed.content, { schema_version: 2 }) }));
    await expect(provider.getHomeContent()).rejects.toBeInstanceOf(IncompatibleSchemaVersionError);
  });

  it("turns 404 into a content-not-found error, not empty content", async () => {
    const provider = providerWith(() => json({ code: "NOT_FOUND", message: "no snapshot" }, 404));
    await expect(provider.getProject()).rejects.toBeInstanceOf(ContentNotFoundError);
  });

  it("rejects a document that does not satisfy the site contract", async () => {
    const provider = providerWith(() =>
      json({ data: published({ ...homeSeed.content, title: "   " }) }),
    );
    await expect(provider.getHomeContent()).rejects.toBeInstanceOf(ContentContractError);
  });

  it("reports the missing globals endpoint instead of inventing settings", async () => {
    const provider = providerWith(() => json({ data: published({}) }));
    await expect(provider.getSiteSettings()).rejects.toBeInstanceOf(ContentConfigurationError);
  });

  it("refuses to serve newsletters over a public API with no release boundary", async () => {
    const provider = providerWith(() => json({ data: [], pagination: { limit: 100, offset: 0, total: 0 } }));
    await expect(provider.listPublicNewsletters()).rejects.toBeInstanceOf(ContentUnavailableError);
    await expect(provider.getPublicNewsletterBySlug("x")).rejects.toBeInstanceOf(
      ContentUnavailableError,
    );
  });

  it("reports an unreachable CMS as unavailable after bounded retries", async () => {
    let attempts = 0;
    const provider = providerWith(() => {
      attempts += 1;
      throw new Error("ECONNREFUSED");
    });
    await expect(provider.getHomeContent()).rejects.toBeInstanceOf(ContentUnavailableError);
    expect(attempts).toBe(3);
  }, 10_000);
});
