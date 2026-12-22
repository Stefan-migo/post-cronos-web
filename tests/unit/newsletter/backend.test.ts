import { afterEach, describe, expect, it, vi } from "vitest";
import { signToken, verifyToken } from "@/lib/newsletter/tokens";
import { renderBlocksToText, renderNewsletterHtml } from "@/lib/newsletter/render";
import { requestSubscription, confirmSubscription, unsubscribeWithToken } from "@/lib/newsletter/subscribe";
import { fixtureNewsletters } from "@/content/seeds/fixtures";
import { isPubliclyReadable } from "@/content/newsletter-release";
import type { SubscriberRecord, SubscriberStore } from "@/lib/newsletter/store";
import type { EmailProvider, OutboundEmail } from "@/lib/newsletter/resend";

const now = new Date("2027-06-10T00:00:00Z");
const secret = "test-secret";
const CONSENT_TEXT =
  "Quiero recibir el newsletter de Post-Cronos y acepto la política de privacidad. Puedo darme de baja en cualquier momento.";

class FakeStore implements SubscriberStore {
  records = new Map<string, SubscriberRecord>();
  calls = 0;
  putCalls = 0;
  claimCalls = 0;
  failGet = false;
  failClaim = false;

  async get(email: string) {
    this.calls++;
    if (this.failGet) throw new Error("store get failed");
    return this.records.get(email) ?? null;
  }

  async put(record: SubscriberRecord) {
    this.calls++;
    this.putCalls++;
    this.records.set(record.email, record);
  }

  async claim(record: SubscriberRecord) {
    this.calls++;
    this.claimCalls++;
    if (this.failClaim) throw new Error("store claim failed");
    const existing = this.records.get(record.email);
    if (existing && existing.status !== "pending" && existing.status !== "unsubscribed") return null;
    this.records.set(record.email, record);
    return record;
  }

  async markWelcomeSent(email: string, requestedAt: string, sentAt: string) {
    this.calls++;
    const existing = this.records.get(email);
    if (existing && existing.requestedAt === requestedAt) {
      this.records.set(email, { ...existing, welcomeSentAt: sentAt });
    }
  }

  async listConfirmed() {
    this.calls++;
    return [...this.records.values()]
      .filter((record) => record.status === "confirmed")
      .map((record) => ({ email: record.email }));
  }
}

class FakeEmail implements EmailProvider {
  name = "fake";
  messages: OutboundEmail[] = [];
  failNext = false;

  async send(message: OutboundEmail) {
    this.messages.push(message);
    if (this.failNext) {
      this.failNext = false;
      throw new Error("email provider failed");
    }
    return { id: "ok" };
  }
}

const deps = (store: SubscriberStore | null, email: EmailProvider | null) => ({
  store,
  email,
  now,
  origin: "https://post-cronos.test",
  tokenSecret: secret,
});

