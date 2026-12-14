import { NextResponse, type NextRequest } from "next/server";

/**
 * Construction gate. While the site is not launched, the production domains
 * serve only the construction page, and every other host — Vercel preview
 * URLs, branch aliases, localhost — keeps rendering the real site so the work
 * can continue in the open.
 *
 * Launching is deleting this file: nothing else reads the list below.
 */
const PRODUCTION_HOSTS = new Set(["postcronos.com", "www.postcronos.com"]);

const CONSTRUCTION_PATH = "/construccion";

/**
 * Proxy runs before routing, so everything that is not an HTML page is kept
 * out of its reach: webhooks and health routes (`api`), the Sanity Studio
 * (`studio`), build assets (`_next`), metadata files (`robots.txt`,
 * `sitemap.xml`, icons) and the construction page itself.
 */
export const config = {
  matcher: [
    "/((?!api/|studio|_next/|favicon|icon|apple-icon|robots\\.txt|sitemap\\.xml|construccion).*)",
  ],
};

export function proxy(request: NextRequest): NextResponse {
  /* `Host` carries the port in development and is case-insensitive per RFC 9110. */
  const host = (request.headers.get("host") ?? "").split(":")[0]?.toLowerCase() ?? "";
  if (!PRODUCTION_HOSTS.has(host)) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = CONSTRUCTION_PATH;
  url.search = "";
  return NextResponse.rewrite(url);
}
