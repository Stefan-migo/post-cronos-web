import Link from "next/link";
import type { NewsletterDocument } from "@/content/types";
import {
  DEFAULT_ARCHIVE_EMPTY_BODY,
  DEFAULT_ARCHIVE_EMPTY_TITLE,
  DEFAULT_EDITION_READ_LABEL,
} from "@/lib/newsletter-copy";

const DATE_FORMAT = new Intl.DateTimeFormat("es-AR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "America/Argentina/Cordoba",
});

export function formatEditionDate(iso: string | undefined): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return DATE_FORMAT.format(parsed);
}

/**
 * The landing shows at most the two newest editions: a third card pushed the
 * contact block out of the section's rhythm. The cap lives here, not in the
 * page, so the component enforces it on its own; the archive overrides it via
 * `limit` to list every released edition.
 */
const MAX_FEATURED_EDITIONS = 2;

/**
 * Public edition cards: the cover is the card's background with a dark veil
 * behind the type. The veil is fixed, not measured: covers are editorial
 * photos of unknown brightness, so contrast cannot be guessed. Without a
 * cover the card falls back to the site's own dark gradient.
 */
export function EditionCards({
  editions,
  titleAs = "h3",
  limit = MAX_FEATURED_EDITIONS,
  readLabel = DEFAULT_EDITION_READ_LABEL,
  emptyTitle = DEFAULT_ARCHIVE_EMPTY_TITLE,
  emptyBody = DEFAULT_ARCHIVE_EMPTY_BODY,
}: {
  editions: readonly NewsletterDocument[];
  titleAs?: "h2" | "h3";
  limit?: number;
  readLabel?: string;
  emptyTitle?: string;
  emptyBody?: string;
}) {
  const Title = titleAs;
  const featured = editions.slice(0, limit);

  if (featured.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-void/20 bg-void/[0.03] p-6">
        <p className="eyebrow text-void/60">{emptyTitle}</p>
        <p className="mt-3 max-w-prose text-sm leading-relaxed text-void/70">
          {emptyBody}
        </p>
      </div>
    );
  }

  return (
    <ol className="grid gap-4">
      {featured.map((edition) => {
        const date = formatEditionDate(edition.content.releasedAt);
        const cover = edition.content.coverUrl;
        return (
          <li key={edition.id}>
            <article className="group relative isolate flex min-h-[12.5rem] flex-col justify-end gap-2 overflow-hidden rounded-2xl bg-void p-6 md:p-7">
              {cover ? (
                <>
                  {/* Cover URLs come from the CMS without dimensions, so the
                      plain <img> fills the card instead of next/image. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={cover}
                    alt={edition.content.coverAlt ?? ""}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 -z-10 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 bg-void/70 transition-colors group-hover:bg-void/60"
                  />
                </>
              ) : (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 -z-10 bg-gradient-to-br from-dust via-void to-night"
                />
              )}

              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <Title className="font-display text-xl uppercase tracking-wide text-starlight md:text-2xl">
                  <Link href={`/newsletter/${edition.slug}`} className="after:absolute after:inset-0">
                    {edition.content.title}
                  </Link>
                </Title>
                {date ? (
                  <time dateTime={edition.content.releasedAt} className="eyebrow text-starlight/70">
                    {date}
                  </time>
                ) : null}
              </div>
              <p className="line-clamp-2 max-w-prose text-sm leading-relaxed text-starlight/80">
                {edition.content.excerpt}
              </p>
              <span className="mt-1 text-sm text-ember opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                {readLabel}
              </span>
            </article>
          </li>
        );
      })}
    </ol>
  );
}
