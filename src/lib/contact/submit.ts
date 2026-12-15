import { createHash } from "node:crypto";
import { contactTopics } from "@/lib/navigation";
import type { EmailProvider } from "@/lib/newsletter/resend";
import { detectAbuse, validateContactSubmission } from "./validation";
import { checkContactRateLimit } from "./rate-limit";
import { renderContactEmailHtml } from "./email";

export type ContactOutcome =
  | { status: "sent" }
  | { status: "invalid"; errors: Record<string, string> }
  | { status: "rate_limited"; retryAfterSeconds: number }
  | { status: "not_configured"; reason: string }
  | { status: "error"; message: string };

export async function submitContact(input: unknown, deps: { email: EmailProvider | null; to: string | null; now: Date; clientKey: string; origin?: string }): Promise<ContactOutcome> {
  const abuse = detectAbuse(input, deps.now.getTime());
  // Return the ordinary success response to abuse signals; revealing detection would help bots adapt.
  if (abuse.suspicious) return { status: "sent" };
  const validated = validateContactSubmission(input);
  if (!validated.ok) return { status: "invalid", errors: validated.errors };
  if (!deps.email || !deps.to?.trim()) {
    const missing = [!deps.email && "RESEND_API_KEY", !deps.to?.trim() && "CONTACT_TO_EMAIL"].filter(Boolean);
    return { status: "not_configured", reason: `Falta configurar ${missing.join(" y ")}.` };
  }
  const limit = checkContactRateLimit(deps.clientKey, deps.now.getTime());
  if (limit.limited) return { status: "rate_limited", retryAfterSeconds: limit.retryAfterSeconds! };

  const submission = validated.value;
  const origin = (deps.origin?.trim() || "https://www.postcronos.com").replace(/\/+$/, "");
  const topicLabel = contactTopics.find(({ value }) => value === submission.topic)!.label;
  const content = { name: submission.name, email: submission.email, organization: submission.organization ?? "", topic: submission.topic, message: submission.message };
  const idempotencyKey = `contact-${createHash("sha256").update(JSON.stringify(content)).digest("hex")}`;
  const text = [
    "Consulta enviada desde el formulario de contacto del sitio Post-Cronos.",
    "Origen: formulario web público de Post-Cronos.",
    `Nombre: ${submission.name}`, `Email: ${submission.email}`,
    `Organización: ${submission.organization || "No indicada"}`, `Motivo: ${topicLabel}`,
    `Mensaje: ${submission.message}`, "Aceptó la política de privacidad: Sí",
  ].join("\n");
  const html = renderContactEmailHtml({
    name: submission.name,
    email: submission.email,
    organization: submission.organization,
    topicLabel,
    message: submission.message,
    origin,
  });
  try {
    await deps.email.send({ to: deps.to.trim(), replyTo: submission.email, subject: `[Post-Cronos] ${topicLabel}`, text, html, idempotencyKey });
    return { status: "sent" };
  } catch {
    return { status: "error", message: "No pudimos enviar tu consulta. Intentá nuevamente." };
  }
}
