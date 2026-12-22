import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EmailProvider, OutboundEmail } from "@/lib/newsletter/resend";
import { submitContact } from "@/lib/contact/submit";

const valid = { name: "Ada Lovelace", email: "ada@example.com", topic: "prensa", message: "Quisiera conversar sobre el proyecto.", privacy: true };
function provider(calls: OutboundEmail[]): EmailProvider { return { name: "fake", async send(email) { calls.push(email); return { id: "test" }; } }; }
let counter = 0;
const deps = (email: EmailProvider | null, to: string | null, now = new Date("2030-01-01T00:00:00Z")) => ({ email, to, now, clientKey: `test-${counter++}` });

beforeEach(() => { vi.restoreAllMocks(); });
describe("contact submission", () => {
  it("silently drops abuse and responds sent", async () => {
    const calls: OutboundEmail[] = [];
    expect(await submitContact({ ...valid, website: "bot" }, deps(provider(calls), "to@example.com"))).toEqual({ status: "sent" });
    expect(calls).toHaveLength(0);
  });
  it.each([[null, "to@example.com"], [{ name: "fake" } as EmailProvider, null]] as const)("returns not_configured without sending when configuration is missing", async (email, to) => {
    const calls: OutboundEmail[] = [];
    const actual = await submitContact(valid, deps(email, to));
    expect(actual.status).toBe("not_configured"); expect(calls).toHaveLength(0);
  });
  it("sends exactly one email with reply-to and topic label", async () => {
    const calls: OutboundEmail[] = [];
    expect(await submitContact(valid, deps(provider(calls), "team@example.com"))).toEqual({ status: "sent" });
    expect(calls).toHaveLength(1); expect(calls[0]!.replyTo).toBe(valid.email);
    expect(calls[0]!.to).toBe("team@example.com"); expect(calls[0]!.subject).toContain("Prensa");
    expect(calls[0]!.text).toContain(valid.message); expect(calls[0]!.idempotencyKey).toMatch(/^contact-/);
  });
  it("renders the branded html email with fields, escaped content and absolute brand assets", async () => {
    const calls: OutboundEmail[] = [];
    const submission = {
      ...valid,
      name: "María <López>",
      organization: "Fundación Córdoba Viva",
      message: "Hola equipo, escribo para coordinar una nota sobre la apertura de Post-Cronos.",
    };
    expect(await submitContact(submission, deps(provider(calls), "team@example.com"))).toEqual({ status: "sent" });
    expect(calls).toHaveLength(1);
    const html = calls[0]!.html;
    expect(html).toContain("Nueva consulta");
    expect(html).toContain("María &lt;López&gt;");
    expect(html).not.toContain("María <López>");
    expect(html).toContain("Fundación Córdoba Viva");
    expect(html).toContain("Prensa");
    expect(html).toContain("Hola equipo, escribo para coordinar una nota sobre la apertura de Post-Cronos.");
    expect(html).toContain("mailto:ada@example.com");
    expect(html).toContain("https://www.postcronos.com/brand/isotipo-blanco.png");
    expect(html).toContain("https://www.postcronos.com/brand/logotipo-oficial-blanco.png");
    expect(html).toContain("https://www.postcronos.com/brand/hora-french.png");
    expect(html).toContain("https://www.postcronos.com/brand/cabustra.png");
    expect(html).toContain("https://www.postcronos.com/brand/museo-evita-email.png");
    expect(html).toMatch(
      /<img src="https:\/\/www\.postcronos\.com\/brand\/museo-evita-email\.png" width="\d+" height="\d+" alt="Museo Evita Palacio Ferreyra"/,
    );
    expect(html).toContain('alt="Post-Cronos"');
    for (const retired of [
      "Cartas desde 2060",
      "Córdoba · Argentina",
      "Un futuro posible para Córdoba",
      "Edición · Newsletter",
      "Leer en línea",
      "Leela en el navegador",
      "Gestionar mi suscripción",
      "Darte de baja",
    ]) {
      expect(html, `contact html contains ${retired}`).not.toContain(retired);
    }
    expect(html).not.toContain("/suscripcion");
    expect(html).not.toContain("<pre>");
  });
  it("limits to three submissions in the sliding window", async () => {
    const calls: OutboundEmail[] = []; const email = provider(calls); const now = new Date("2031-01-01T00:00:00Z");
    const shared = { email, to: "team@example.com", now, clientKey: "shared-rate-test" };
    for (let i = 0; i < 3; i++) expect((await submitContact(valid, shared)).status).toBe("sent");
    expect(await submitContact(valid, shared)).toEqual({ status: "rate_limited", retryAfterSeconds: 900 });
    expect(calls).toHaveLength(3);
  });
});
