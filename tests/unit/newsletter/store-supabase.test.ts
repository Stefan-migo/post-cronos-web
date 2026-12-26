import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createSupabaseSubscriberStore,
  readSupabaseConfiguration,
} from "@/lib/newsletter/store-supabase";
import { createSubscriberStore, StoreUnavailableError } from "@/lib/newsletter/store";

const url = "https://project.supabase.co";
const key = "service-secret";
const record = {
  email: "a+b@c.com", status: "pending" as const, consentText: "yes", consentVersion: "1",
  requestedAt: "2027-01-01T00:00:00.000Z", source: "newsletter",
};

describe("Supabase subscriber store", () => {
  it("requires both configuration values", () => {
    expect(readSupabaseConfiguration({ NODE_ENV: "test", SUPABASE_URL: url })).toBeNull();
    expect(readSupabaseConfiguration({ NODE_ENV: "test", SUPABASE_SERVICE_ROLE_KEY: key })).toBeNull();
    expect(readSupabaseConfiguration({ NODE_ENV: "test", SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key })).toEqual({ url, serviceRoleKey: key });
  });

  it("gets null for an empty result and maps database fields", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(new Response("[]", { status: 200 })).mockResolvedValueOnce(new Response(JSON.stringify([{
      email: record.email, status: record.status, consent_text: record.consentText, consent_version: record.consentVersion,
      requested_at: record.requestedAt, confirmed_at: null, unsubscribed_at: null, bounced_at: null,
      source: record.source, updated_at: record.requestedAt,
    }]), { status: 200 }));
    const store = createSupabaseSubscriberStore({ url, serviceRoleKey: key }, fetcher);
    expect(await store.get(record.email)).toBeNull();
    expect(await store.get(record.email)).toEqual(record);
  });

  it("pings with a single-row read so the free project does not pause", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response("[]", { status: 200 }));
    const store = createSupabaseSubscriberStore({ url, serviceRoleKey: key }, fetcher);
    await store.ping();
    const [request, init] = fetcher.mock.calls[0]!;
    const query = new URL(String(request)).searchParams;
    expect(query.get("select")).toBe("email");
    expect(query.get("limit")).toBe("1");
    expect(init?.method).toBe("GET");
  });

  it("encodes the email in the query", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response("[]", { status: 200 }));
    await createSupabaseSubscriberStore({ url, serviceRoleKey: key }, fetcher).get("a+b@c.com");
    expect(String(fetcher.mock.calls[0]![0])).toContain("email=eq.a%2Bb%40c.com");
  });

  it("upserts using email conflict resolution", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 201 }));
    await createSupabaseSubscriberStore({ url, serviceRoleKey: key }, fetcher).put(record);
    const [request, init] = fetcher.mock.calls[0]!;
    expect(String(request)).toContain("on_conflict=email");
    expect(new Headers(init?.headers).get("prefer")).toBe("resolution=merge-duplicates,return=minimal");
    expect(JSON.parse(String(init?.body))).toMatchObject({ email: record.email, consent_text: "yes", welcome_sent_at: null });
  });

  it("maps welcome_sent_at from the row", async () => {
    const sentAt = "2027-01-02T00:00:00.000Z";
    const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(new Response(JSON.stringify([{
      email: record.email, status: "confirmed", consent_text: record.consentText, consent_version: record.consentVersion,
      requested_at: record.requestedAt, confirmed_at: record.requestedAt, unsubscribed_at: null, bounced_at: null,
      welcome_sent_at: sentAt, source: record.source,
    }]), { status: 200 }));
    const store = createSupabaseSubscriberStore({ url, serviceRoleKey: key }, fetcher);
    expect(await store.get(record.email)).toMatchObject({ welcomeSentAt: sentAt });
  });

  it("claims a new subscription with ignore-duplicates and returns the claim only when the insert wins", async () => {
    const row = { email: record.email, status: "confirmed" };
    const won = vi.fn<typeof fetch>().mockResolvedValueOnce(new Response(JSON.stringify([row]), { status: 201 }));
    const store = createSupabaseSubscriberStore({ url, serviceRoleKey: key }, won);
    expect(await store.claim({ ...record, status: "confirmed" })).toEqual({ ...record, status: "confirmed" });
    const [request, init] = won.mock.calls[0]!;
    expect(String(request)).toContain("on_conflict=email");
    expect(init?.method).toBe("POST");
    expect(new Headers(init?.headers).get("prefer")).toBe("resolution=ignore-duplicates,return=representation");
    expect(JSON.parse(String(init?.body))).toMatchObject({ email: record.email, status: "confirmed", welcome_sent_at: null });

    const lostInsert = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify([]), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify([]), { status: 200 }));
    expect(await createSupabaseSubscriberStore({ url, serviceRoleKey: key }, lostInsert).claim({
      ...record, status: "confirmed",
    })).toBeNull();
  });

  it("claims reactivation with a conditional PATCH on pending or unsubscribed rows", async () => {
    const reactivated = { ...record, status: "confirmed" as const, confirmedAt: record.requestedAt };
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify([]), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify([{ email: record.email, status: "confirmed" }]), { status: 200 }));
    const store = createSupabaseSubscriberStore({ url, serviceRoleKey: key }, fetcher);
    expect(await store.claim(reactivated)).toEqual(reactivated);
    const [patchUrl, patchInit] = fetcher.mock.calls[1]!;
    const parsed = new URL(String(patchUrl));
    expect(parsed.searchParams.get("email")).toBe(`eq.${record.email}`);
    expect(parsed.searchParams.get("status")).toBe("in.(pending,unsubscribed)");
    expect(patchInit?.method).toBe("PATCH");
    expect(new Headers(patchInit?.headers).get("prefer")).toBe("return=representation");
    expect(JSON.parse(String(patchInit?.body))).toMatchObject({
      status: "confirmed", consent_text: record.consentText, consent_version: record.consentVersion,
      requested_at: record.requestedAt, confirmed_at: record.requestedAt, unsubscribed_at: null,
      bounced_at: null, welcome_sent_at: null, source: record.source,
    });
  });

  it("marks welcome_sent_at with a conditional PATCH on email and requested_at", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(new Response(null, { status: 204 }));
    const sentAt = "2027-01-02T00:00:00.000Z";
    await createSupabaseSubscriberStore({ url, serviceRoleKey: key }, fetcher).markWelcomeSent(
      record.email, record.requestedAt, sentAt,
    );
    const [patchUrl, patchInit] = fetcher.mock.calls[0]!;
    const parsed = new URL(String(patchUrl));
    expect(parsed.searchParams.get("email")).toBe(`eq.${record.email}`);
    expect(parsed.searchParams.get("requested_at")).toBe(`eq.${record.requestedAt}`);
    expect(patchInit?.method).toBe("PATCH");
    expect(new Headers(patchInit?.headers).get("prefer")).toBe("return=minimal");
    expect(JSON.parse(String(patchInit?.body))).toEqual({ welcome_sent_at: sentAt });
  });

  it("lists confirmed emails with Range pagination", async () => {
    const firstPage = Array.from({ length: 1000 }, (_, index) => ({ email: `user${index}@test.com` }));
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify(firstPage), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify([{ email: "last@test.com" }]), { status: 200 }));
    const store = createSupabaseSubscriberStore({ url, serviceRoleKey: key }, fetcher);
    const confirmed = await store.listConfirmed();
    expect(confirmed).toHaveLength(1001);
    expect(confirmed[0]).toEqual({ email: "user0@test.com" });
    expect(confirmed[1000]).toEqual({ email: "last@test.com" });
    expect(fetcher).toHaveBeenCalledTimes(2);
    const [firstUrl, firstInit] = fetcher.mock.calls[0]!;
    const [secondUrl, secondInit] = fetcher.mock.calls[1]!;
    expect(String(firstUrl)).toContain("status=eq.confirmed");
    expect(String(firstUrl)).toContain("select=email");
    expect(String(secondUrl)).toContain("status=eq.confirmed");
    expect(new Headers(firstInit?.headers).get("range")).toBe("0-999");
    expect(new Headers(secondInit?.headers).get("range")).toBe("1000-1999");
  });

  it("does not leak credentials or URL in HTTP errors", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response("private detail", { status: 503 }));
    await expect(createSupabaseSubscriberStore({ url, serviceRoleKey: key }, fetcher).get(record.email))
      .rejects.toThrow(/get.*503/i);
    try { await createSupabaseSubscriberStore({ url, serviceRoleKey: key }, fetcher).get(record.email); } catch (error) {
      expect(String(error)).not.toContain(key);
      expect(String(error)).not.toContain(url);
    }
  });
});

