/**
 * Origin used for the links embedded in newsletter emails.
 *
 * `NEWSLETTER_EMAIL_ORIGIN` wins so a pre-launch deployment can keep working
 * links (archive, management, unsubscribe) while the public domain still shows
 * the construction page. Then the configured site URL, then the origin of the
 * request that triggered the email.
 */
export function newsletterEmailOrigin(
  requestUrl: string,
  env: Readonly<Record<string, string | undefined>> = process.env,
): string {
  const explicit = env.NEWSLETTER_EMAIL_ORIGIN?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  const site = env.NEXT_PUBLIC_SITE_URL?.trim();
  if (site) return site.replace(/\/+$/, "");
  try {
    return new URL(requestUrl).origin;
  } catch {
    return requestUrl.replace(/\/+$/, "");
  }
}
