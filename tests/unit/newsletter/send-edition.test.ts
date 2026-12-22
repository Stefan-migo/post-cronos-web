import { createHash } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createResendProvider } from "@/lib/newsletter/resend";
import {
  sendEdition,
  type SanitySendConfiguration,
  type SendEditionDependencies,
} from "@/lib/newsletter/send-edition";
import type { SubscriberRecord, SubscriberStore } from "@/lib/newsletter/store";
import { POST } from "@/app/(site)/api/newsletter/send/route";

const NOW = new Date("2026-05-02T12:00:00.000Z");

const BASE_EDITION = {
  _id: "newsletter-edition-prueba",
  _rev: "rev-1",
  title: "Edición de prueba",
  excerpt: "Resumen de la edición de prueba.",
  slug: "edicion-prueba",
  releasedAt: "2026-05-01T12:00:00.000Z",
  sentAt: null as string | null,
  sendRequestedAt: "2026-04-30T12:00:00.000Z" as string | null,
  coverUrl: null,
  coverAlt: null,
  seoTitle: "Edición de prueba",
  seoDescription: "Resumen de la edición de prueba.",
  body: [
    { _type: "block", style: "normal", children: [{ text: "Párrafo de prueba" }] },
    { _type: "block", style: "h2", children: [{ text: "Título de sección" }] },
    { _type: "block", listItem: "bullet", children: [{ text: "Elemento de lista" }] },
  ],
};

class StubStore implements SubscriberStore {
  constructor(private readonly emails: string[]) {}
  listCalls = 0;

  async get(): Promise<SubscriberRecord | null> {
    return null;
  }

  async put(): Promise<void> {}

  async listConfirmed(): Promise<{ email: string }[]> {
    this.listCalls += 1;
    return this.emails.map((email) => ({ email }));
  }
}

interface HarnessOptions {
  edition?: Record<string, unknown> | null | (() => Record<string, unknown> | null);
  failTo?: string[];
  mutate?: (body: Record<string, unknown>, call: number) => Response;
}

