import { NextResponse } from "next/server";
import { createSubscriberStore, StoreUnavailableError } from "@/lib/newsletter/store";
import { createEmailProvider } from "@/lib/newsletter/resend";
import {
  sendEdition,
  type SanitySendConfiguration,
  type SendEditionResult,
} from "@/lib/newsletter/send-edition";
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

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_request" }, { status: 400 });
  }
  const slug =
    body && typeof body === "object" ? (body as { slug?: unknown }).slug : undefined;

  let result: SendEditionResult;
  try {
    result = await sendEdition(
      { slug },
      {
        sanity: readSanityConfiguration(),
        store: readStore(),
        email: createEmailProvider(),
        origin: process.env.NEXT_PUBLIC_SITE_URL?.trim() || new URL(request.url).origin,
        tokenSecret: process.env.NEWSLETTER_TOKEN_SECRET?.trim() || null,
        now: new Date(),
      },
    );
  } catch {
    return NextResponse.json({ ok: false, error: "send_failed" }, { status: 500 });
  }

  switch (result.status) {
    case "not_configured":
      return NextResponse.json({ ok: false, error: "not_configured" }, { status: 503 });
    case "invalid_request":
      return NextResponse.json({ ok: false, error: "invalid_request" }, { status: 400 });
    case "not_authorized":
      return NextResponse.json({ ok: false, error: "not_authorized" }, { status: 409 });
    case "already_sent":
      return NextResponse.json({ ok: false, error: "already_sent" }, { status: 409 });
    case "send_failed":
      return NextResponse.json(
        { ok: false, error: "send_failed", sent: result.sent, failed: result.failed },
        { status: 502 },
      );
    case "sent":
      return NextResponse.json({ ok: true, sent: result.sent, failed: 0 }, { status: 200 });
  }
}
