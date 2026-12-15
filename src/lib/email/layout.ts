/**
 * Shared layout for every outbound email.
 *
 * Mirrors the tokens synced in `design/system.md` (taken from
 * `src/app/(site)/globals.css`) using table markup and inline styles, which is
 * what mail clients support. Logos are referenced by absolute URL over the
 * site origin: the preview artboards inline the SVGs, real emails use the PNG
 * files under `public/brand/` because many clients drop SVG images.
 */
export const EMAIL_COLORS = {
  void: "#04050a",
  night: "#080a12",
  dust: "#10131d",
  line: "#232735",
  starlight: "#f3f5fa",
  muted: "#98a1b1",
  ember: "#f0dcb2",
} as const;

export const EMAIL_FONT = "'sol-pro','Sol Pro',Helvetica,Arial,sans-serif";

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!,
  );
}

export function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/+$/, "");
}

export function emailShell(input: { title: string; preheader?: string; rows: string }): string {
  const { title, preheader, rows } = input;
  const hiddenPreheader = preheader
    ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(preheader)}</div>`
    : "";
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark light"><title>${escapeHtml(title)}</title></head><body style="margin:0;padding:0;background-color:${EMAIL_COLORS.void};color:${EMAIL_COLORS.starlight};font-family:${EMAIL_FONT};-webkit-font-smoothing:antialiased;">${hiddenPreheader}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${EMAIL_COLORS.void};border-collapse:collapse;"><tr><td align="center" style="padding:0;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:${EMAIL_COLORS.void};border-collapse:collapse;">${rows}</table></td></tr></table></body></html>`;
}

export function emailHeaderRow(input: { origin: string; rightLabel?: string }): string {
  const origin = normalizeOrigin(input.origin);
  const rightLabel = input.rightLabel ?? "Cartas desde 2060";
  return `<tr><td style="padding:26px 32px 22px;border-bottom:1px solid ${EMAIL_COLORS.line};"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="left" style="vertical-align:middle;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="vertical-align:middle;width:22px;"><img src="${escapeHtml(`${origin}/brand/isotipo-blanco.png`)}" width="22" height="26" alt="Post-Cronos" style="display:block;border:0;width:22px;height:26px;"></td><td style="vertical-align:middle;padding-left:10px;font-family:${EMAIL_FONT};font-size:15px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:${EMAIL_COLORS.starlight};">Post-Cronos</td></tr></table></td><td align="right" style="vertical-align:middle;font-family:${EMAIL_FONT};font-size:10px;letter-spacing:.22em;text-transform:uppercase;color:${EMAIL_COLORS.muted};">${escapeHtml(rightLabel)}</td></tr></table></td></tr>`;
}

export function emailSectionRow(input: { padding?: string; content: string }): string {
  const padding = input.padding ?? "32px 32px 0";
  return `<tr><td style="padding:${padding};">${input.content}</td></tr>`;
}

export function emailEyebrow(text: string): string {
  return `<p style="margin:0 0 14px;font-family:${EMAIL_FONT};font-size:11px;font-weight:600;letter-spacing:.22em;text-transform:uppercase;color:${EMAIL_COLORS.ember};">${escapeHtml(text)}</p>`;
}

export function emailHeading(text: string): string {
  return `<h1 style="margin:0 0 20px;font-family:${EMAIL_FONT};font-size:34px;line-height:1.02;font-weight:700;letter-spacing:-.01em;text-transform:uppercase;color:${EMAIL_COLORS.starlight};">${escapeHtml(text)}</h1>`;
}

export function emailParagraph(html: string, size = 16): string {
  return `<p style="margin:0 0 16px;font-family:${EMAIL_FONT};font-size:${size}px;line-height:1.7;color:${EMAIL_COLORS.muted};">${html}</p>`;
}

