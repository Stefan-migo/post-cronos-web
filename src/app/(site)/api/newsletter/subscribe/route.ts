import { NextResponse } from "next/server";
import { createSubscriberStore, StoreUnavailableError } from "@/lib/newsletter/store";
import { newsletterEmailOrigin } from "@/lib/newsletter/origin";
import { createEmailProvider } from "@/lib/newsletter/resend";
import { requestSubscription } from "@/lib/newsletter/subscribe";
import { checkRateLimit, clientRateLimitKey } from "@/lib/newsletter/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function deps(request: Request) {
  let store = null;
  try {
    store = createSubscriberStore();
  } catch (error) {
    if (!(error instanceof StoreUnavailableError)) throw error;
  }
  return {
    store,
    email: createEmailProvider(),
    now: new Date(),
    origin: newsletterEmailOrigin(request.url),
    tokenSecret: process.env.NEWSLETTER_TOKEN_SECRET?.trim() || null,
  };
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { status: "invalid", errors: { email: "Solicitud JSON inválida." } },
      { status: 400 },
    );
  }
  const limited = checkRateLimit(clientRateLimitKey(request));
  if (!limited.allowed) {
    return NextResponse.json(
      { status: "rate_limited", retryAfterSeconds: limited.retryAfterSeconds },
      { status: 429 },
    );
  }
  const input =
    body && typeof body === "object"
      ? (body as { email: unknown; consent: unknown; source?: unknown })
      : { email: undefined, consent: undefined };
  try {
    const result = await requestSubscription(input, deps(request));
    const status =
      result.status === "subscribed"
        ? 200
        : result.status === "invalid"
          ? 400
          : result.status === "rate_limited"
            ? 429
            : result.status === "not_configured"
              ? 503
              : 500;
    return NextResponse.json(
      result.status === "store_failed" ? { status: "error", message: result.message } : result,
      { status },
    );
  } catch {
    return NextResponse.json(
      { status: "error", message: "No pudimos procesar la solicitud." },
      { status: 500 },
    );
  }
}
