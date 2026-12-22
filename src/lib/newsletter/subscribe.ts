import { emailAddress } from "@/content/schemas";
import { normalizeEmail, type SubscriberRecord, type SubscriberStore } from "./store";
import type { EmailProvider } from "./resend";
import { signToken, verifyToken } from "./tokens";
import { welcomeEmail, unsubscribeLinkEmail } from "./mail";

export type SubscriptionOutcome =
  | { status: "subscribed"; welcome?: "failed" }
  | { status: "invalid"; errors: { email?: string; consent?: string } }
  | { status: "not_configured"; reason: string }
  | { status: "rate_limited"; retryAfterSeconds: number }
  | { status: "store_failed"; message: string };

/** Also covers the legacy confirmation-style response used by the unsubscribe-link request. */
export type SubscribeOutcome = SubscriptionOutcome | { status: "check_email" };
type Deps = { store: SubscriberStore | null; email: EmailProvider | null; now: Date; origin: string; tokenSecret: string | null };
const CONSENT_TEXT = "Quiero recibir el newsletter de Post-Cronos y acepto la política de privacidad. Puedo darme de baja en cualquier momento.";
const CONSENT_VERSION = "2026-01";
const url = (origin: string, path: string, token: string) => `${origin}/api/newsletter/${path}?token=${encodeURIComponent(token)}`;
const key = (purpose: string, email: string, state: string) => `post-cronos:${purpose}:${email}:${state}`;
function configured(d: Deps): string | null { return !d.store ? "Subscriber store is missing." : !d.email ? "Email provider is missing." : !d.tokenSecret ? "Token secret is missing." : null; }

async function claimSubscription(store: SubscriberStore, record: SubscriberRecord): Promise<SubscriberRecord | null> {
  if (store.claim) return store.claim(record);
  const existing = await store.get(record.email);
  if (existing && existing.status !== "pending" && existing.status !== "unsubscribed") return null;
  await store.put(record);
  return record;
}

async function markWelcomeSent(store: SubscriberStore, email: string, requestedAt: string, sentAt: string): Promise<void> {
  if (store.markWelcomeSent) {
    await store.markWelcomeSent(email, requestedAt, sentAt);
    return;
  }
  const record = await store.get(email);
  if (record && record.requestedAt === requestedAt) await store.put({ ...record, welcomeSentAt: sentAt });
}

/** Sends the single welcome with a key stable for this subscription attempt. */
async function deliverWelcome(deps: Deps, email: string, requestedAt: string): Promise<boolean> {
  const token = signToken(email, "unsubscribe", deps.tokenSecret!, deps.now);
  try {
    await deps.email!.send(welcomeEmail({
      to: email,
      unsubscribeUrl: url(deps.origin, "unsubscribe", token),
      key: key("welcome", email, requestedAt),
      origin: deps.origin,
    }));
  } catch {
    return false;
  }
  try {
    await markWelcomeSent(deps.store!, email, requestedAt, deps.now.toISOString());
  } catch {
    // The message was already accepted: keep the success and let the stable
    // idempotency key prevent a duplicate distinct welcome on any retry.
  }
  return true;
}

export async function requestSubscription(input: { email: unknown; consent: unknown; source?: unknown }, deps: Deps): Promise<SubscriptionOutcome> {
  const parsed = emailAddress.safeParse(input.email);
  const errors: { email?: string; consent?: string } = {};
  if (!parsed.success) errors.email = "Ingresá un correo válido.";
  if (input.consent !== true) errors.consent = "Necesitamos tu consentimiento explícito.";
  if (Object.keys(errors).length) return { status: "invalid", errors };
  const missing = configured(deps);
  if (missing) return { status: "not_configured", reason: missing };
  const email = normalizeEmail(parsed.data!);
  try {
    const existing = await deps.store!.get(email);
    if (existing?.status === "bounced" || existing?.status === "complained") {
      // Suppression policy: a prior bounce/complaint blocks reactivation and
      // any email, while the API answers the neutral success to avoid enumeration.
      return { status: "subscribed" };
    }
    if (existing?.status === "confirmed") {
      if (existing.welcomeSentAt) return { status: "subscribed" };
      const delivered = await deliverWelcome(deps, email, existing.requestedAt);
      return delivered ? { status: "subscribed" } : { status: "subscribed", welcome: "failed" };
    }
    const requestedAt = deps.now.toISOString();
    const record: SubscriberRecord = {
      email,
      status: "confirmed",
      consentText: CONSENT_TEXT,
      consentVersion: CONSENT_VERSION,
      requestedAt,
      confirmedAt: requestedAt,
      source: typeof input.source === "string" ? input.source : "website",
    };
    const claimed = await claimSubscription(deps.store!, record);
    if (!claimed) return { status: "subscribed" };
    const delivered = await deliverWelcome(deps, email, requestedAt);
    return delivered ? { status: "subscribed" } : { status: "subscribed", welcome: "failed" };
  } catch {
    return { status: "store_failed", message: "No pudimos procesar la solicitud." };
  }
}

