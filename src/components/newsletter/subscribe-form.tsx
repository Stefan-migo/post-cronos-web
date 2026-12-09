"use client";

import { useId, useRef, useState, type FormEvent } from "react";

type Status = "idle" | "submitting" | "check_email" | "rate_limited" | "not_configured" | "error";

interface Response {
  status?: string;
  errors?: Record<string, string>;
  retryAfterSeconds?: number;
}

/**
 * Subscription form.
 *
 * It never claims success. The server answers `check_email` only after a
 * confirmation message was handed to the provider; when the provider is not
 * configured it answers `not_configured` and this form says so, with the contact
 * address as the way out.
 */
export function SubscribeForm({
  source,
  fallbackEmail,
  compact = false,
}: {
  source: string;
  fallbackEmail?: string;
  compact?: boolean;
}) {
  const id = useId();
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

      if (result.status === "check_email") {
        setStatus("check_email");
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
    status === "check_email"
      ? "Revisá tu correo: te enviamos un enlace para confirmar la suscripción. Hasta que lo confirmes, no vas a recibir las ediciones."
      : status === "rate_limited"
        ? `Hubo demasiados intentos. Probá de nuevo en ${retryAfter ?? 1} segundos.`
        : status === "not_configured"
          ? "La suscripción todavía no está habilitada: falta configurar el servicio de envío. No se registró ningún dato."
          : status === "error"
            ? "No pudimos procesar la solicitud. Revisá tu conexión e intentá otra vez."
            : "";

  if (status === "check_email") {
    return (
      <div className="rounded-2xl border border-line bg-night p-6">
        <p className="eyebrow text-solar">Suscripción iniciada</p>
        <p className="mt-3 text-sm leading-relaxed text-starlight">{message}</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4" aria-busy={status === "submitting"}>
      <div className="grid gap-2">
        <label htmlFor={emailId} className="eyebrow">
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
            className="min-w-0 flex-1 rounded-full border border-line bg-night px-5 py-3 text-starlight placeholder:text-muted/60 focus-visible:border-ember"
          />
          <button
            type="submit"
            disabled={status === "submitting"}
            className="shrink-0 rounded-full bg-ember px-6 py-3 text-sm font-medium text-void transition-colors hover:bg-starlight disabled:opacity-60"
          >
            {status === "submitting" ? "Enviando…" : "Suscribirme"}
          </button>
        </div>
        {errors.email ? (
          <p id={emailErrorId} className="text-sm text-warning">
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
            className="mt-1 h-4 w-4 shrink-0 accent-ember"
          />
          <label htmlFor={consentId} className="text-sm leading-relaxed text-muted">
            Quiero recibir el newsletter de Post-Cronos y acepto la{" "}
            <a href="/privacidad" className="link-underline text-starlight">
              política de privacidad
            </a>
            . Puedo darme de baja en cualquier momento.
          </label>
        </div>
        {errors.consent ? (
          <p id={consentErrorId} className="text-sm text-warning">
            {errors.consent}
          </p>
        ) : null}
      </div>

      <div aria-live="polite" role="status" className="min-h-5 text-sm leading-relaxed">
        {message ? <p className="text-muted">{message}</p> : null}
        {status === "not_configured" && fallbackEmail ? (
          <p className="mt-1">
            <a href={`mailto:${fallbackEmail}`} className="link-underline text-starlight">
              {fallbackEmail}
            </a>
          </p>
        ) : null}
      </div>
    </form>
  );
}
