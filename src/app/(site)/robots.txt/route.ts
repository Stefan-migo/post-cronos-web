import robots from "../robots";

export const dynamic = "force-static";

function asArray<T>(value: T | T[] | undefined): T[] {
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}

/**
 * `src/app/(site)/robots.ts` keeps the typed `MetadataRoute.Robots` definition;
 * Next only recognizes `robots.ts` at the root of `app/`, so this route handler
 * inside the site route group exposes it at `/robots.txt`.
 */
export function GET() {
  const { rules, sitemap, host } = robots();
  const lines: string[] = [];

  for (const rule of asArray(rules)) {
    for (const agent of asArray(rule.userAgent)) lines.push(`User-Agent: ${agent}`);
    for (const allow of asArray(rule.allow)) lines.push(`Allow: ${allow}`);
    for (const disallow of asArray(rule.disallow)) lines.push(`Disallow: ${disallow}`);
    if (rule.crawlDelay !== undefined) lines.push(`Crawl-delay: ${rule.crawlDelay}`);
    for (const [key, value] of Object.entries(rule.other ?? {})) {
      for (const item of asArray(value)) lines.push(`${key}: ${item}`);
    }
  }

  for (const url of asArray(sitemap)) lines.push(`Sitemap: ${url}`);
  if (host) lines.push(`Host: ${host}`);

  return new Response(`${lines.join("\n")}\n`, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
