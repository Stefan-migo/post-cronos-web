"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

interface Topic { value: string; label: string }
interface Props { topics: readonly Topic[]; submitLabel?: string; fallbackEmail?: string }
type State = "idle" | "submitting" | "success" | "rate_limited" | "not_configured" | "error";

export function ContactForm({ topics, submitLabel = "Enviar consulta", fallbackEmail }: Props) {
  const [state, setState] = useState<State>("idle");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [retryAfter, setRetryAfter] = useState<number>();
  const [startedAt, setStartedAt] = useState(0);
  const [values, setValues] = useState({ name: "", email: "", organization: "", topic: topics[0]?.value ?? "", message: "", privacy: false, website: "" });
  const refs = useRef<Record<string, HTMLElement | null>>({});
  useEffect(() => setStartedAt(Date.now()), []);
  const field = (key: keyof typeof values, label: string, type = "text") => (
    <div className="grid gap-2">
      <label className="text-sm text-starlight" htmlFor={`contact-${key}`}>{label}</label>
      <input ref={(node) => { refs.current[key] = node; }} id={`contact-${key}`} name={key} type={type} value={values[key] as string} onChange={(event) => setValues({ ...values, [key]: event.target.value })} aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `contact-${key}-error` : undefined} className="rounded-2xl border border-line bg-night px-4 py-3 text-starlight focus-visible:ring-2 focus-visible:ring-ember" />
      {errors[key] && <p id={`contact-${key}-error`} className="text-sm text-ember">{errors[key]}</p>}
    </div>
  );
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setErrors({}); setState("submitting");
    try {
      const response = await fetch("/api/contact", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...values, startedAt }) });
      const result = await response.json() as { status: string; errors?: Record<string, string>; retryAfterSeconds?: number };
      if (result.status === "sent") { setState("success"); setValues({ name: "", email: "", organization: "", topic: topics[0]?.value ?? "", message: "", privacy: false, website: "" }); return; }
      if (result.status === "invalid") { const next = result.errors ?? {}; setErrors(next); setState("idle"); const first = Object.keys(next)[0]; if (first) refs.current[first]?.focus(); return; }
      if (result.status === "rate_limited") { setRetryAfter(result.retryAfterSeconds); setState("rate_limited"); return; }
      if (result.status === "not_configured") { setState("not_configured"); return; }
      setState("error");
    } catch { setState("error"); }
  }
  const describedState = state === "success" ? "Tu consulta fue enviada. Gracias por escribirnos."
    : state === "rate_limited" ? `Alcanzaste el límite de envíos. Intentá nuevamente en ${retryAfter ?? 1} segundos.`
      : state === "not_configured" ? "Este canal todavía no está habilitado. Si necesitás comunicarte, escribinos por correo."
        : state === "error" ? "No pudimos enviar tu consulta. Revisá tu conexión e intentá nuevamente." : "";
  return <form onSubmit={onSubmit} aria-busy={state === "submitting"} className="grid gap-6 rounded-3xl border border-line bg-night p-6 md:p-8">
    <div aria-live="polite" role="status" className="text-sm text-muted">{state === "submitting" ? "Enviando tu consulta…" : describedState}</div>
    {state !== "success" && <>
      {field("name", "Nombre")}{field("email", "Email", "email")}{field("organization", "Organización (opcional)")}
      <div className="grid gap-2"><label htmlFor="contact-topic">Motivo</label><select ref={(node) => { refs.current.topic = node; }} id="contact-topic" name="topic" value={values.topic} onChange={(event) => setValues({ ...values, topic: event.target.value })} aria-invalid={Boolean(errors.topic)} aria-describedby={errors.topic ? "contact-topic-error" : undefined} className="rounded-2xl border border-line bg-night px-4 py-3 text-starlight focus-visible:ring-2 focus-visible:ring-ember">{topics.map((topic) => <option key={topic.value} value={topic.value}>{topic.label}</option>)}</select>{errors.topic && <p id="contact-topic-error">{errors.topic}</p>}</div>
      <div className="grid gap-2"><label htmlFor="contact-message">Mensaje</label><textarea ref={(node) => { refs.current.message = node; }} id="contact-message" name="message" rows={6} value={values.message} onChange={(event) => setValues({ ...values, message: event.target.value })} aria-invalid={Boolean(errors.message)} aria-describedby={errors.message ? "contact-message-error" : undefined} className="rounded-2xl border border-line bg-night px-4 py-3 text-starlight focus-visible:ring-2 focus-visible:ring-ember" />{errors.message && <p id="contact-message-error">{errors.message}</p>}</div>
      <div className="grid gap-2"><label className="flex items-start gap-3" htmlFor="contact-privacy"><input ref={(node) => { refs.current.privacy = node; }} id="contact-privacy" name="privacy" type="checkbox" checked={values.privacy} onChange={(event) => setValues({ ...values, privacy: event.target.checked })} aria-invalid={Boolean(errors.privacy)} aria-describedby={errors.privacy ? "contact-privacy-error" : undefined} className="mt-1 accent-ember" /><span>Acepto la <a className="underline underline-offset-4" href="/privacidad">política de privacidad</a>.</span></label>{errors.privacy && <p id="contact-privacy-error">{errors.privacy}</p>}</div>
      <div aria-hidden="true" tabIndex={-1} className="absolute -left-[10000px] h-px w-px overflow-hidden"><label htmlFor="contact-website">No completar</label><input id="contact-website" name="website" autoComplete="off" tabIndex={-1} value={values.website} onChange={(event) => setValues({ ...values, website: event.target.value })} /></div>
      {state === "not_configured" && <p className="text-muted">{fallbackEmail ? <>Podés escribirnos a <a className="underline" href={`mailto:${fallbackEmail}`}>{fallbackEmail}</a>.</> : "No hay un correo alternativo disponible por el momento."}</p>}
      {state === "error" && <button type="button" onClick={() => setState("idle")} className="justify-self-start underline">Intentar nuevamente</button>}
      <button type="submit" disabled={state === "submitting"} className="rounded-full bg-ember px-6 py-3 font-medium text-void disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-ember">{state === "submitting" ? "Enviando…" : submitLabel}</button>
    </>}
  </form>;
}
