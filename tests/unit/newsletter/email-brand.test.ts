import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  confirmationEmail,
  welcomeEmail,
  alreadySubscribedEmail,
  unsubscribeLinkEmail,
  editionEmail,
} from "@/lib/newsletter/mail";
import { emailFooterRow, emailHeaderRow, footerLinks } from "@/lib/email/layout";
import { fixtureNewsletters } from "@/content/seeds/fixtures";
import type { OutboundEmail } from "@/lib/newsletter/resend";

const origin = "https://www.postcronos.com";

const RETIRED_STRINGS = [
  "Cartas desde 2060",
  "Córdoba · Argentina",
  "Un futuro posible para Córdoba",
  "Edición · Newsletter",
  "Edición - Newsletter",
  "Leer en línea",
  "Leela en el navegador",
  "Leer en navegador",
  "Post-Cronos — Córdoba",
];

function preheaderOf(html: string): string {
  return html.match(/<div style="display:none;max-height:0[^"]*">([\s\S]*?)<\/div>/)?.[1] ?? "";
}

function expectNoRetiredStrings(email: OutboundEmail): void {
  const preheader = preheaderOf(email.html);
  for (const retired of RETIRED_STRINGS) {
    expect(email.subject, `subject contains ${retired}`).not.toContain(retired);
    expect(email.html, `html contains ${retired}`).not.toContain(retired);
    expect(email.text, `text contains ${retired}`).not.toContain(retired);
    expect(preheader, `preheader contains ${retired}`).not.toContain(retired);
  }
}

