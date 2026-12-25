import { describe, expect, it } from "vitest";
import { newsletterEmailOrigin } from "@/lib/newsletter/origin";

const REQUEST = "https://post-cronos-web.vercel.app/api/newsletter/subscribe";

describe("newsletterEmailOrigin", () => {
  it("prefers the explicit email origin while the public domain shows the construction page", () => {
    expect(
      newsletterEmailOrigin(REQUEST, {
        NEWSLETTER_EMAIL_ORIGIN: "https://post-cronos-web.vercel.app/",
        NEXT_PUBLIC_SITE_URL: "https://www.postcronos.com",
      }),
    ).toBe("https://post-cronos-web.vercel.app");
  });

  it("falls back to the configured site URL and then to the request origin", () => {
    expect(newsletterEmailOrigin(REQUEST, { NEXT_PUBLIC_SITE_URL: "https://www.postcronos.com/" })).toBe(
      "https://www.postcronos.com",
    );
    expect(newsletterEmailOrigin(REQUEST, {})).toBe("https://post-cronos-web.vercel.app");
    expect(newsletterEmailOrigin("not a url", {})).toBe("not a url");
  });
});