type TokenDeps = Deps;
export type ConfirmOutcome = "confirmed" | "already_confirmed" | "invalid_token" | "expired_token" | "not_found" | "store_failed" | "not_configured";
export type UnsubscribeOutcome = "unsubscribed" | "already_unsubscribed" | "invalid_token" | "expired_token" | "not_found" | "store_failed" | "not_configured";

async function verify(token: string, purpose: "confirm" | "unsubscribe", d: TokenDeps) {
  const missing = configured(d);
  if (missing) return { error: "not_configured" as const };
  const result = verifyToken(token, d.tokenSecret!, d.now);
  if (!result.ok) return { error: result.reason === "expired" ? "expired_token" as const : "invalid_token" as const };
  if (result.purpose !== purpose) return { error: "invalid_token" as const };
  return { email: result.email };
}

export async function confirmSubscription(input: { token: string }, deps: TokenDeps): Promise<ConfirmOutcome> {
  const v = await verify(input.token, "confirm", deps);
  if ("error" in v) return v.error!;
  try {
    const record = await deps.store!.get(v.email);
    if (!record) return "not_found";
    if (record.status === "confirmed") return "already_confirmed";
    if (record.status !== "pending") return "not_found";
    const updated = { ...record, status: "confirmed" as const, confirmedAt: deps.now.toISOString() };
    await deps.store!.put(updated);
    const token = signToken(record.email, "unsubscribe", deps.tokenSecret!, deps.now);
    await deps.email!.send(welcomeEmail({
      to: record.email,
      unsubscribeUrl: url(deps.origin, "unsubscribe", token),
      key: key("welcome", record.email, "confirmed"),
      origin: deps.origin,
    }));
    try {
      await markWelcomeSent(deps.store!, record.email, record.requestedAt, deps.now.toISOString());
    } catch {
      // Confirmation already succeeded; the welcome key stays stable if retried.
    }
    return "confirmed";
  } catch {
    return "store_failed";
  }
}

export async function unsubscribeWithToken(input: { token: string }, deps: TokenDeps): Promise<UnsubscribeOutcome> {
  const v = await verify(input.token, "unsubscribe", deps);
  if ("error" in v) return v.error!;
  try {
    const record = await deps.store!.get(v.email);
    if (!record) return "not_found";
    if (record.status === "unsubscribed") return "already_unsubscribed";
    await deps.store!.put({ ...record, status: "unsubscribed", unsubscribedAt: deps.now.toISOString() });
    return "unsubscribed";
  } catch {
    return "store_failed";
  }
}

export async function requestUnsubscribeLink(input: { email: unknown }, deps: Deps): Promise<SubscribeOutcome> {
  const parsed = emailAddress.safeParse(input.email);
  if (!parsed.success) return { status: "invalid", errors: { email: "Ingresá un correo válido." } };
  const missing = configured(deps);
  if (missing) return { status: "not_configured", reason: missing };
  const email = normalizeEmail(parsed.data!);
  try {
    const record = await deps.store!.get(email);
    const state = record?.status ?? "unknown";
    const token = signToken(email, "unsubscribe", deps.tokenSecret!, deps.now);
    await deps.email!.send(unsubscribeLinkEmail({
      to: email,
      url: url(deps.origin, "unsubscribe", token),
      key: key("unsubscribe-link", email, state),
      origin: deps.origin,
    }));
    return { status: "check_email" };
  } catch {
    return { status: "store_failed", message: "No pudimos procesar la solicitud." };
  }
}
