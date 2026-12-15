import {
  EMAIL_COLORS,
  EMAIL_FONT,
  emailButtonRow,
  emailEyebrow,
  emailFooterRow,
  emailHeaderRow,
  emailParagraph,
  emailSectionRow,
  emailShell,
  escapeHtml,
  normalizeOrigin,
} from "@/lib/email/layout";

export interface ContactEmailInput {
  name: string;
  email: string;
  organization?: string;
  topicLabel: string;
  message: string;
  origin: string;
}

function fieldRow(label: string, valueHtml: string): string {
  return `<tr><td style="padding:12px 0;border-top:1px solid ${EMAIL_COLORS.line};width:132px;vertical-align:top;font-family:${EMAIL_FONT};font-size:10px;letter-spacing:.18em;text-transform:uppercase;color:${EMAIL_COLORS.muted};">${escapeHtml(label)}</td><td style="padding:12px 0;border-top:1px solid ${EMAIL_COLORS.line};vertical-align:top;font-family:${EMAIL_FONT};font-size:15px;line-height:1.6;color:${EMAIL_COLORS.starlight};">${valueHtml}</td></tr>`;
}

function siteHost(origin: string): string {
  try {
    return new URL(origin).host;
  } catch {
    return "www.postcronos.com";
  }
}

export function renderContactEmailHtml(input: ContactEmailInput): string {
  const origin = normalizeOrigin(input.origin);
  const host = siteHost(origin);
  const emailHref = `mailto:${escapeHtml(input.email)}`;
  const fields = [
    fieldRow("Nombre", escapeHtml(input.name)),
    fieldRow("Email", `<a href="${emailHref}" style="color:${EMAIL_COLORS.ember};text-decoration:underline;">${escapeHtml(input.email)}</a>`),
    fieldRow("Organización", escapeHtml(input.organization || "No indicada")),
    fieldRow("Motivo", escapeHtml(input.topicLabel)),
    fieldRow("Privacidad", "Aceptó la política de privacidad: Sí"),
  ].join("");

  const rows = [
    emailHeaderRow({ origin, rightLabel: "Cartas desde 2060" }),
    emailSectionRow({
      padding: "38px 32px 0",
      content: [
        emailEyebrow("Formulario de contacto"),
        `<h1 style="margin:0 0 18px;font-family:${EMAIL_FONT};font-size:34px;line-height:1.02;font-weight:700;letter-spacing:-.01em;text-transform:uppercase;color:${EMAIL_COLORS.starlight};">Nueva consulta</h1>`,
        emailParagraph(`Llegó un mensaje desde el formulario de <a href="${escapeHtml(origin)}" style="color:${EMAIL_COLORS.ember};text-decoration:underline;">${escapeHtml(host)}</a>.`),
      ].join(""),
    }),
    emailSectionRow({
      padding: "0 32px 24px",
      content: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">${fields}</table>`,
    }),
    emailSectionRow({
      padding: "0 32px 28px",
      content: [
        `<p style="margin:0 0 10px;font-family:${EMAIL_FONT};font-size:10px;letter-spacing:.18em;text-transform:uppercase;color:${EMAIL_COLORS.muted};">Mensaje</p>`,
        `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="background-color:${EMAIL_COLORS.dust};border-left:3px solid ${EMAIL_COLORS.ember};padding:18px 20px;"><p style="margin:0;font-family:${EMAIL_FONT};font-size:15px;line-height:1.75;white-space:pre-wrap;color:${EMAIL_COLORS.starlight};">${escapeHtml(input.message)}</p></td></tr></table>`,
      ].join(""),
    }),
    emailButtonRow({
      label: `Responder a ${input.name}`,
      href: emailHref,
      fallback: `Responder abre un correo nuevo a nombre de ${escapeHtml(input.name)}, con el equipo en copia.`,
    }),
    emailFooterRow({
      origin,
      showContact: false,
      linksHtml: `Enviado desde el formulario de contacto de <a href="${escapeHtml(origin)}" style="color:${EMAIL_COLORS.muted};text-decoration:underline;">${escapeHtml(host)}</a>`,
    }),
  ].join("\n");

  return emailShell({
    title: `Nueva consulta — ${input.topicLabel}`,
    preheader: "Nueva consulta desde el formulario de contacto del sitio.",
    rows,
  });
}