const welcomeKey = (email: string, requestedAt: string) =>
  `post-cronos:welcome:${email}:${requestedAt}`;

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("newsletter backend", () => {
  it("tokens round-trip and reject tampering, wrong secrets and expiry", () => {
    const token = signToken("a@b.com", "confirm", secret, now);
    expect(verifyToken(token, secret, now)).toMatchObject({ ok: true, email: "a@b.com", purpose: "confirm" });
    expect(verifyToken(`${token}x`, secret, now).ok).toBe(false);
    expect(verifyToken(token, "wrong", now).ok).toBe(false);
    expect(verifyToken(token, secret, new Date(now.getTime() + 8 * 86400000))).toMatchObject({
      ok: false,
      reason: "expired",
    });
  });

  it("renders all block types and escapes text and HTML", () => {
    const blocks = [
      { kind: "paragraph" as const, text: '<script>&"' },
      { kind: "heading" as const, text: '<script>&"' },
      { kind: "quote" as const, text: '<script>&"' },
      { kind: "list" as const, items: ['<script>&"'] },
    ];
    expect(renderBlocksToText(blocks)).toContain("<script>");
    const edition = {
      ...fixtureNewsletters[0]!,
      content: { ...fixtureNewsletters[0]!.content, title: '<script>&"', body: blocks },
    };
    const html = renderNewsletterHtml({ edition, origin: "https://site.test", unsubscribeUrl: "https://site.test/out?x=1&y=2" });
    expect(html).toContain("&lt;script&gt;&amp;&quot;");
    expect(html).not.toContain("<script>");
    for (const kind of ["paragraph", "heading", "quote", "list"]) {
      expect(renderBlocksToText(blocks)).toContain(kind === "list" ? "<script>" : "<script>");
    }
  });

  it("keeps unreleased editions private", () => {
    expect(isPubliclyReadable(fixtureNewsletters.find((x) => x.slug === "edicion-03-anticipada")!, now)).toBe(false);
    expect(isPubliclyReadable(fixtureNewsletters.find((x) => x.slug === "edicion-02-muestra")!, now)).toBe(true);
  });

  it("missing configuration causes no writes", async () => {
    const store = new FakeStore();
    expect(await requestSubscription({ email: "a@b.com", consent: true }, deps(null, null))).toMatchObject({
      status: "not_configured",
    });
    expect(store.calls).toBe(0);
  });

  it("valid new signup stores one active record with current consent and sends one welcome only", async () => {
    const store = new FakeStore();
    const mail = new FakeEmail();
    const out = await requestSubscription(
      { email: "A@B.com", consent: true, source: "landing" },
      deps(store, mail),
    );

    expect(out).toEqual({ status: "subscribed" });
    expect(store.records.get("a@b.com")).toEqual({
      email: "a@b.com",
      status: "confirmed",
      consentText: CONSENT_TEXT,
      consentVersion: "2026-01",
      requestedAt: now.toISOString(),
      confirmedAt: now.toISOString(),
      welcomeSentAt: now.toISOString(),
      source: "landing",
    });
    expect(mail.messages).toHaveLength(1);
    expect(mail.messages[0]!.subject).toBe("Ya sos parte de Post-Cronos");
    expect(mail.messages[0]!.idempotencyKey).toBe(welcomeKey("a@b.com", now.toISOString()));
    expect(store.records.get("a@b.com")!.status).not.toBe("pending");
  });

  it("rejects invalid email or missing consent without writing or sending", async () => {
    const store = new FakeStore();
    const mail = new FakeEmail();
    expect(await requestSubscription({ email: "nope", consent: true }, deps(store, mail))).toEqual({
      status: "invalid",
      errors: { email: "Ingresá un correo válido." },
    });
    expect(await requestSubscription({ email: "a@b.com", consent: false }, deps(store, mail))).toEqual({
      status: "invalid",
      errors: { consent: "Necesitamos tu consentimiento explícito." },
    });
    expect(store.calls).toBe(0);
    expect(mail.messages).toHaveLength(0);
  });

  it("returns neutral success without writes or email for an already active address", async () => {
    const store = new FakeStore();
    const mail = new FakeEmail();
    const active: SubscriberRecord = {
      email: "a@b.com",
      status: "confirmed",
      consentText: CONSENT_TEXT,
      consentVersion: "2026-01",
      requestedAt: "2027-01-01T00:00:00.000Z",
      confirmedAt: "2027-01-01T00:00:00.000Z",
      welcomeSentAt: "2027-01-01T00:00:00.000Z",
      source: "website",
    };
    store.records.set("a@b.com", active);

    expect(await requestSubscription({ email: "a@b.com", consent: true }, deps(store, mail))).toEqual({
      status: "subscribed",
    });
    expect(store.records.get("a@b.com")).toEqual(active);
    expect(store.putCalls).toBe(0);
    expect(store.claimCalls).toBe(0);
    expect(mail.messages).toHaveLength(0);
  });

  it("keeps one claim and one welcome under concurrent duplicate submissions", async () => {
    const store = new FakeStore();
    const mail = new FakeEmail();
    const [first, second] = await Promise.all([
      requestSubscription({ email: "a@b.com", consent: true }, deps(store, mail)),
      requestSubscription({ email: "a@b.com", consent: true }, deps(store, mail)),
    ]);

    expect(first).toEqual({ status: "subscribed" });
    expect(second).toEqual({ status: "subscribed" });
    expect([...store.records.values()]).toHaveLength(1);
    expect(store.records.get("a@b.com")!.status).toBe("confirmed");
    expect(mail.messages).toHaveLength(1);
    expect(mail.messages[0]!.subject).toBe("Ya sos parte de Post-Cronos");
  });

  it("reactivates an unsubscribed address with a fresh explicit request and one welcome", async () => {
    const store = new FakeStore();
    const mail = new FakeEmail();
    store.records.set("a@b.com", {
      email: "a@b.com",
      status: "unsubscribed",
      consentText: "old consent",
      consentVersion: "2025-01",
      requestedAt: "2026-01-01T00:00:00.000Z",
      confirmedAt: "2026-01-01T00:00:00.000Z",
      unsubscribedAt: "2026-02-01T00:00:00.000Z",
      welcomeSentAt: "2026-01-01T00:00:00.000Z",
      source: "old",
    });

    expect(
      await requestSubscription({ email: "a@b.com", consent: true, source: "newsletter-page" }, deps(store, mail)),
    ).toEqual({ status: "subscribed" });
    expect(store.records.get("a@b.com")).toEqual({
      email: "a@b.com",
      status: "confirmed",
      consentText: CONSENT_TEXT,
      consentVersion: "2026-01",
      requestedAt: now.toISOString(),
      confirmedAt: now.toISOString(),
      welcomeSentAt: now.toISOString(),
      source: "newsletter-page",
    });
    expect(mail.messages).toHaveLength(1);
    expect(mail.messages[0]!.idempotencyKey).toBe(welcomeKey("a@b.com", now.toISOString()));
  });

  it("activates a historical pending address only on an explicit new request, never in bulk", async () => {
    const store = new FakeStore();
    const mail = new FakeEmail();
    const pending: SubscriberRecord = {
      email: "old@b.com",
      status: "pending",
      consentText: "old consent",
      consentVersion: "2025-01",
      requestedAt: "2026-01-01T00:00:00.000Z",
      source: "old",
    };
    store.records.set("old@b.com", pending);
    store.records.set("other@b.com", { ...pending, email: "other@b.com" });

    expect(await requestSubscription({ email: "old@b.com", consent: true }, deps(store, mail))).toEqual({
      status: "subscribed",
    });
    expect(store.records.get("old@b.com")).toMatchObject({
      status: "confirmed",
      requestedAt: now.toISOString(),
      confirmedAt: now.toISOString(),
      consentText: CONSENT_TEXT,
      consentVersion: "2026-01",
    });
    expect(store.records.get("other@b.com")).toEqual({ ...pending, email: "other@b.com" });
    expect(mail.messages).toHaveLength(1);
    expect(mail.messages[0]!.subject).toBe("Ya sos parte de Post-Cronos");
  });

  it("never reactivates or emails bounced or complained suppressions", async () => {
    for (const status of ["bounced", "complained"] as const) {
      const store = new FakeStore();
      const mail = new FakeEmail();
      const suppressed: SubscriberRecord = {
        email: `${status}@b.com`,
        status,
        consentText: "old",
        consentVersion: "2025-01",
        requestedAt: "2026-01-01T00:00:00.000Z",
        source: "old",
      };
      store.records.set(suppressed.email, suppressed);

      expect(await requestSubscription({ email: suppressed.email, consent: true }, deps(store, mail))).toEqual({
        status: "subscribed",
      });
      expect(store.records.get(suppressed.email)).toEqual(suppressed);
      expect(store.putCalls).toBe(0);
      expect(store.claimCalls).toBe(0);
      expect(mail.messages).toHaveLength(0);
    }
  });

  it("historical confirmation token still confirms a pending record without activating others", async () => {
    const store = new FakeStore();
    const mail = new FakeEmail();
    const pending: SubscriberRecord = {
      email: "old@b.com",
      status: "pending",
      consentText: "old",
      consentVersion: "2025-01",
      requestedAt: "2026-01-01T00:00:00.000Z",
      source: "old",
    };
    store.records.set("old@b.com", pending);
    store.records.set("other@b.com", { ...pending, email: "other@b.com" });
    const token = signToken("old@b.com", "confirm", secret, now);

    expect(await confirmSubscription({ token }, deps(store, mail))).toBe("confirmed");
    expect(store.records.get("old@b.com")).toMatchObject({
      status: "confirmed",
      confirmedAt: now.toISOString(),
      welcomeSentAt: now.toISOString(),
    });
    expect(store.records.get("other@b.com")).toEqual({ ...pending, email: "other@b.com" });
    expect(mail.messages).toHaveLength(1);
    expect(mail.messages[0]!.subject).toBe("Ya sos parte de Post-Cronos");
    expect(mail.messages[0]!.idempotencyKey).toBe("post-cronos:welcome:old@b.com:confirmed");

    expect(await confirmSubscription({ token }, deps(store, mail))).toBe("already_confirmed");
    expect(mail.messages).toHaveLength(1);
  });

  it("reports storage failures without sending or claiming success", async () => {
    const store = new FakeStore();
    const mail = new FakeEmail();
    store.failClaim = true;
    expect(await requestSubscription({ email: "a@b.com", consent: true }, deps(store, mail))).toEqual({
      status: "store_failed",
      message: "No pudimos procesar la solicitud.",
    });
    expect(mail.messages).toHaveLength(0);
    expect(store.records.size).toBe(0);

    const getFailStore = new FakeStore();
    getFailStore.failGet = true;
    expect(await requestSubscription({ email: "a@b.com", consent: true }, deps(getFailStore, mail))).toEqual({
      status: "store_failed",
      message: "No pudimos procesar la solicitud.",
    });
    expect(mail.messages).toHaveLength(0);
  });

  it("keeps the stored subscription and resends the same welcome key after a failed welcome", async () => {
    const store = new FakeStore();
    const mail = new FakeEmail();
    mail.failNext = true;

    expect(await requestSubscription({ email: "a@b.com", consent: true }, deps(store, mail))).toEqual({
      status: "subscribed",
      welcome: "failed",
    });
    expect(store.records.get("a@b.com")).toMatchObject({
      status: "confirmed",
      requestedAt: now.toISOString(),
    });
    expect(store.records.get("a@b.com")!.welcomeSentAt).toBeUndefined();
    expect(mail.messages).toHaveLength(1);

    expect(await requestSubscription({ email: "a@b.com", consent: true }, deps(store, mail))).toEqual({
      status: "subscribed",
    });
    expect(store.records.get("a@b.com")!.welcomeSentAt).toBe(now.toISOString());
    expect(mail.messages).toHaveLength(2);
    expect(mail.messages[0]!.subject).toBe("Ya sos parte de Post-Cronos");
    expect(mail.messages[1]!.subject).toBe("Ya sos parte de Post-Cronos");
    expect(mail.messages[0]!.idempotencyKey).toBe(mail.messages[1]!.idempotencyKey);
    expect(mail.messages[1]!.idempotencyKey).toBe(welcomeKey("a@b.com", now.toISOString()));

    expect(await requestSubscription({ email: "a@b.com", consent: true }, deps(store, mail))).toEqual({
      status: "subscribed",
    });
    expect(mail.messages).toHaveLength(2);
  });

  it("confirmation and unsubscribe are idempotent", async () => {
    const store = new FakeStore();
    const mail = new FakeEmail();
    store.records.set("a@b.com", {
      email: "a@b.com",
      status: "pending",
      consentText: "yes",
      consentVersion: "1",
      requestedAt: now.toISOString(),
      source: "test",
    });
    const token = signToken("a@b.com", "confirm", secret, now);
    expect(await confirmSubscription({ token }, deps(store, mail))).toBe("confirmed");
    expect(await confirmSubscription({ token }, deps(store, mail))).toBe("already_confirmed");
    const unsub = signToken("a@b.com", "unsubscribe", secret, now);
    expect(await unsubscribeWithToken({ token: unsub }, deps(store, mail))).toBe("unsubscribed");
    expect(await unsubscribeWithToken({ token: unsub }, deps(store, mail))).toBe("already_unsubscribed");
  });
});