describe("createSubscriberStore configuration", () => {
  beforeEach(() => vi.unstubAllEnvs());
  afterEach(() => vi.unstubAllEnvs());
  it("prefers Supabase", async () => {
    vi.stubEnv("SUPABASE_URL", url); vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", key); vi.stubEnv("NODE_ENV", "production");
    expect((await import("@/lib/newsletter/store")).createSubscriberStore()).toBeDefined();
  });
  it("fails in production without Supabase", () => {
    vi.stubEnv("SUPABASE_URL", ""); vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", ""); vi.stubEnv("NODE_ENV", "production");
    expect(() => createSubscriberStore()).toThrow(StoreUnavailableError);
  });
  it("uses the development file store when a path is configured", () => {
    vi.stubEnv("SUPABASE_URL", ""); vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", ""); vi.stubEnv("NODE_ENV", "development"); vi.stubEnv("SUBSCRIBER_STORE_PATH", "./tmp/subscribers.json");
    expect(createSubscriberStore()).toBeDefined();
  });
});

describe("supabase key naming", () => {
  it("accepts the current secret key name and the legacy service role name", () => {
    const url = "https://ref.supabase.co";
    expect(
      readSupabaseConfiguration({ NODE_ENV: "test", SUPABASE_URL: url, SUPABASE_SECRET_KEY: "sb_secret_new" }),
    ).toEqual({ url, serviceRoleKey: "sb_secret_new" });
    expect(
      readSupabaseConfiguration({ NODE_ENV: "test", SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: "legacy" }),
    ).toEqual({ url, serviceRoleKey: "legacy" });
  });
});
