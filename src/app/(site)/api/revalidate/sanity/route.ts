import { createHmac, timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { SANITY_CACHE_TAG } from "@/content";

/**
 * Sanity publish webhook (S41). Two accepted proofs, both using
 * `SANITY_REVALIDATE_SECRET`:
 *
 * - `sanity-webhook-signature`: the header Sanity sends when the webhook has a
 *   secret configured in the dashboard. Format `t=<ms>,v1=<signature>`, where
 *   the signature is HMAC-SHA256 of `${t}.${rawBody}` in base64url.
 * - `x-revalidate-secret`: a plain shared header for manual or custom callers.
 *
 * Without the secret configured the route refuses instead of invalidating
 * blindly.
 */
export const dynamic = "force-dynamic";

const SIGNATURE_HEADER = "sanity-webhook-signature";
const SHARED_HEADER = "x-revalidate-secret";
const SIGNATURE_PATTERN = /^t=(\d+)[, ]+v1=([^, ]+)$/;
/** Sanity rejects timestamps before 2021; the same floor applies here. */
const MINIMUM_TIMESTAMP = 1609459200000;

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

function hasValidSanitySignature(rawBody: string, header: string, secret: string): boolean {
  const match = SIGNATURE_PATTERN.exec(header.trim());
  if (!match) return false;
  const timestamp = Number(match[1]);
  const provided = match[2] ?? "";
  if (!Number.isFinite(timestamp) || timestamp < MINIMUM_TIMESTAMP) return false;
  const expected = createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest("base64url");
  return safeEqual(provided, expected);
}

export async function POST(request: NextRequest) {
  const secret = process.env.SANITY_REVALIDATE_SECRET;
  if (!secret) {
    return Response.json({ revalidated: false, error: "not_configured" }, { status: 503 });
  }

  const signature = request.headers.get(SIGNATURE_HEADER);
  if (signature !== null) {
    const rawBody = await request.text();
    if (!hasValidSanitySignature(rawBody, signature, secret)) {
      return Response.json({ revalidated: false, error: "unauthorized" }, { status: 401 });
    }
  } else {
    const provided = request.headers.get(SHARED_HEADER) ?? "";
    if (provided.length === 0 || !safeEqual(provided, secret)) {
      return Response.json({ revalidated: false, error: "unauthorized" }, { status: 401 });
    }
  }

  // `{ expire: 0 }` makes the next request wait for the fresh render instead of
  // serving stale HTML once after a publish.
  revalidateTag(SANITY_CACHE_TAG, { expire: 0 });
  return Response.json({ revalidated: true, tag: SANITY_CACHE_TAG });
}
