import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createEmailProvider } from "@/lib/newsletter/resend";
import { newsletterEmailOrigin } from "@/lib/newsletter/origin";
import { runScheduledNewsletters } from "@/lib/newsletter/schedule";
import { createSubscriberStore, StoreUnavailableError } from "@/lib/newsletter/store";
import type { SanitySendConfiguration } from "@/lib/newsletter/send-edition";
import { DEFAULT_SANITY_API_VERSION } from "@/sanity/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function readSanityConfiguration(): SanitySendConfiguration | null {
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID?.trim();
  const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET?.trim();
  const writeToken = process.env.SANITY_API_WRITE_TOKEN?.trim();
  const apiVersion =
    process.env.NEXT_PUBLIC_SANITY_API_VERSION?.trim() || DEFAULT_SANITY_API_VERSION;
  if (!projectId || !dataset || !writeToken) return null;
  return { projectId, dataset, apiVersion, writeToken };
}

function readStore() {
  try {
    return createSubscriberStore();
  } catch (error) {
    if (error instanceof StoreUnavailableError) return null;
    throw error;
  }
}

function authorized(request: Request, secret: string): boolean {
  const header = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  if (header.length !== expected.length) return false;
  return timingSafeEqual(header, expected);
}

/**
 * Vercel Cron entry point for scheduled newsletter editions.
 *
 * Vercel sends `Authorization: Bearer <CRON_SECRET>` automatically. The route
 * publishes due drafts and sends due editions; `sendEdition` keeps the atomic
 * `sentAt` claim, so a repeated run can never send twice.
 */
export async function GET(request: Request): Promise<Response> {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) {
    return NextResponse.json({ ok: false, error: "not_configured" }, { status: 503 });
  }
  if (!authorized(request, secret)) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const store = readStore();
  // Keep-alive for the Supabase free project: one single-row read a day. Best
  // effort on purpose — a sleeping or unreachable database must never stop the
  // newsletter run below.
  if (store?.ping) {
    try {
      await store.ping();
    } catch {
      // Ignored: the ping is not part of the sending contract.
    }
  }

  let result;
  try {
    result = await runScheduledNewsletters({
      sanity: readSanityConfiguration(),
      store,
      email: createEmailProvider(),
      origin: newsletterEmailOrigin(request.url),
      tokenSecret: process.env.NEWSLETTER_TOKEN_SECRET?.trim() || null,
      now: new Date(),
    });
  } catch {
    return NextResponse.json({ ok: false, error: "schedule_failed" }, { status: 500 });
  }

  if (result.status === "not_configured") {
    return NextResponse.json({ ok: false, error: "not_configured" }, { status: 503 });
  }

  return NextResponse.json(
    {
      ok: result.status === "ok",
      published: result.published,
      sent: result.sent,
      failed: result.failed,
      errors: result.errors,
    },
    { status: 200 },
  );
}
