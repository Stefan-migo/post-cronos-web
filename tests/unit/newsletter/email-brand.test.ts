import { describe, expect, it } from "vitest";
import {
  confirmationEmail,
  welcomeEmail,
  alreadySubscribedEmail,
  unsubscribeLinkEmail,
  editionEmail,
} from "@/lib/newsletter/mail";
import { fixtureNewsletters } from "@/content/seeds/fixtures";

const origin = "https://www.postcronos.com";

describe("branded newsletter emails", () => {
  it("confirmation uses the branded shell with absolute brand assets and the confirm link", () => {
    const email = confirmationEmail({
      to: "a@example.com",
      url: `${origin}/api/newsletter/confirm?token=t`,
      key: "k1",
      origin,
    });
    expect(email.html).toContain(`${origin}/brand/isotipo-blanco.png`);
    expect(email.html).toContain(`${origin}/brand/hora-french.png`);
    expect(email.html).toContain(`${origin}/brand/cabustra.png`);
    expect(email.html).toContain(`${origin}/api/newsletter/confirm?token=t`);
    expect(email.html).toContain("Confirmá tu suscripción");
    expect(email.html).toContain("Confirmar suscripción");
    expect(email.html).not.toContain("<pre>");
  });

  it("welcome uses the branded shell with the archive link and unsubscribe link", () => {
    const email = welcomeEmail({
      to: "a@example.com",
      unsubscribeUrl: `${origin}/api/newsletter/unsubscribe?token=u`,
      key: "k2",
      origin,
    });
    expect(email.html).toContain(`${origin}/brand/isotipo-blanco.png`);
    expect(email.html).toContain(`${origin}/brand/hora-french.png`);
    expect(email.html).toContain(`${origin}/brand/cabustra.png`);
    expect(email.html).toContain(`${origin}/newsletter`);
    expect(email.html).toContain("Darte de baja");
    expect(email.html).toContain("Ya estás en Post-Cronos");
  });

  it("already-subscribed and unsubscribe-link messages use the branded shell too", () => {
    const already = alreadySubscribedEmail({
      to: "a@example.com",
      unsubscribeUrl: `${origin}/api/newsletter/unsubscribe?token=u`,
      key: "k3",
      origin,
    });
    expect(already.html).toContain(`${origin}/brand/hora-french.png`);
    expect(already.html).toContain("Ya recibís Post-Cronos");

    const link = unsubscribeLinkEmail({
      to: "a@example.com",
      url: `${origin}/api/newsletter/unsubscribe?token=u`,
      key: "k4",
      origin,
    });
    expect(link.html).toContain(`${origin}/brand/cabustra.png`);
    expect(link.html).toContain("Confirmar baja");
  });

  it("edition uses the branded shell with reader CTA, logos and unsubscribe link", () => {
    const edition = fixtureNewsletters[0]!;
    const email = editionEmail({
      to: "a@example.com",
      edition,
      origin,
      unsubscribeUrl: `${origin}/api/newsletter/unsubscribe?token=u`,
      idempotencyKey: "k5",
    });
    expect(email.html).toContain(`${origin}/brand/isotipo-blanco.png`);
    expect(email.html).toContain(`${origin}/brand/hora-french.png`);
    expect(email.html).toContain(`${origin}/brand/cabustra.png`);
    expect(email.html).toContain("Leer en línea");
    expect(email.html).toContain(`${origin}/newsletter/${edition.slug ?? edition.id}`);
    expect(email.html).toContain(`${origin}/api/newsletter/unsubscribe?token=u`);
    expect(email.headers).toEqual({
      "List-Unsubscribe": `<${origin}/api/newsletter/unsubscribe?token=u>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    });
  });
});
