import type { OutboundEmail } from "./resend";
import type { NewsletterDocument } from "@/content/types";
import { renderNewsletterHtml, renderNewsletterText } from "./render";
import {
  EMAIL_COLORS,
  emailButtonRow,
  emailEyebrow,
  emailFallbackLink,
  emailFooterRow,
  emailHeaderRow,
  emailHeading,
  emailParagraph,
  emailSectionRow,
  emailShell,
  escapeHtml,
  footerLinks,
  normalizeOrigin,
} from "@/lib/email/layout";

function strong(value: string): string {
  return `<strong style="color:${EMAIL_COLORS.starlight};">${value}</strong>`;
}

export function confirmationEmail(input: {
  to: string;
  url: string;
  key: string;
  origin: string;
}): OutboundEmail {
  const { to, url, key } = input;
  const origin = normalizeOrigin(input.origin);
  const body = [
    emailParagraph(
      `Recibimos tu pedido para sumarte al newsletter de Post-Cronos. Confirmá tu correo para empezar a recibir ${strong("Cartas desde 2060")}, la publicación con avances del proyecto, fechas y relatos desde la Córdoba de 2060.`,
    ),
    `<p style="margin:0 0 28px;font-family:inherit;font-size:14px;line-height:1.7;color:${EMAIL_COLORS.muted};">El enlace vence en ${strong("7 días")}. Si no pediste este correo, podés ignorarlo: no vas a recibir nada más.</p>`,
  ].join("");
  const rows = [
    emailHeaderRow({ origin }),
    emailSectionRow({ padding: "38px 32px 0", content: `${emailEyebrow("Suscripción al newsletter")}${emailHeading("Confirmá tu suscripción")}${body}` }),
    emailButtonRow({
      label: "Confirmar suscripción",
      href: url,
      fallback: `Si el botón no funciona, copiá y pegá este enlace en tu navegador:<br>${emailFallbackLink(url)}`,
    }),
    emailFooterRow({ origin, showContact: true }),
  ].join("\n");
  return {
    to,
    subject: "Confirmá tu suscripción a Post-Cronos",
    text: `Para confirmar tu suscripción, abrí este enlace: ${url}\n\nPost-Cronos — Córdoba\nSi no pediste este correo, podés ignorarlo.`,
    html: emailShell({
      title: "Confirmá tu suscripción a Post-Cronos",
      preheader: "Confirmá tu correo para empezar a recibir Cartas desde 2060.",
      rows,
    }),
    idempotencyKey: key,
  };
}

export function welcomeEmail(input: {
  to: string;
  unsubscribeUrl: string;
  key: string;
  origin: string;
}): OutboundEmail {
  const { to, unsubscribeUrl, key } = input;
  const origin = normalizeOrigin(input.origin);
  const archiveUrl = `${origin}/newsletter`;
  const manageUrl = `${origin}/suscripcion`;
  const content = [
    emailParagraph("Gracias por sumarte. Desde ahora vas a recibir las ediciones del newsletter: avances del proyecto, fechas de apertura y relatos desde la Córdoba de 2060."),
    emailParagraph("Mientras esperás la próxima edición, podés recorrer el archivo público en la web."),
  ].join("");
  const rows = [
    emailHeaderRow({ origin }),
    emailSectionRow({ padding: "38px 32px 0", content: `${emailEyebrow("Suscripción confirmada")}${emailHeading("Ya estás en Post-Cronos")}${content}` }),
    emailButtonRow({
      label: "Ver las ediciones",
      href: archiveUrl,
      fallback: `También podés entrar en ${emailFallbackLink(archiveUrl)}`,
    }),
    emailSectionRow({
      padding: "0 32px 32px",
      content: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid ${EMAIL_COLORS.line};"><tr><td style="padding-top:20px;font-family:inherit;font-size:13px;line-height:1.7;color:${EMAIL_COLORS.muted};">¿Querés cambiar el correo o darte de baja? Podés hacerlo cuando quieras desde <a href="${escapeHtml(manageUrl)}" style="color:${EMAIL_COLORS.ember};text-decoration:underline;">Gestión de suscripción</a>.</td></tr></table>`,
    }),
    emailFooterRow({ origin, linksHtml: footerLinks({ origin, unsubscribeUrl }) }),
  ].join("\n");
  return {
    to,
    subject: "Ya estás en Post-Cronos",
    text: `Gracias por sumarte. El archivo público está en ${archiveUrl}. Para gestionar tu suscripción: ${manageUrl}. Para darte de baja: ${unsubscribeUrl}\n\nPost-Cronos — Córdoba`,
    html: emailShell({
      title: "Ya estás en Post-Cronos",
      preheader: "Gracias por sumarte. Ya sos parte de Cartas desde 2060.",
      rows,
    }),
    idempotencyKey: key,
  };
}

