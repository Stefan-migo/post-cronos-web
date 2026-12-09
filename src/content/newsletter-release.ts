import type { NewsletterDocument } from "./types";

/**
 * Release boundary for public newsletter editions.
 *
 * An edition is publicly readable only when it was actually sent and its public
 * release timestamp has passed. This is deliberately a server-side filter: the
 * page never receives an unreleased edition, never paginates over one, and the
 * sitemap never mentions it. Hiding links is not a boundary; not sending the
 * bytes is.
 *
 * The interval between send and release is an open decision (see
 * `docs/DECISIONS.md`); the gate reads whatever timestamps editorial sets and
 * never assumes 48 hours.
 */
export function isPubliclyReadable(edition: NewsletterDocument, now: Date): boolean {
  const { sentAt, releasedAt } = edition.content;
  if (!sentAt || !releasedAt) return false;

  const sent = Date.parse(sentAt);
  const released = Date.parse(releasedAt);
  if (Number.isNaN(sent) || Number.isNaN(released)) return false;

  // A release that predates the send it belongs to is a contract violation,
  // not a licensing shortcut.
  if (sent > released) return false;

  return released <= now.getTime();
}

function releaseTime(edition: NewsletterDocument): number {
  return Date.parse(edition.content.releasedAt as string);
}

/** Newest release first. Always filtered; never returns a scheduled edition. */
export function selectPublicEditions(
  editions: readonly NewsletterDocument[],
  now: Date,
): NewsletterDocument[] {
  return editions
    .filter((edition) => isPubliclyReadable(edition, now))
    .sort((a, b) => releaseTime(b) - releaseTime(a));
}

export function findPublicEdition(
  editions: readonly NewsletterDocument[],
  slug: string,
  now: Date,
): NewsletterDocument | null {
  return selectPublicEditions(editions, now).find((edition) => edition.slug === slug) ?? null;
}
