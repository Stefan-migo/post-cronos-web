"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { resolveSubscribeSuccessMessage } from "@/lib/newsletter-copy";

type Status = "idle" | "submitting" | "subscribed" | "rate_limited" | "not_configured" | "error";

type Tone = "dark" | "light";

/**
 * Surface tones. `dark` is the site's default and stays byte-identical to the
 * original classes; `light` is the white landing block, where every token has
 * to flip to dark type, a dark button and dark-bordered fields.
 */
const TONE_STYLES: Record<Tone, Record<string, string>> = {
  dark: {
    card: "rounded-2xl border border-line bg-night p-6",
    cardEyebrow: "eyebrow text-solar",
    cardText: "mt-3 text-sm leading-relaxed text-starlight",
    label: "eyebrow",
    input:
      "min-w-0 flex-1 rounded-full border border-line bg-night px-5 py-3 text-starlight placeholder:text-muted/60 focus-visible:border-ember",
    button:
      "shrink-0 rounded-full bg-ember px-6 py-3 text-sm font-medium text-void transition-colors hover:bg-starlight disabled:opacity-60",
    error: "text-sm text-warning",
    checkbox: "mt-1 h-4 w-4 shrink-0 accent-ember",
    consentLabel: "text-sm leading-relaxed text-muted",
    link: "link-underline text-starlight",
    statusText: "text-muted",
  },
  light: {
    card: "rounded-2xl border border-void/10 bg-void/[0.04] p-6",
    cardEyebrow: "eyebrow text-void/60",
    cardText: "mt-3 text-sm leading-relaxed text-void",
    label: "eyebrow text-void/60",
    input:
      "min-w-0 flex-1 rounded-full border border-void/20 bg-white px-5 py-3 text-void placeholder:text-void/40 focus-visible:border-void",
    button:
      "shrink-0 rounded-full bg-void px-6 py-3 text-sm font-medium text-starlight transition-colors hover:bg-void/80 disabled:opacity-60",
    error: "text-sm font-medium text-void",
    checkbox: "mt-1 h-4 w-4 shrink-0 accent-void",
    consentLabel: "text-sm leading-relaxed text-void/70",
    link: "text-void underline decoration-void/40 underline-offset-[0.35em] transition-colors hover:decoration-void",
    statusText: "text-void/70",
  },
};

interface Response {
  status?: string;
  errors?: Record<string, string>;
  retryAfterSeconds?: number;
}

/**
 * Subscription form.
 *
 * A valid submission becomes an active subscription immediately: the server
 * answers `subscribed` once the record is stored (and reports welcome delivery
 * separately), `not_configured` when the provider is missing, and the form
 * shows the shared success message for the active state.
 */
export function SubscribeForm({
  source,
  fallbackEmail,
  successMessage,
  compact = false,
  tone = "dark",
}: {
  source: string;
  fallbackEmail?: string;
  successMessage?: string;
  compact?: boolean;
  tone?: Tone;
}) {
  const id = useId();
  const styles = TONE_STYLES[tone];
  const emailId = `${id}-email`;
  const consentId = `${id}-consent`;
  const emailErrorId = `${id}-email-error`;
  const consentErrorId = `${id}-consent-error`;
  const emailRef = useRef<HTMLInputElement | null>(null);
  const consentRef = useRef<HTMLInputElement | null>(null);

  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [retryAfter, setRetryAfter] = useState<number>();

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors({});
    setStatus("submitting");

    try {
      const response = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, consent, source }),
      });
      const result = (await response.json()) as Response;

      if (result.status === "subscribed") {
        setStatus("subscribed");
        setEmail("");
        setConsent(false);
        return;
      }
      if (result.status === "invalid") {
        const next = result.errors ?? {};
        setErrors(next);
        setStatus("idle");
        if (next.email) emailRef.current?.focus();
        else if (next.consent) consentRef.current?.focus();
        return;
      }
      if (result.status === "rate_limited") {
        setRetryAfter(result.retryAfterSeconds);
        setStatus("rate_limited");
        return;
      }
      if (result.status === "not_configured") {
        setStatus("not_configured");
        return;
      }
      setStatus("error");
    } catch {
      setStatus("error");
    }
  }

  const message =
    status === "rate_limited"
      ? `Hubo demasiados intentos. Probá de nuevo en ${retryAfter ?? 1} segundos.`
      : status === "not_configured"
        ? "La suscripción todavía no está habilitada: falta configurar el servicio de envío. No se registró ningún dato."
        : status === "error"
          ? "No pudimos procesar la solicitud. Revisá tu conexión e intentá otra vez."
          : "";

  if (status === "subscribed") {
    const successText = resolveSubscribeSuccessMessage(successMessage);
    return (
      <div className={styles.card} role="status">
        <p className={styles.cardEyebrow}>Suscripción confirmada</p>
        <p className={styles.cardText}>{successText}</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4" aria-busy={status === "submitting"}>
      <div className="grid gap-2">
        <label htmlFor={emailId} className={styles.label}>
          Correo electrónico
        </label>
        <div className={compact ? "flex flex-col gap-3 sm:flex-row" : "grid gap-3"}>
          <input
            ref={emailRef}
            id={emailId}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            placeholder="tu@correo.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? emailErrorId : undefined}
            className={styles.input}
          />
          <button type="submit" disabled={status === "submitting"} className={styles.button}>
            {status === "submitting" ? "Enviando…" : "Suscribirme"}
          </button>
        </div>
        {errors.email ? (
          <p id={emailErrorId} className={styles.error}>
            {errors.email}
          </p>
        ) : null}
      </div>

      <div className="grid gap-1">
        <div className="flex items-start gap-3">
          <input
            ref={consentRef}
            id={consentId}
            name="consent"
            type="checkbox"
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
            aria-invalid={Boolean(errors.consent)}
            aria-describedby={errors.consent ? consentErrorId : undefined}
            className={styles.checkbox}
          />
          <label htmlFor={consentId} className={styles.consentLabel}>
            Quiero recibir el newsletter de Post-Cronos y acepto la{" "}
            <a href="/privacidad" className={styles.link}>
              política de privacidad
            </a>
            . Puedo darme de baja en cualquier momento.
          </label>
        </div>
        {errors.consent ? (
          <p id={consentErrorId} className={styles.error}>
            {errors.consent}
          </p>
        ) : null}
      </div>

      <div aria-live="polite" role="status" className="min-h-5 text-sm leading-relaxed">
        {message ? <p className={styles.statusText}>{message}</p> : null}
        {status === "not_configured" && fallbackEmail ? (
          <p className="mt-1">
            <a href={`mailto:${fallbackEmail}`} className={styles.link}>
              {fallbackEmail}
            </a>
          </p>
        ) : null}
      </div>
    </form>
  );
}