export function emailButtonRow(input: { label: string; href: string; fallback?: string }): string {
  const href = escapeHtml(input.href);
  const fallback = input.fallback
    ? `<p style="margin:14px 0 0;font-family:${EMAIL_FONT};font-size:12px;line-height:1.6;color:${EMAIL_COLORS.muted};">${input.fallback}</p>`
    : "";
  return `<tr><td style="padding:0 32px 32px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="${EMAIL_COLORS.ember}"><a href="${href}" style="display:inline-block;padding:15px 28px;font-family:${EMAIL_FONT};font-size:12px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:${EMAIL_COLORS.void};text-decoration:none;">${escapeHtml(input.label)}</a></td></tr></table>${fallback}</td></tr>`;
}

export function emailFallbackLink(href: string): string {
  const escaped = escapeHtml(href);
  return `<a href="${escaped}" style="color:${EMAIL_COLORS.ember};text-decoration:underline;word-break:break-all;">${escaped}</a>`;
}

export function emailFooterRow(input: { origin: string; linksHtml?: string; showContact?: boolean }): string {
  const origin = normalizeOrigin(input.origin);
  const year = new Date().getFullYear();
  const links = input.linksHtml ? `${input.linksHtml}<br>` : "";
  const contact = input.showContact === false ? "" : footerContactLink();
  return `<tr><td style="padding:28px 32px 32px;background-color:${EMAIL_COLORS.night};border-top:1px solid ${EMAIL_COLORS.line};"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="left" style="vertical-align:middle;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="vertical-align:middle;width:20px;"><img src="${escapeHtml(`${origin}/brand/isotipo-blanco.png`)}" width="18" height="21" alt="Post-Cronos" style="display:block;border:0;width:18px;height:21px;"></td><td style="vertical-align:middle;padding-left:9px;font-family:${EMAIL_FONT};font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:${EMAIL_COLORS.starlight};">Post-Cronos</td></tr></table></td><td align="right" style="vertical-align:middle;font-family:${EMAIL_FONT};font-size:10px;letter-spacing:.18em;text-transform:uppercase;color:${EMAIL_COLORS.muted};">Córdoba · Argentina</td></tr></table><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:22px;border-top:1px solid ${EMAIL_COLORS.line};"><tr><td align="center" style="padding:22px 0 18px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center"><tr><td style="vertical-align:middle;padding:0 18px;"><img src="${escapeHtml(`${origin}/brand/hora-french.png`)}" width="105" height="44" alt="Hora French" style="display:block;border:0;width:105px;height:44px;"></td><td style="vertical-align:middle;padding:0 18px;"><img src="${escapeHtml(`${origin}/brand/cabustra.png`)}" width="83" height="64" alt="Cabustra Entertainment" style="display:block;border:0;width:83px;height:64px;"></td></tr></table></td></tr></table><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="padding-top:14px;border-top:1px solid ${EMAIL_COLORS.line};font-family:${EMAIL_FONT};font-size:11px;line-height:1.75;color:${EMAIL_COLORS.muted};">© ${year} Post-Cronos — Un futuro posible para Córdoba.<br>${links}${contact}</td></tr></table></td></tr>`;
}

function footerContactLink(): string {
  return `<a href="mailto:contacto@postcronos.com" style="color:${EMAIL_COLORS.muted};text-decoration:underline;">contacto@postcronos.com</a>`;
}

export function footerLinks(input: { origin: string; unsubscribeUrl?: string }): string {
  const origin = normalizeOrigin(input.origin);
  const parts = [
    `<a href="${escapeHtml(`${origin}/suscripcion`)}" style="color:${EMAIL_COLORS.ember};text-decoration:underline;">Gestionar mi suscripción</a>`,
  ];
  if (input.unsubscribeUrl) {
    parts.push(
      `<a href="${escapeHtml(input.unsubscribeUrl)}" style="color:${EMAIL_COLORS.muted};text-decoration:underline;">Darte de baja</a>`,
    );
  }
  return parts.join(" · ");
}
