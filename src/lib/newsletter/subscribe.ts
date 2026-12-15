import { emailAddress } from "@/content/schemas";
import { normalizeEmail, type SubscriberRecord, type SubscriberStore } from "./store";
import type { EmailProvider } from "./resend";
import { signToken, verifyToken } from "./tokens";
import { confirmationEmail, welcomeEmail, alreadySubscribedEmail, unsubscribeLinkEmail } from "./mail";

export type SubscribeOutcome = { status: "check_email" } | { status: "invalid"; errors: { email?: string; consent?: string } } | { status: "not_configured"; reason: string } | { status: "rate_limited"; retryAfterSeconds: number } | { status: "store_failed"; message: string };
type Deps = { store: SubscriberStore | null; email: EmailProvider | null; now: Date; origin: string; tokenSecret: string | null };
const CONSENT_TEXT = "Acepto recibir por correo electrónico las novedades de Post-Cronos. Puedo darme de baja cuando quiera.";
const CONSENT_VERSION = "2025-01";
const url = (origin: string, path: string, token: string) => `${origin}/api/newsletter/${path}?token=${encodeURIComponent(token)}`;
const key = (purpose: string, email: string, state: string) => `post-cronos:${purpose}:${email}:${state}`;
function configured(d: Deps): string | null { return !d.store ? "Subscriber store is missing." : !d.email ? "Email provider is missing." : !d.tokenSecret ? "Token secret is missing." : null; }
export async function requestSubscription(input: { email: unknown; consent: unknown; source?: unknown }, deps: Deps): Promise<SubscribeOutcome> {
  const parsed = emailAddress.safeParse(input.email);
  const errors: { email?: string; consent?: string } = {};
  if (!parsed.success) errors.email = "Ingresá un correo válido.";
  if (input.consent !== true) errors.consent = "Necesitamos tu consentimiento explícito.";
  if (Object.keys(errors).length) return { status: "invalid", errors };
  const missing = configured(deps); if (missing) return { status: "not_configured", reason: missing };
  const email = normalizeEmail(parsed.data!);
  try {
    const existing = await deps.store!.get(email);
    const state = existing?.status ?? "new";
    const unsubscribe = signToken(email,"unsubscribe",deps.tokenSecret!,deps.now);
    if (existing?.status === "confirmed") await deps.email!.send(alreadySubscribedEmail({ to: email, unsubscribeUrl: url(deps.origin,"unsubscribe",unsubscribe), key: key("already-subscribed",email,state), origin: deps.origin }));
    else {
      const record: SubscriberRecord = { email, status:"pending", consentText: CONSENT_TEXT, consentVersion: CONSENT_VERSION, requestedAt:deps.now.toISOString(), source:typeof input.source === "string" ? input.source : "website" };
      await deps.store!.put(record);
      const token = signToken(email,"confirm",deps.tokenSecret!,deps.now);
      await deps.email!.send(confirmationEmail({ to: email, url: url(deps.origin,"confirm",token), key: key("confirm",email,state), origin: deps.origin }));
    }
    return { status:"check_email" };
  } catch { return { status:"store_failed", message:"No pudimos procesar la solicitud." }; }
}
type TokenDeps = Deps;
export type ConfirmOutcome = "confirmed"|"already_confirmed"|"invalid_token"|"expired_token"|"not_found"|"store_failed"|"not_configured";
export type UnsubscribeOutcome = "unsubscribed"|"already_unsubscribed"|"invalid_token"|"expired_token"|"not_found"|"store_failed"|"not_configured";
async function verify(token: string, purpose: "confirm"|"unsubscribe", d: TokenDeps) { const missing = configured(d); if (missing) return { error:"not_configured" as const }; const result=verifyToken(token,d.tokenSecret!,d.now); if (!result.ok) return { error:result.reason==="expired"?"expired_token" as const:"invalid_token" as const }; if(result.purpose!==purpose) return {error:"invalid_token" as const}; return {email:result.email}; }
export async function confirmSubscription(input:{token:string},deps:TokenDeps):Promise<ConfirmOutcome>{ const v=await verify(input.token,"confirm",deps); if("error" in v)return v.error!; try { const record=await deps.store!.get(v.email); if(!record)return "not_found"; if(record.status==="confirmed")return "already_confirmed"; if(record.status!=="pending")return "not_found"; const updated={...record,status:"confirmed" as const,confirmedAt:deps.now.toISOString()}; await deps.store!.put(updated); const token=signToken(record.email,"unsubscribe",deps.tokenSecret!,deps.now); await deps.email!.send(welcomeEmail({ to: record.email, unsubscribeUrl: url(deps.origin,"unsubscribe",token), key: key("welcome",record.email,"confirmed"), origin: deps.origin })); return "confirmed"; }catch{return "store_failed";} }
export async function unsubscribeWithToken(input:{token:string},deps:TokenDeps):Promise<UnsubscribeOutcome>{const v=await verify(input.token,"unsubscribe",deps);if("error" in v)return v.error!;try{const record=await deps.store!.get(v.email);if(!record)return "not_found";if(record.status==="unsubscribed")return "already_unsubscribed";await deps.store!.put({...record,status:"unsubscribed",unsubscribedAt:deps.now.toISOString()});return "unsubscribed";}catch{return "store_failed";}}
export async function requestUnsubscribeLink(input:{email:unknown},deps:Deps):Promise<SubscribeOutcome>{const parsed=emailAddress.safeParse(input.email);if(!parsed.success)return{status:"invalid",errors:{email:"Ingresá un correo válido."}};const missing=configured(deps);if(missing)return{status:"not_configured",reason:missing};const email=normalizeEmail(parsed.data!);try{const record=await deps.store!.get(email);const state=record?.status??"unknown";const token=signToken(email,"unsubscribe",deps.tokenSecret!,deps.now);await deps.email!.send(unsubscribeLinkEmail({ to: email, url: url(deps.origin,"unsubscribe",token), key: key("unsubscribe-link",email,state), origin: deps.origin }));return{status:"check_email"};}catch{return{status:"store_failed",message:"No pudimos procesar la solicitud."};}}