describe("POST /api/newsletter/subscribe", () => {
  function setupEnv(fetchImpl: typeof fetch) {
    vi.stubEnv("NEWSLETTER_TOKEN_SECRET", secret);
    vi.stubEnv("SUPABASE_URL", "https://project.supabase.co");
    vi.stubEnv("SUPABASE_SECRET_KEY", "service-secret");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("NEWSLETTER_FROM_EMAIL", "Post-Cronos <newsletter@test.com>");
    vi.stubEnv("SUBSCRIBER_STORE_PATH", "");
    vi.stubGlobal("fetch", fetchImpl);
  }

  async function postSubscribe(body: unknown, ip: string) {
    const { POST } = await import("@/app/(site)/api/newsletter/subscribe/route");
    return POST(
      new Request("https://post-cronos.test/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": ip },
        body: typeof body === "string" ? body : JSON.stringify(body),
      }),
    );
  }

  it("maps a new subscription to 200 subscribed with one welcome", async () => {
    const calls: { url: string; init?: RequestInit }[] = [];
    const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, init });
      if (url.includes("/rest/v1/newsletter_subscribers") && init?.method === "GET") {
        return Response.json([]);
      }
      if (url.includes("/rest/v1/newsletter_subscribers") && init?.method === "POST") {
        return Response.json([{ email: "a@b.com", status: "confirmed" }], { status: 201 });
      }
      if (url.includes("/rest/v1/newsletter_subscribers") && init?.method === "PATCH") {
        return new Response(null, { status: 204 });
      }
      if (url.includes("api.resend.com/emails")) return Response.json({ id: "em_1" });
      throw new Error(`Unexpected fetch: ${url}`);
    }) as typeof fetch;
    setupEnv(fetchImpl);

    const response = await postSubscribe({ email: "a@b.com", consent: true, source: "landing" }, "10.0.0.11");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "subscribed" });
    const resendCalls = calls.filter((call) => call.url.includes("api.resend.com"));
    expect(resendCalls).toHaveLength(1);
    expect(JSON.parse(String(resendCalls[0]!.init?.body))).toMatchObject({ subject: "Ya sos parte de Post-Cronos" });
    expect(new Headers(resendCalls[0]!.init?.headers).get("idempotency-key")).toMatch(
      /^post-cronos:welcome:a@b\.com:/,
    );
  });

  it("keeps invalid JSON and invalid input as 400", async () => {
    const invalidJson = await postSubscribe("{", "10.0.0.12");
    expect(invalidJson.status).toBe(400);
    expect(await invalidJson.json()).toEqual({
      status: "invalid",
      errors: { email: "Solicitud JSON inválida." },
    });

    const missingConsent = await postSubscribe({ email: "a@b.com", consent: false }, "10.0.0.13");
    expect(missingConsent.status).toBe(400);
    expect(await missingConsent.json()).toEqual({
      status: "invalid",
      errors: { consent: "Necesitamos tu consentimiento explícito." },
    });
  });

  it("maps not configured to 503 and storage failure to 500 without sending", async () => {
    const response = await postSubscribe({ email: "a@b.com", consent: true }, "10.0.0.14");
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ status: "not_configured" });

    const resendCalls: string[] = [];
    const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("api.resend.com")) resendCalls.push(url);
      if (url.includes("/rest/v1/newsletter_subscribers") && init?.method === "GET") {
        return Response.json([]);
      }
      return new Response("private detail", { status: 503 });
    }) as typeof fetch;
    setupEnv(fetchImpl);

    const failed = await postSubscribe({ email: "a@b.com", consent: true }, "10.0.0.15");
    expect(failed.status).toBe(500);
    expect(await failed.json()).toEqual({
      status: "error",
      message: "No pudimos procesar la solicitud.",
    });
    expect(resendCalls).toHaveLength(0);
  });
});