function createFetchHarness(options: HarnessOptions = {}) {
  const calls: string[] = [];
  const mutations: { url: string; body: Record<string, unknown> }[] = [];
  const resend: { body: Record<string, unknown>; headers: Headers }[] = [];

  const editionValue = () => (options.edition === undefined ? BASE_EDITION : options.edition);
  const currentEdition = () =>
    typeof editionValue() === "function"
      ? (editionValue() as () => Record<string, unknown> | null)()
      : (editionValue() as Record<string, unknown> | null);

  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    calls.push(url);

    if (url.includes("/data/query/")) {
      return new Response(JSON.stringify({ result: currentEdition() }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }

    if (url.includes("/data/mutate/")) {
      const body = JSON.parse(String(init?.body ?? "{}")) as {
        mutations?: { patch?: { id?: string; setIfMissing?: Record<string, unknown> } }[];
      };
      mutations.push({ url, body: body as Record<string, unknown> });
      if (options.mutate) return options.mutate(body as Record<string, unknown>, mutations.length);
      const patch = body.mutations?.[0]?.patch;
      const document = { ...(currentEdition() ?? {}), ...(patch?.setIfMissing ?? {}) };
      return new Response(
        JSON.stringify({ results: [{ id: patch?.id, operation: "update", document }] }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    }

    if (url === "https://api.resend.com/emails") {
      const body = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
      resend.push({ body, headers: new Headers(init?.headers) });
      const to = (body.to as string[] | undefined)?.[0] ?? "";
      if (options.failTo?.includes(to)) {
        return new Response(JSON.stringify({ message: "Rejected" }), { status: 422 });
      }
      return new Response(JSON.stringify({ id: `msg-${resend.length}` }), { status: 200 });
    }

    throw new Error(`Unexpected fetch: ${url}`);
  }) as typeof fetch;

  return { fetchImpl, calls, mutations, resend };
}

const SANITY: SanitySendConfiguration = {
  projectId: "project",
  dataset: "production",
  apiVersion: "2026-12-01",
  writeToken: "write-token",
};

function dependencies(
  fetchImpl: typeof fetch,
  store: SubscriberStore,
  overrides: Partial<SendEditionDependencies> = {},
): SendEditionDependencies {
  return {
    sanity: SANITY,
    store,
    email: createResendProvider(
      { apiKey: "re_test", from: "Post-Cronos <newsletter@test.com>" },
      fetchImpl,
    ),
    origin: "https://post-cronos.test",
    tokenSecret: "token-secret",
    fetchImpl,
    now: NOW,
    ...overrides,
  };
}

async function callRoute(fetchImpl: typeof fetch, payload: unknown): Promise<Response> {
  vi.stubEnv("NEXT_PUBLIC_SANITY_PROJECT_ID", "project");
  vi.stubEnv("NEXT_PUBLIC_SANITY_DATASET", "production");
  vi.stubEnv("NEXT_PUBLIC_SANITY_API_VERSION", "2026-12-01");
  vi.stubEnv("SANITY_API_WRITE_TOKEN", "write-token");
  vi.stubEnv("RESEND_API_KEY", "re_test");
  vi.stubEnv("NEWSLETTER_FROM_EMAIL", "Post-Cronos <newsletter@test.com>");
  vi.stubEnv("NEWSLETTER_TOKEN_SECRET", "token-secret");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://post-cronos.test");
  vi.stubEnv("SUPABASE_URL", "https://project.supabase.co");
  vi.stubEnv("SUPABASE_SECRET_KEY", "service-secret");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
  vi.stubGlobal("fetch", fetchImpl);
  return POST(
    new Request("https://post-cronos.test/api/newsletter/send", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    }),
  );
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("newsletter edition send", () => {
  it("answers 503 not_configured when required configuration is missing", async () => {
    vi.stubEnv("NEXT_PUBLIC_SANITY_PROJECT_ID", "");
    vi.stubEnv("NEXT_PUBLIC_SANITY_DATASET", "");
    vi.stubEnv("SANITY_API_WRITE_TOKEN", "");
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("NEWSLETTER_FROM_EMAIL", "");
    vi.stubEnv("SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_SECRET_KEY", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    vi.stubEnv("SUBSCRIBER_STORE_PATH", "");
    const response = await POST(
      new Request("https://post-cronos.test/api/newsletter/send", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug: "edicion-prueba" }),
      }),
    );
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ ok: false, error: "not_configured" });

    const harness = createFetchHarness();
    const result = await sendEdition(
      { slug: "edicion-prueba" },
      dependencies(harness.fetchImpl, new StubStore(["a@test.com"]), {
        sanity: null,
        store: null,
        email: null,
      }),
    );
    expect(result).toEqual({ status: "not_configured" });
    expect(harness.calls).toHaveLength(0);
    expect(harness.resend).toHaveLength(0);
  });

  it("refuses an edition without sendRequestedAt with 409 not_authorized and sends nothing", async () => {
    const harness = createFetchHarness({
      edition: () => ({ ...BASE_EDITION, sendRequestedAt: null }),
    });
    const store = new StubStore(["a@test.com"]);

    const result = await sendEdition({ slug: "edicion-prueba" }, dependencies(harness.fetchImpl, store));
    expect(result).toEqual({ status: "not_authorized" });
    expect(harness.mutations).toHaveLength(0);
    expect(harness.resend).toHaveLength(0);
    expect(store.listCalls).toBe(0);

    const response = await callRoute(harness.fetchImpl, { slug: "edicion-prueba" });
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ ok: false, error: "not_authorized" });
    expect(harness.mutations).toHaveLength(0);
    expect(harness.resend).toHaveLength(0);
  });

  it("refuses an already sent edition with 409 already_sent and sends nothing", async () => {
    const harness = createFetchHarness({
      edition: () => ({ ...BASE_EDITION, sentAt: "2026-05-01T12:00:00.000Z" }),
    });
    const store = new StubStore(["a@test.com"]);

    const result = await sendEdition({ slug: "edicion-prueba" }, dependencies(harness.fetchImpl, store));
    expect(result).toEqual({ status: "already_sent" });
    expect(harness.mutations).toHaveLength(0);
    expect(harness.resend).toHaveLength(0);
    expect(store.listCalls).toBe(0);

    const response = await callRoute(harness.fetchImpl, { slug: "edicion-prueba" });
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ ok: false, error: "already_sent" });
    expect(harness.mutations).toHaveLength(0);
    expect(harness.resend).toHaveLength(0);
  });

  it("sends to every confirmed subscriber, claims sentAt atomically and reports sent === recipients", async () => {
    const harness = createFetchHarness();
    const store = new StubStore(["a@test.com", "b@test.com"]);

    const result = await sendEdition({ slug: "edicion-prueba" }, dependencies(harness.fetchImpl, store));
    expect(result).toEqual({ status: "sent", sent: 2, failed: 0 });

    expect(harness.mutations).toHaveLength(1);
    const mutation = harness.mutations[0]!.body as {
      mutations: { patch: { id: string; ifRevisionID: string; setIfMissing: { sentAt: string } } }[];
    };
    expect(mutation.mutations[0]!.patch).toEqual({
      id: BASE_EDITION._id,
      ifRevisionID: BASE_EDITION._rev,
      setIfMissing: { sentAt: NOW.toISOString() },
    });

    expect(harness.resend).toHaveLength(2);
    const recipients = harness.resend.map((entry) => (entry.body.to as string[])[0]);
    expect(recipients.sort()).toEqual(["a@test.com", "b@test.com"]);
    const keys = new Set<string>();
    for (const entry of harness.resend) {
      const to = (entry.body.to as string[])[0]!;
      expect(entry.body.subject).toBe(BASE_EDITION.title);
      expect(String(entry.body.html)).toContain("Párrafo de prueba");
      expect(String(entry.body.text)).toContain("Elemento de lista");
      expect(String(entry.body.html)).toContain("Ir a la web");
      expect(String(entry.body.html)).toContain('href="https://post-cronos.test/"');
      expect(String(entry.body.html)).not.toContain("/newsletter/edicion-prueba");
      expect(String(entry.body.text)).toContain("Ir a la web: https://post-cronos.test/");
      expect(String(entry.body.text)).not.toContain("/newsletter/edicion-prueba");
      expect(String(entry.body.text)).toContain(
        "https://post-cronos.test/api/newsletter/unsubscribe?token=",
      );
      const headers = entry.body.headers as Record<string, string> | undefined;
      expect(headers?.["List-Unsubscribe"]).toMatch(
        /^<https:\/\/post-cronos\.test\/api\/newsletter\/unsubscribe\?token=.+>$/,
      );
      expect(headers?.["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");
      const expectedKey = createHash("sha256")
        .update(`edition-send:edicion-prueba:${to}`)
        .digest("hex");
      expect(entry.headers.get("idempotency-key")).toBe(expectedKey);
      keys.add(entry.headers.get("idempotency-key")!);
    }
    expect(keys.size).toBe(2);
  });

  it("keeps sentAt claimed on a mid-way failure, reports counts and sends exactly once to the rest", async () => {
    const harness = createFetchHarness({ failTo: ["b@test.com"] });
    const store = new StubStore(["a@test.com", "b@test.com", "c@test.com"]);

    const result = await sendEdition({ slug: "edicion-prueba" }, dependencies(harness.fetchImpl, store));
    expect(result).toEqual({ status: "send_failed", sent: 2, failed: 1 });

    expect(harness.mutations).toHaveLength(1);
    const mutation = harness.mutations[0]!.body as {
      mutations: { patch: { setIfMissing: { sentAt: string } } }[];
    };
    expect(mutation.mutations[0]!.patch.setIfMissing.sentAt).toBe(NOW.toISOString());

    expect(harness.resend).toHaveLength(3);
    const recipients = harness.resend.map((entry) => (entry.body.to as string[])[0]!);
    expect(recipients.filter((to) => to === "a@test.com")).toHaveLength(1);
    expect(recipients.filter((to) => to === "b@test.com")).toHaveLength(1);
    expect(recipients.filter((to) => to === "c@test.com")).toHaveLength(1);
  });

  it("re-reads once on a revision conflict and stops if the edition was claimed meanwhile", async () => {
    let reads = 0;
    const harness = createFetchHarness({
      edition: () => {
        reads += 1;
        if (reads === 1) return BASE_EDITION;
        return { ...BASE_EDITION, _rev: "rev-2", sentAt: "2026-05-02T11:59:59.000Z" };
      },
      mutate: () => new Response(JSON.stringify({ error: { type: "documentRevisionIdMismatch" } }), { status: 409 }),
    });
    const store = new StubStore(["a@test.com"]);

    const result = await sendEdition({ slug: "edicion-prueba" }, dependencies(harness.fetchImpl, store));
    expect(result).toEqual({ status: "already_sent" });
    expect(harness.mutations).toHaveLength(1);
    expect(harness.resend).toHaveLength(0);
    expect(store.listCalls).toBe(0);
  });

  it("maps a newsletterGallery node and renders the gallery images into the email", async () => {
    const harness = createFetchHarness({
      edition: () => ({
        ...BASE_EDITION,
        body: [
          { _type: "block", style: "normal", children: [{ text: "Antes de la galería" }] },
          {
            _type: "newsletterGallery",
            columns: "3",
            images: [
              {
                src: "https://cdn.sanity.io/images/project/production/g1.jpg",
                width: 1200,
                height: 800,
                alt: "Foto uno",
                caption: "Pie uno",
                credit: "Fotografía: Escuadrona",
              },
              {
                src: "https://cdn.sanity.io/images/project/production/g2.jpg",
                width: 800,
                height: 1200,
                alt: "Foto dos",
                caption: "  ",
                credit: "Fotografía: Escuadrona",
              },
              {
                src: "https://cdn.sanity.io/images/project/production/g3.jpg",
                width: 1600,
                height: 900,
                alt: "Foto tres",
                credit: "Archivo",
              },
            ],
          },
        ],
      }),
    });
    const store = new StubStore(["a@test.com"]);

    const result = await sendEdition({ slug: "edicion-prueba" }, dependencies(harness.fetchImpl, store));
    expect(result).toEqual({ status: "sent", sent: 1, failed: 0 });
    expect(harness.resend).toHaveLength(1);
    const html = String(harness.resend[0]!.body.html);
    const text = String(harness.resend[0]!.body.text);

    expect(html).toContain('role="presentation"');
    expect(html).toContain('src="https://cdn.sanity.io/images/project/production/g1.jpg"');
    expect(html).toContain('src="https://cdn.sanity.io/images/project/production/g2.jpg"');
    expect(html).toContain('src="https://cdn.sanity.io/images/project/production/g3.jpg"');
    expect(html).toContain('alt="Foto uno"');
    expect(html).toContain('alt="Foto dos"');
    expect(html).toContain('alt="Foto tres"');
    expect(html).toContain("Pie uno · Fotografía: Escuadrona · Archivo");
    expect(html).not.toContain("  ·");
    expect(text).toContain("[Galería: Foto uno · Foto dos · Foto tres]");
    expect(text).toContain("Pie uno · Fotografía: Escuadrona · Archivo");
  });
});