describe("branded newsletter emails", () => {
  it("ships the official white logotype PNG as a wide high-resolution transparent image", () => {
    const file = path.join(process.cwd(), "public/brand/logotipo-oficial-blanco.png");
    expect(existsSync(file)).toBe(true);
    const png = readFileSync(file);
    expect(png.subarray(0, 8)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    const width = png.readUInt32BE(16);
    const height = png.readUInt32BE(20);
    expect(width).toBeGreaterThanOrEqual(900);
    expect(width / height).toBeGreaterThan(4);
  });

  it("header uses the absolute isotipo and full logotype PNGs with explicit sizes and alt, without HTML brand copy", () => {
    const header = emailHeaderRow({ origin });
    expect(header).toContain(`${origin}/brand/isotipo-blanco.png`);
    expect(header).toContain(`${origin}/brand/logotipo-oficial-blanco.png`);
    expect(header).toMatch(
      /<img src="https:\/\/www\.postcronos\.com\/brand\/isotipo-blanco\.png" width="\d+" height="\d+" alt="Post-Cronos"/,
    );
    expect(header).toMatch(
      /<img src="https:\/\/www\.postcronos\.com\/brand\/logotipo-oficial-blanco\.png" width="\d+" height="\d+" alt="Post-Cronos"/,
    );
    expect(header).not.toContain(">Post-Cronos<");
    expect(header).not.toContain("Cartas desde 2060");

    const fallback = emailHeaderRow({ origin: "" });
    expect(fallback).toContain("https://www.postcronos.com/brand/isotipo-blanco.png");
    expect(fallback).toContain("https://www.postcronos.com/brand/logotipo-oficial-blanco.png");
  });

  it("footer carries the official brand and Museo Evita mark, keeps copyright and functional links, and drops retired location copy", () => {
    const unsubscribeUrl = `${origin}/api/newsletter/unsubscribe?token=u`;
    const footer = emailFooterRow({
      origin,
      linksHtml: footerLinks({ origin, unsubscribeUrl }),
    });
    expect(footer).toContain(`${origin}/brand/isotipo-blanco.png`);
    expect(footer).toContain(`${origin}/brand/logotipo-oficial-blanco.png`);
    expect(footer).toMatch(
      /<img src="https:\/\/www\.postcronos\.com\/brand\/museo-evita-email\.png" width="\d+" height="\d+" alt="Museo Evita Palacio Ferreyra"/,
    );
    expect(footer).toContain(`${origin}/brand/hora-french.png`);
    expect(footer).toContain(`${origin}/brand/cabustra.png`);
    expect(footer).toContain(`© ${new Date().getFullYear()} Post-Cronos`);
    expect(footer).toContain("Gestionar mi suscripción");
    expect(footer).toContain("Darte de baja");
    expect(footer).toContain(unsubscribeUrl);
    expect(footer).toContain("contacto@postcronos.com");
    for (const retired of [
      "Córdoba",
      "Un futuro posible para Córdoba",
      "Cartas desde 2060",
      "—",
    ]) {
      expect(footer, `footer contains ${retired}`).not.toContain(retired);
    }

    const fallback = emailFooterRow({ origin: "" });
    expect(fallback).toContain("https://www.postcronos.com/brand/museo-evita-email.png");
  });

  it("confirmation uses the branded shell with absolute brand assets and the historical confirm copy", () => {
    const email = confirmationEmail({
      to: "a@example.com",
      url: `${origin}/api/newsletter/confirm?token=t`,
      key: "k1",
      origin,
    });
    expect(email.html).toContain(`${origin}/brand/isotipo-blanco.png`);
    expect(email.html).toContain(`${origin}/brand/logotipo-oficial-blanco.png`);
    expect(email.html).toContain(`${origin}/brand/hora-french.png`);
    expect(email.html).toContain(`${origin}/brand/cabustra.png`);
    expect(email.html).toContain(`${origin}/brand/museo-evita-email.png`);
    expect(email.html).toContain(`${origin}/api/newsletter/confirm?token=t`);
    expect(email.html).toContain("Confirmá tu suscripción");
    expect(email.html).toContain("Confirmar suscripción");
    expect(email.html).toContain(
      "Confirmá la suscripción para recibir avances de la muestra y novedades.",
    );
    expect(email.text).toContain(
      "Confirmá la suscripción para recibir avances de la muestra y novedades.",
    );
    expect(email.html).not.toContain("<pre>");
    expectNoRetiredStrings(email);
  });

  it("welcome uses the new subject, paragraphs, archive link and unsubscribe link", () => {
    const email = welcomeEmail({
      to: "a@example.com",
      unsubscribeUrl: `${origin}/api/newsletter/unsubscribe?token=u`,
      key: "k2",
      origin,
    });
    expect(email.subject).toBe("Ya sos parte de Post-Cronos");
    expect(email.html).toContain(`${origin}/brand/isotipo-blanco.png`);
    expect(email.html).toContain(`${origin}/brand/logotipo-oficial-blanco.png`);
    expect(email.html).toContain(`${origin}/brand/hora-french.png`);
    expect(email.html).toContain(`${origin}/brand/cabustra.png`);
    expect(email.html).toContain(`${origin}/brand/museo-evita-email.png`);
    expect(email.html).toContain("Ya sos parte de Post-Cronos");
    const firstParagraph =
      "Gracias por sumarte. Desde ahora vas a recibir las ediciones del newsletter: avances del proyecto, fechas de apertura y relatos de la Escuadrona.";
    const secondParagraph = "Ya podés recorrer el archivo público en la web.";
    expect(email.html).toContain(firstParagraph);
    expect(email.html).toContain(secondParagraph);
    expect(email.html).toContain(`href="${origin}/newsletter"`);
    expect(email.html).toContain(`${origin}/newsletter`);
    expect(email.html).toContain("Darte de baja");
    expect(email.html).toContain("Gestionar mi suscripción");
    expect(email.text).toContain(firstParagraph);
    expect(email.text).toContain(secondParagraph);
    expect(email.text).toContain(`${origin}/newsletter`);
    expect(email.text).toContain(`${origin}/suscripcion`);
    expect(email.text).toContain(`${origin}/api/newsletter/unsubscribe?token=u`);
    expect(preheaderOf(email.html)).not.toBe("");
    expectNoRetiredStrings(email);
  });

  it("already-subscribed and unsubscribe-link messages use the branded shell without retired copy", () => {
    const already = alreadySubscribedEmail({
      to: "a@example.com",
      unsubscribeUrl: `${origin}/api/newsletter/unsubscribe?token=u`,
      key: "k3",
      origin,
    });
    expect(already.html).toContain(`${origin}/brand/hora-french.png`);
    expect(already.html).toContain(`${origin}/brand/logotipo-oficial-blanco.png`);
    expect(already.html).toContain(`${origin}/brand/museo-evita-email.png`);
    expect(already.html).toContain("Ya recibís Post-Cronos");
    expect(already.html).toContain(
      "Tu dirección ya está suscripta al newsletter de Post-Cronos. No hace falta que hagas nada más.",
    );
    expectNoRetiredStrings(already);

    const link = unsubscribeLinkEmail({
      to: "a@example.com",
      url: `${origin}/api/newsletter/unsubscribe?token=u`,
      key: "k4",
      origin,
    });
    expect(link.html).toContain(`${origin}/brand/cabustra.png`);
    expect(link.html).toContain(`${origin}/brand/museo-evita-email.png`);
    expect(link.html).toContain("Confirmar baja");
    expectNoRetiredStrings(link);
  });

  it("edition keeps a single editorial CTA to the site home and the List-Unsubscribe headers", () => {
    const edition = fixtureNewsletters[0]!;
    const email = editionEmail({
      to: "a@example.com",
      edition,
      origin,
      unsubscribeUrl: `${origin}/api/newsletter/unsubscribe?token=u`,
      idempotencyKey: "k5",
    });
    expect(email.html).toContain(`${origin}/brand/isotipo-blanco.png`);
    expect(email.html).toContain(`${origin}/brand/logotipo-oficial-blanco.png`);
    expect(email.html).toContain(`${origin}/brand/hora-french.png`);
    expect(email.html).toContain(`${origin}/brand/cabustra.png`);
    expect(email.html).toContain(`${origin}/brand/museo-evita-email.png`);
    expect(email.html).toContain("Ir a la web");
    expect(email.html).toContain(`href="${origin}/"`);
    expect(email.html.match(/Ir a la web/g)).toHaveLength(1);
    expect(email.html).not.toContain(`${origin}/newsletter/${edition.slug ?? edition.id}`);
    expect(email.html).toContain(`${origin}/suscripcion`);
    expect(email.html).toContain(`${origin}/api/newsletter/unsubscribe?token=u`);
    expect(email.html).toContain("Darte de baja");
    expect(email.text).toContain(`Ir a la web: ${origin}/`);
    expect(email.text).toContain(`${origin}/suscripcion`);
    expect(email.text).toContain(`${origin}/api/newsletter/unsubscribe?token=u`);
    expect(email.text).not.toContain(`${origin}/newsletter/${edition.slug ?? edition.id}`);
    expect(email.headers).toEqual({
      "List-Unsubscribe": `<${origin}/api/newsletter/unsubscribe?token=u>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    });
    expectNoRetiredStrings(email);
  });
});
