import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/(site)/api/newsletter/unsubscribe/route";
import { signToken } from "@/lib/newsletter/tokens";

const SECRET = "test-secret";

function createHarness() {
  const writes: Record<string, unknown>[] = [];
  const row = {
    email: "a@b.com",
    status: "confirmed",
    consent_text: "x",
    consent_version: "1",
    requested_at: "2026-01-01T00:00:00.000Z",
    confirmed_at: "2026-01-01T00:00:00.000Z",
    unsubscribed_at: null,
    bounced_at: null,
    source: "test",
  };
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    if (url.includes("/rest/v1/newsletter_subscribers") && (init?.method ?? "GET") === "GET") {
      return Response.json([row]);
    }
    if (url.includes("/rest/v1/newsletter_subscribers") && init?.method === "POST") {
      writes.push(JSON.parse(String(init.body ?? "{}")) as Record<string, unknown>);
      return new Response(null, { status: 201 });
    }
    throw new Error(`Unexpected fetch: ${url}`);
  }) as typeof fetch;
  return { fetchImpl, writes };
}

function stubEnv(fetchImpl: typeof fetch) {
  vi.stubEnv("NEWSLETTER_TOKEN_SECRET", SECRET);
  vi.stubEnv("SUPABASE_URL", "https://project.supabase.co");
  vi.stubEnv("SUPABASE_SECRET_KEY", "service-secret");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
  vi.stubEnv("RESEND_API_KEY", "re_test");
  vi.stubEnv("NEWSLETTER_FROM_EMAIL", "Post-Cronos <newsletter@test.com>");
  vi.stubEnv("SUBSCRIBER_STORE_PATH", "");
  vi.stubGlobal("fetch", fetchImpl);
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("one-click unsubscribe", () => {
  it("accepts an RFC 8058 one-click POST with a valid signed token", async () => {
    const harness = createHarness();
    stubEnv(harness.fetchImpl);
    const token = signToken("a@b.com", "unsubscribe", SECRET, new Date());
    const response = await POST(
      new Request(
        `https://post-cronos.test/api/newsletter/unsubscribe?token=${encodeURIComponent(token)}`,
        {
          method: "POST",
          headers: { "content-type": "application/x-www-form-urlencoded" },
          body: "List-Unsubscribe=One-Click",
        },
      ),
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, status: "unsubscribed" });
    expect(harness.writes).toHaveLength(1);
    expect(harness.writes[0]).toMatchObject({ email: "a@b.com", status: "unsubscribed" });
    expect(typeof harness.writes[0]!.unsubscribed_at).toBe("string");
  });

  it("returns 400 for an invalid token without touching the store", async () => {
    const harness = createHarness();
    stubEnv(harness.fetchImpl);
    const response = await POST(
      new Request("https://post-cronos.test/api/newsletter/unsubscribe?token=bad", {
        method: "POST",
        body: "List-Unsubscribe=One-Click",
      }),
    );
    expect(response.status).toBe(400);
    expect(harness.writes).toHaveLength(0);
  });
});
