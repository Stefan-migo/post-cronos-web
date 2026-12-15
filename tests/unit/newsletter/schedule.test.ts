import { afterEach, describe, expect, it, vi } from "vitest";
import { createResendProvider } from "@/lib/newsletter/resend";
import { runScheduledNewsletters, type ScheduleDependencies } from "@/lib/newsletter/schedule";
import { GET } from "@/app/(site)/api/cron/newsletter/route";
import type { SubscriberStore } from "@/lib/newsletter/store";

const NOW = new Date("2026-05-02T12:00:00.000Z");

const EDITION = {
  _id: "ed-1",
  _rev: "rev-pub-1",
  title: "Edición programada",
  excerpt: "Resumen de la edición.",
  slug: "edicion-programada",
  releasedAt: "2026-05-04T12:00:00.000Z",
  sentAt: null as string | null,
  sendRequestedAt: "2026-05-01T10:00:00.000Z",
  coverUrl: null,
  coverAlt: null,
  seoTitle: "Edición programada",
  seoDescription: "Resumen de la edición.",
  body: [{ _type: "block", style: "normal", children: [{ text: "Cuerpo de la edición" }] }],
};

const DRAFT = {
  _id: "drafts.ed-1",
  _rev: "rev-draft-1",
  title: EDITION.title,
  slug: EDITION.slug,
  excerpt: EDITION.excerpt,
  releasedAt: EDITION.releasedAt,
  seoTitle: EDITION.seoTitle,
  seoDescription: EDITION.seoDescription,
  hasCover: false,
  body: [{ _type: "block" }],
};

interface HarnessOptions {
  drafts?: unknown[];
  published?: unknown[];
  edition?: Record<string, unknown>;
  publishStatus?: number;
  releasedPatchStatus?: number;
  subscribers?: string[];
  publishedStates?: { _id: string; sentAt?: string | null }[];
}

function createHarness(options: HarnessOptions = {}) {
  const actions: unknown[] = [];
  const releasedPatches: unknown[] = [];
  const claims: unknown[] = [];
  const resend: Record<string, unknown>[] = [];

  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    const bodyText = typeof init?.body === "string" ? init.body : "";

    if (url.includes("/data/query/")) {
      const query = new URL(url).searchParams.get("query") ?? "";
      if (query.includes("_id in $ids")) {
        return Response.json({ result: options.publishedStates ?? [] });
      }
      if (query.includes('_id in path("drafts.**") && _type == "newsletterEdition"')) {
        return Response.json({ result: options.drafts ?? [] });
      }
      if (query.includes('!(_id in path("drafts.**"))')) {
        return Response.json({ result: options.published ?? [] });
      }
      return Response.json({ result: options.edition ?? EDITION });
    }

    if (url.includes("/data/actions/")) {
      actions.push(JSON.parse(bodyText));
      const status = options.publishStatus ?? 200;
      return new Response(
        JSON.stringify(status === 200 ? { transactionId: "tx-1" } : { error: { description: "conflict" } }),
        { status, headers: { "content-type": "application/json" } },
      );
    }

    if (url.includes("/data/mutate/")) {
      const payload = JSON.parse(bodyText) as {
        mutations?: {
          patch?: { id?: string; setIfMissing?: Record<string, unknown>; set?: Record<string, unknown> };
        }[];
      };
      const patch = payload.mutations?.[0]?.patch;
      if (patch?.set && "releasedAt" in patch.set) {
        releasedPatches.push(payload);
        const status = options.releasedPatchStatus ?? 200;
        return new Response(
          JSON.stringify(status === 200 ? { results: [] } : { error: { description: "failed" } }),
          { status, headers: { "content-type": "application/json" } },
        );
      }
      claims.push(payload);
      const document = { ...(options.edition ?? EDITION), ...(patch?.setIfMissing ?? {}) };
      return Response.json({ results: [{ id: patch?.id, operation: "update", document }] });
    }

    if (url === "https://api.resend.com/emails") {
      resend.push(JSON.parse(bodyText) as Record<string, unknown>);
      return new Response(JSON.stringify({ id: `msg-${resend.length}` }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }

    if (url.includes("/rest/v1/newsletter_subscribers")) {
      return Response.json((options.subscribers ?? ["a@test.com"]).map((email) => ({ email })));
    }

    throw new Error(`Unexpected fetch: ${url}`);
  }) as typeof fetch;

  return { fetchImpl, actions, releasedPatches, claims, resend };
}

