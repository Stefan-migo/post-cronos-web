import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { SANITY_CACHE_TAG } from "@/content";

/**
 * Sanity publish webhook (S41). Sanity calls this URL on every publish; the
 * request carries the shared secret in `x-revalidate-secret` (configure the
 * same value as `SANITY_REVALIDATE_SECRET` in the webhook's custom header).
 * With the secret absent the route refuses instead of invalidating blindly.
 */
export const dynamic = "force-dynamic";

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export async function POST(request: NextRequest) {
  const secret = process.env.SANITY_REVALIDATE_SECRET;
  if (!secret) {
    return Response.json({ revalidated: false, error: "not_configured" }, { status: 503 });
  }

  const provided = request.headers.get("x-revalidate-secret") ?? "";
  if (!safeEqual(provided, secret)) {
    return Response.json({ revalidated: false, error: "unauthorized" }, { status: 401 });
  }

  revalidateTag(SANITY_CACHE_TAG, "max");
  return Response.json({ revalidated: true, tag: SANITY_CACHE_TAG });
}
