import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { config, proxy } from "@/proxy";

function requestTo(path: string, host: string): NextRequest {
  return new NextRequest(`https://${host}${path}`, { headers: { host } });
}

function rewrittenPath(response: Response): string | null {
  const target = response.headers.get("x-middleware-rewrite");
  return target ? new URL(target).pathname : null;
}

function passesThrough(response: Response): boolean {
  return (
    response.headers.get("x-middleware-next") === "1" &&
    response.headers.get("x-middleware-rewrite") === null
  );
}

describe("construction gate", () => {
  it("rewrites the apex production domain to the construction page", () => {
    const response = proxy(requestTo("/", "postcronos.com"));
    expect(rewrittenPath(response)).toBe("/construccion");
  });

  it("rewrites the www production domain to the construction page", () => {
    const response = proxy(requestTo("/escuadrona", "www.postcronos.com"));
    expect(rewrittenPath(response)).toBe("/construccion");
  });

  it("ignores host case and port, and drops the query string", () => {
    const response = proxy(requestTo("/escuadrona?x=1", "WWW.PostCronos.com:443"));
    expect(rewrittenPath(response)).toBe("/construccion");
    expect(new URL(response.headers.get("x-middleware-rewrite") ?? "https://x").search).toBe("");
  });

  it("lets every other host through: previews and local development", () => {
    for (const host of [
      "postcronos-web.vercel.app",
      "postcronos-web-git-develop-stefan.vercel.app",
      "localhost:3000",
    ]) {
      expect(passesThrough(proxy(requestTo("/", host)))).toBe(true);
    }
  });

  it("never intercepts api, studio, metadata files or the construction page itself", () => {
    const matcher = new RegExp(`^${config.matcher[0]}$`);
    for (const path of ["/", "/escuadrona", "/newsletter"]) {
      expect(matcher.test(path)).toBe(true);
    }
    for (const path of [
      "/api/newsletter/subscribe",
      "/studio",
      "/construccion",
      "/_next/static/chunk.js",
      "/favicon.ico",
      "/robots.txt",
      "/sitemap.xml",
    ]) {
      expect(matcher.test(path)).toBe(false);
    }
  });
});
