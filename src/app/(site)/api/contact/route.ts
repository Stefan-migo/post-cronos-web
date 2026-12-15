import { createEmailProvider } from "@/lib/newsletter/resend";
import { submitContact } from "@/lib/contact/submit";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<Response> {
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return Response.json({ status: "invalid", errors: { form: "El formulario no contiene datos válidos." } }, { status: 400 });
  }
  const clientKey = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip") || "unknown";
  const outcome = await submitContact(input, {
    email: createEmailProvider(),
    to: process.env.CONTACT_TO_EMAIL?.trim() || null,
    now: new Date(),
    clientKey,
    origin: process.env.NEXT_PUBLIC_SITE_URL?.trim() || new URL(request.url).origin,
  });
  const status = outcome.status === "sent" ? 200
    : outcome.status === "invalid" ? 400
      : outcome.status === "rate_limited" ? 429
        : outcome.status === "not_configured" ? 503 : 500;
  return Response.json(outcome, { status });
}
