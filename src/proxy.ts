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
 * (`studio`), build assets (`_next`), the construction page itself, and any
 * path with a file extension — `robots.txt`, icons and, above all, the
 * hero and brand images the construction page itself loads from `public/`.
 * Rewriting those to `/construccion` would serve HTML in place of a picture.
 */
export const config = {
  /* Each literal keeps a path-segment boundary, and the extension rule is anchored to the end of the path. */
  matcher: [
    "/((?!api/|api$|studio/|studio$|_next/|_next$|construccion/|construccion$|.*\\.[a-zA-Z0-9]+$).*)",
  ],
};

export function proxy(request: NextRequest): NextResponse {
  /* `Host` carries the port in development, may end in a DNS root dot, and is
     case-insensitive per RFC 9110. */
  const host =
    (request.headers.get("host") ?? "").split(":")[0]?.toLowerCase().replace(/\.+$/, "") ?? "";
  if (!PRODUCTION_HOSTS.has(host)) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = CONSTRUCTION_PATH;
  url.search = "";
  return NextResponse.rewrite(url);
}
