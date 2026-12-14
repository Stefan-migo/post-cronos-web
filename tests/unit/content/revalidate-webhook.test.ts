import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const revalidateTag = vi.fn();
vi.mock("next/cache", () => ({ revalidateTag: (...args: unknown[]) => revalidateTag(...args) }));

const { POST } = await import("@/app/(site)/api/revalidate/sanity/route");

const SECRET = "revalidate-secret";
const URL = "https://postcronos.test/api/revalidate/sanity";

function signedRequest(body: string, timestamp = Date.now(), secret = SECRET) {
  const signature = createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("base64url");
  return new NextRequest(URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "sanity-webhook-signature": `t=${timestamp},v1=${signature}`,
    },
    body,
  });
}

describe("POST /api/revalidate/sanity", () => {
  beforeEach(() => {
    revalidateTag.mockReset();
    vi.stubEnv("SANITY_REVALIDATE_SECRET", SECRET);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("refuses with 503 when the secret is not configured", async () => {
    vi.stubEnv("SANITY_REVALIDATE_SECRET", "");
    const response = await POST(new NextRequest(URL, { method: "POST", body: "{}" }));
    expect(response.status).toBe(503);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("accepts a valid Sanity signature and revalidates the sanity tag", async () => {
    const response = await POST(signedRequest('{"_type":"room"}'));
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ revalidated: true, tag: "sanity" });
    expect(revalidateTag).toHaveBeenCalledWith("sanity", { expire: 0 });
  });

  it("rejects a Sanity signature made with another secret", async () => {
    const response = await POST(signedRequest('{"_type":"room"}', Date.now(), "other-secret"));
    expect(response.status).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("rejects a signature over a different body", async () => {
    const signed = signedRequest('{"_type":"room"}');
    const tampered = new NextRequest(URL, {
      method: "POST",
      headers: signed.headers,
      body: '{"_type":"teamMember"}',
    });
    const response = await POST(tampered);
    expect(response.status).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("rejects a malformed signature header", async () => {
    const response = await POST(
      new NextRequest(URL, {
        method: "POST",
        headers: { "sanity-webhook-signature": "garbage" },
        body: "{}",
      }),
    );
    expect(response.status).toBe(401);
  });

  it("accepts the shared x-revalidate-secret header and rejects a wrong one", async () => {
    const ok = await POST(
      new NextRequest(URL, {
        method: "POST",
        headers: { "x-revalidate-secret": SECRET },
        body: "{}",
      }),
    );
    expect(ok.status).toBe(200);
    expect(revalidateTag).toHaveBeenCalledTimes(1);

    revalidateTag.mockReset();
    const bad = await POST(
      new NextRequest(URL, {
        method: "POST",
        headers: { "x-revalidate-secret": "nope" },
        body: "{}",
      }),
    );
    expect(bad.status).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
  });
});