function storeWith(emails: string[]): SubscriberStore {
  return {
    async get() {
      return null;
    },
    async put() {},
    async listConfirmed() {
      return emails.map((email) => ({ email }));
    },
  };
}

function libDeps(
  fetchImpl: typeof fetch,
  overrides: Partial<ScheduleDependencies> = {},
): ScheduleDependencies {
  return {
    sanity: {
      projectId: "project",
      dataset: "production",
      apiVersion: "2026-12-01",
      writeToken: "write-token",
    },
    store: storeWith(["a@test.com"]),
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

function stubRouteEnv(fetchImpl: typeof fetch) {
  vi.stubEnv("CRON_SECRET", "cron-secret");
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
  vi.stubEnv("SUBSCRIBER_STORE_PATH", "");
  vi.stubGlobal("fetch", fetchImpl);
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("scheduled newsletter editions", () => {
  it("returns not_configured without calling the network when dependencies are missing", async () => {
    const harness = createHarness();
    const result = await runScheduledNewsletters(libDeps(harness.fetchImpl, { sanity: null }));
    expect(result).toEqual({ status: "not_configured", published: 0, sent: 0, failed: 0, errors: [] });
  });

  it("publishes a due draft and then sends the edition to confirmed subscribers", async () => {
    const harness = createHarness({ drafts: [DRAFT], published: [EDITION] });
    const result = await runScheduledNewsletters(libDeps(harness.fetchImpl, { store: storeWith(["a@test.com"]) }));
    expect(result).toEqual({ status: "ok", published: 1, sent: 1, failed: 0, errors: [] });
    expect(harness.actions).toEqual([
      {
        actions: [
          {
            actionType: "sanity.action.document.publish",
            draftId: "drafts.ed-1",
            publishedId: "ed-1",
            ifDraftRevisionId: "rev-draft-1",
          },
        ],
      },
    ]);
    expect(harness.releasedPatches).toHaveLength(0);
    expect(harness.resend).toHaveLength(1);
    expect(harness.resend[0]!.subject).toBe(EDITION.title);
    expect(harness.resend[0]!.to).toEqual(["a@test.com"]);
  });

  it("refuses to publish an incomplete draft and reports it without sending", async () => {
    const harness = createHarness({ drafts: [{ ...DRAFT, title: "" }], published: [] });
    const result = await runScheduledNewsletters(libDeps(harness.fetchImpl));
    expect(result.status).toBe("partial");
    expect(result.published).toBe(0);
    expect(result.sent).toBe(0);
    expect(result.errors).toEqual([{ id: "drafts.ed-1", reason: "invalid_title" }]);
    expect(harness.actions).toHaveLength(0);
    expect(harness.resend).toHaveLength(0);
  });

  it("refuses a draft whose body violates the content schema and reports it without publishing", async () => {
    const harness = createHarness({
      drafts: [
        {
          ...DRAFT,
          body: [
            {
              _type: "newsletterGallery",
              columns: "3",
              images: [{ alt: "Una sola imagen" }],
            },
          ],
        },
      ],
      published: [],
    });
    const result = await runScheduledNewsletters(libDeps(harness.fetchImpl));
    expect(result.status).toBe("partial");
    expect(result.errors).toEqual([{ id: "drafts.ed-1", reason: "invalid_body" }]);
    expect(harness.actions).toHaveLength(0);
    expect(harness.resend).toHaveLength(0);
  });

  it("does not republish a stale due draft whose published counterpart was already sent", async () => {
    const harness = createHarness({
      drafts: [DRAFT],
      published: [],
      publishedStates: [{ _id: "ed-1", sentAt: "2026-05-02T11:00:00.000Z" }],
    });
    const result = await runScheduledNewsletters(libDeps(harness.fetchImpl));
    expect(result.status).toBe("partial");
    expect(result.published).toBe(0);
    expect(result.sent).toBe(0);
    expect(result.errors).toEqual([{ id: "drafts.ed-1", reason: "published_already_sent" }]);
    expect(harness.actions).toHaveLength(0);
    expect(harness.resend).toHaveLength(0);
  });

  it("reports a publish conflict and does not send the edition", async () => {
    const harness = createHarness({ drafts: [DRAFT], published: [], publishStatus: 409 });
    const result = await runScheduledNewsletters(libDeps(harness.fetchImpl));
    expect(result.status).toBe("partial");
    expect(result.errors).toEqual([{ id: "drafts.ed-1", reason: "publish_failed_409" }]);
    expect(harness.actions).toHaveLength(1);
    expect(harness.resend).toHaveLength(0);
  });

  it("sends an already published due edition and moves releasedAt up to the send time when it is in the past", async () => {
    const overdue = { ...EDITION, releasedAt: "2026-05-02T11:00:00.000Z" };
    const harness = createHarness({
      drafts: [],
      published: [
        {
          _id: "ed-1",
          _rev: "rev-pub-1",
          slug: EDITION.slug,
          releasedAt: overdue.releasedAt,
        },
      ],
      edition: overdue,
    });
    const result = await runScheduledNewsletters(libDeps(harness.fetchImpl));
    expect(result).toEqual({ status: "ok", published: 0, sent: 1, failed: 0, errors: [] });
    expect(harness.actions).toHaveLength(0);
    expect(harness.releasedPatches).toHaveLength(1);
    const patch = (
      harness.releasedPatches[0] as {
        mutations: { patch: { id: string; set: { releasedAt: string } } }[];
      }
    ).mutations[0]!.patch;
    expect(patch).toEqual({
      id: "ed-1",
      ifRevisionID: "rev-pub-1",
      set: { releasedAt: NOW.toISOString() },
    });
    const claim = (
      harness.claims[0] as { mutations: { patch: { setIfMissing: { sentAt: string } } }[] }
    ).mutations[0]!.patch;
    expect(claim.setIfMissing.sentAt).toBe(NOW.toISOString());
  });

  it("does not send when releasedAt cannot be normalized before sending", async () => {
    const overdue = { ...EDITION, releasedAt: "2026-05-02T11:00:00.000Z" };
    const harness = createHarness({
      drafts: [],
      published: [
        {
          _id: "ed-1",
          _rev: "rev-pub-1",
          slug: EDITION.slug,
          releasedAt: overdue.releasedAt,
        },
      ],
      edition: overdue,
      releasedPatchStatus: 500,
    });
    const result = await runScheduledNewsletters(libDeps(harness.fetchImpl));
    expect(result.status).toBe("partial");
    expect(result.sent).toBe(0);
    expect(result.errors).toEqual([{ id: "ed-1", reason: "released_at_update_failed" }]);
    expect(harness.claims).toHaveLength(0);
    expect(harness.resend).toHaveLength(0);
  });

  it("rejects a published due result missing _rev before patch or send", async () => {
    const harness = createHarness({
      drafts: [],
      published: [
        { _id: "ed-1", slug: EDITION.slug, releasedAt: "2026-05-02T11:00:00.000Z" },
      ],
    });
    const result = await runScheduledNewsletters(libDeps(harness.fetchImpl));
    expect(result.errors).toEqual([{ id: "ed-1", reason: "invalid_published_edition" }]);
    expect(harness.releasedPatches).toHaveLength(0);
    expect(harness.resend).toHaveLength(0);
  });

  it("rejects cron requests without CRON_SECRET or with a wrong bearer token", async () => {
    vi.stubEnv("CRON_SECRET", "");
    const missing = await GET(new Request("https://post-cronos.test/api/cron/newsletter"));
    expect(missing.status).toBe(503);
    expect(await missing.json()).toEqual({ ok: false, error: "not_configured" });

    vi.stubEnv("CRON_SECRET", "cron-secret");
    const none = await GET(new Request("https://post-cronos.test/api/cron/newsletter"));
    expect(none.status).toBe(401);
    const wrong = await GET(
      new Request("https://post-cronos.test/api/cron/newsletter", {
        headers: { authorization: "Bearer nope" },
      }),
    );
    expect(wrong.status).toBe(401);
    expect(await wrong.json()).toEqual({ ok: false, error: "unauthorized" });
  });

  it("runs the scheduler through GET /api/cron/newsletter with the bearer secret", async () => {
    const harness = createHarness({
      drafts: [DRAFT],
      published: [EDITION],
      subscribers: ["a@test.com", "b@test.com"],
    });
    stubRouteEnv(harness.fetchImpl);
    const response = await GET(
      new Request("https://post-cronos.test/api/cron/newsletter", {
        headers: { authorization: "Bearer cron-secret" },
      }),
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, published: 1, sent: 2, failed: 0, errors: [] });
    expect(harness.actions).toHaveLength(1);
    expect(harness.resend).toHaveLength(2);
  });
});