export function alreadySubscribedEmail(input: {
  to: string;
  unsubscribeUrl: string;
  key: string;
  origin: string;
}): OutboundEmail {
  const { to, unsubscribeUrl, key } = input;
  const origin = normalizeOrigin(input.origin);
  const manageUrl = `${origin}/suscripcion`;
  const rows = [
    emailHeaderRow({ origin }),
    emailSectionRow({
      padding: "38px 32px 0",
      content: `${emailEyebrow("Suscripción al newsletter")}${emailHeading("Ya recibís Post-Cronos")}${emailParagraph("Tu dirección ya está suscripta a Cartas desde 2060. No hace falta que hagas nada más.")}`,
    }),
    emailButtonRow({
      label: "Gestionar mi suscripción",
      href: manageUrl,
      fallback: `Para darte de baja: ${emailFallbackLink(unsubscribeUrl)}`,
    }),
    emailFooterRow({ origin, linksHtml: footerLinks({ origin, unsubscribeUrl }) }),
  ].join("\n");
  return {
    to,
    subject: "Ya recibís Post-Cronos",
    text: `Tu dirección ya está suscripta. Para gestionar tu suscripción: ${manageUrl}. Para darte de baja: ${unsubscribeUrl}\n\nPost-Cronos — Córdoba`,
    html: emailShell({
      title: "Ya recibís Post-Cronos",
      preheader: "Tu dirección ya está suscripta a Cartas desde 2060.",
      rows,
    }),
    idempotencyKey: key,
  };
}

export function unsubscribeLinkEmail(input: {
  to: string;
  url: string;
  key: string;
  origin: string;
}): OutboundEmail {
  const { to, url, key } = input;
  const origin = normalizeOrigin(input.origin);
  const rows = [
    emailHeaderRow({ origin }),
    emailSectionRow({
      padding: "38px 32px 0",
      content: `${emailEyebrow("Gestión de suscripción")}${emailHeading("Enlace para gestionar tu suscripción")}${emailParagraph("Recibimos un pedido para gestionar tu suscripción a Post-Cronos. Confirmá la baja con el siguiente botón.")}`,
    }),
    emailButtonRow({
      label: "Confirmar baja",
      href: url,
      fallback: `Si el botón no funciona, copiá y pegá este enlace en tu navegador:<br>${emailFallbackLink(url)}`,
    }),
    emailFooterRow({ origin, linksHtml: footerLinks({ origin }) }),
  ].join("\n");
  return {
    to,
    subject: "Enlace para gestionar Post-Cronos",
    text: `Para confirmar la baja, abrí este enlace: ${url}\n\nPost-Cronos — Córdoba`,
    html: emailShell({
      title: "Enlace para gestionar Post-Cronos",
      preheader: "Confirmá la baja de tu suscripción a Post-Cronos.",
      rows,
    }),
    idempotencyKey: key,
  };
}

export function editionEmail(input: {
  to: string;
  edition: NewsletterDocument;
  origin: string;
  unsubscribeUrl: string;
  idempotencyKey: string;
}): OutboundEmail {
  const { to, edition, origin, unsubscribeUrl, idempotencyKey } = input;
  return {
    to,
    subject: edition.content.title,
    text: renderNewsletterText({ edition, origin, unsubscribeUrl }),
    html: renderNewsletterHtml({ edition, origin, unsubscribeUrl }),
    idempotencyKey,
    headers: {
      "List-Unsubscribe": `<${unsubscribeUrl}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  };
}
