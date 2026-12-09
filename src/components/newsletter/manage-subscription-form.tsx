"use client";

import { useId, useState, type FormEvent } from "react";

type Status = "idle" | "submitting" | "check_email" | "rate_limited" | "not_configured" | "error";

/**
 * Requests a fresh unsubscribe link by email. It answers generically so the
 * form cannot be used to discover whether an address is subscribed.
 */
export function ManageSubscriptionForm({ fallbackEmail }: { fallbackEmail?: string }) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string>();
  const [retryAfter, setRetryAfter] = useState<number>();

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(undefined);
    setStatus("submitting");

    try {
      const response = await fetch("/api/newsletter/unsubscribe-request", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result = (await response.json()) as {
        status?: string;
        errors?: Record<string, string>;
        retryAfterSeconds?: number;
      };

      if (result.status === "check_email") {
        setStatus("check_email");
        return;
      }
      if (result.status === "invalid") {
        setError(result.errors?.email ?? "Revisá el correo ingresado.");
        setStatus("idle");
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

  return (
    <form onSubmit={onSubmit} className="grid gap-4" aria-busy={status === "submitting"}>
      <div className="grid gap-2">
        <label htmlFor={`${id}-email`} className="eyebrow">
          Correo suscripto
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id={`${id}-email`}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : undefined}
            className="min-w-0 flex-1 rounded-full border border-line bg-night px-5 py-3 text-starlight focus-visible:border-ember"
          />
          <button
            type="submit"
            disabled={status === "submitting"}
            className="shrink-0 rounded-full border border-line px-6 py-3 text-sm font-medium text-starlight transition-colors hover:border-ember hover:text-ember disabled:opacity-60"
          >
            {status === "submitting" ? "Enviando…" : "Enviar enlace de baja"}
          </button>
        </div>
        {error ? (
          <p id={`${id}-error`} className="text-sm text-warning">
            {error}
          </p>
        ) : null}
      </div>

      <div aria-live="polite" role="status" className="min-h-5 text-sm leading-relaxed text-muted">
        {status === "check_email"
          ? "Si esa dirección está suscripta, te enviamos un enlace para darte de baja. Revisá tu correo."
          : status === "rate_limited"
            ? `Hubo demasiados intentos. Probá de nuevo en ${retryAfter ?? 1} segundos.`
            : status === "not_configured"
              ? `La gestión automática todavía no está habilitada. Escribinos${fallbackEmail ? ` a ${fallbackEmail}` : ""} y lo resolvemos a mano.`
              : status === "error"
                ? "No pudimos procesar la solicitud. Intentá otra vez."
                : ""}
      </div>
    </form>
  );
}
