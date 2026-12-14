import type { OutboundEmail } from "./resend";
import type { NewsletterDocument } from "@/content/types";
import { renderNewsletterHtml, renderNewsletterText } from "./render";

function message(to: string, subject: string, text: string, html: string, idempotencyKey: string): OutboundEmail {
  return { to, subject, text: `${text}\n\nPost-Cronos — Córdoba\nSi no pediste este correo, podés ignorarlo o darte de baja:`, html: `<main style="font:16px Arial,sans-serif;max-width:560px;margin:auto;line-height:1.6"><p>${html}</p><p>Post-Cronos — Córdoba</p><p>Si no pediste este correo, podés ignorarlo.</p></main>`, idempotencyKey };
}
export function confirmationEmail(to: string, url: string, key: string): OutboundEmail { return message(to,"Confirmá tu suscripción a Post-Cronos",`Para confirmar, abrí: ${url}`,`Para confirmar tu suscripción, <a href="${url}">abrí este enlace</a>.`,key); }
export function welcomeEmail(to: string, unsubscribeUrl: string, key: string): OutboundEmail { return message(to,"Ya estás en Post-Cronos",`Gracias por sumarte. Para darte de baja: ${unsubscribeUrl}`,`Gracias por sumarte. <a href="${unsubscribeUrl}">Podés darte de baja cuando quieras</a>.`,key); }
export function alreadySubscribedEmail(to: string, unsubscribeUrl: string, key: string): OutboundEmail { return message(to,"Ya recibís Post-Cronos",`Tu dirección ya está suscripta. Para darte de baja: ${unsubscribeUrl}`,`Tu dirección ya está suscripta. <a href="${unsubscribeUrl}">Darte de baja</a>.`,key); }
export function unsubscribeLinkEmail(to: string, url: string, key: string): OutboundEmail { return message(to,"Enlace para gestionar Post-Cronos",`Para confirmar la baja, abrí: ${url}`,`<a href="${url}">Abrí este enlace para confirmar la baja</a>.`,key); }
export function editionEmail(input: { to: string; edition: NewsletterDocument; origin: string; unsubscribeUrl: string; idempotencyKey: string }): OutboundEmail {
  const { to, edition, origin, unsubscribeUrl, idempotencyKey } = input;
  return {
    to,
    subject: edition.content.title,
    text: renderNewsletterText({ edition, origin, unsubscribeUrl }),
    html: renderNewsletterHtml({ edition, origin, unsubscribeUrl }),
    idempotencyKey,
  };
}
