import Link from "next/link";
import type { NewsletterDocument } from "@/content/types";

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
 * Public archive. The list only ever receives editions that already passed the
 * release gate, so an unreleased edition has no link to hide.
 */
export function EditionList({
  editions,
  titleAs = "h3",
}: {
  editions: readonly NewsletterDocument[];
  titleAs?: "h2" | "h3";
}) {
  const Title = titleAs;

  if (editions.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-dust/30 p-6 md:p-8">
        <p className="eyebrow text-warning">Archivo vacío</p>
        <p className="mt-3 max-w-prose text-sm leading-relaxed text-muted">
          Todavía no hay ediciones públicas. Cada edición aparece acá después de su envío por correo y
          de su liberación pública; mientras tanto no existe una URL que la exponga.
        </p>
      </div>
    );
  }

  return (
    <ol className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line">
      {editions.map((edition) => {
        const date = formatEditionDate(edition.content.releasedAt);
        return (
          <li key={edition.id} className="bg-void">
            <article className="group relative grid gap-2 p-6 transition-colors hover:bg-night md:p-7">
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <Title className="font-display text-xl uppercase tracking-wide text-starlight">
                  <Link href={`/newsletter/${edition.slug}`} className="after:absolute after:inset-0">
                    {edition.content.title}
                  </Link>
                </Title>
                {date ? (
                  <time dateTime={edition.content.releasedAt} className="eyebrow">
                    {date}
                  </time>
                ) : null}
              </div>
              <p className="max-w-prose text-sm leading-relaxed text-muted">
                {edition.content.excerpt}
              </p>
              <span className="mt-1 text-sm text-ember opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                Leer edición
              </span>
            </article>
          </li>
        );
      })}
    </ol>
  );
}
