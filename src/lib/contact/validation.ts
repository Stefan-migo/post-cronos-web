import { contactTopics, type ContactTopic } from "@/lib/navigation";
import { emailAddress } from "@/content/schemas";

export interface ContactSubmission {
  name: string;
  email: string;
  organization?: string;
  topic: ContactTopic;
  message: string;
  privacy: true;
  website?: string;
  startedAt?: number;
}

const topicValues: readonly string[] = contactTopics.map(({ value }) => value);

export function validateContactSubmission(input: unknown):
  | { ok: true; value: ContactSubmission }
  | { ok: false; errors: Record<string, string> } {
  const data = input && typeof input === "object" && !Array.isArray(input)
    ? input as Record<string, unknown>
    : {};
  const errors: Record<string, string> = {};
  const name = typeof data.name === "string" ? data.name.trim() : "";
  const email = typeof data.email === "string" ? data.email.trim() : "";
  const organization = typeof data.organization === "string" ? data.organization.trim() : "";
  const topic = typeof data.topic === "string" ? data.topic : "";
  const message = typeof data.message === "string" ? data.message.trim() : "";

  if (name.length < 2 || name.length > 80) errors.name = "Ingresá tu nombre (entre 2 y 80 caracteres).";
  if (!email) errors.email = "Ingresá tu correo electrónico.";
  else if (!emailAddress.safeParse(email).success) errors.email = "Ingresá un correo electrónico válido (máximo 254 caracteres).";
  if (organization.length > 120) errors.organization = "La organización no puede superar los 120 caracteres.";
  if (!topicValues.includes(topic)) errors.topic = "Elegí un motivo de consulta válido.";
  if (message.length < 20 || message.length > 2000) errors.message = "Tu mensaje debe tener entre 20 y 2000 caracteres.";
  if (data.privacy !== true) errors.privacy = "Tenés que aceptar la política de privacidad para enviar tu consulta.";
  if (data.startedAt !== undefined && (typeof data.startedAt !== "number" || !Number.isFinite(data.startedAt))) errors.startedAt = "El formulario no pudo validarse. Actualizá la página e intentá de nuevo.";

  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: {
    name, email, ...(organization ? { organization } : {}), topic: topic as ContactTopic,
    message, privacy: true, ...(typeof data.website === "string" ? { website: data.website } : {}),
    ...(typeof data.startedAt === "number" ? { startedAt: data.startedAt } : {}),
  } };
}

export function detectAbuse(input: unknown, now = Date.now()): { suspicious: boolean; reason?: "honeypot" | "too_fast" } {
  if (!input || typeof input !== "object" || Array.isArray(input)) return { suspicious: false };
  const data = input as Record<string, unknown>;
  if (typeof data.website === "string" && data.website.trim().length > 0) return { suspicious: true, reason: "honeypot" };
  if (typeof data.startedAt === "number" && Number.isFinite(data.startedAt) && now - data.startedAt < 2000) return { suspicious: true, reason: "too_fast" };
  return { suspicious: false };
}
