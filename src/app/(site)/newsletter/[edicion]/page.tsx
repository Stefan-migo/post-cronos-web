import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getContentProvider } from "@/content";
import { EditionBody } from "@/components/newsletter/edition-body";
import { SubscribeForm } from "@/components/newsletter/subscribe-form";
import { formatEditionDate } from "@/components/newsletter/edition-list";
import { absoluteUrl } from "@/lib/navigation";

/**
 * The release boundary is enforced upstream: `getPublicNewsletterBySlug` only
 * answers for editions that were sent AND released. An unreleased edition is
 * therefore a plain 404 — no metadata, no cache entry, no sitemap entry, no hint
 * that it exists.
 */
export const revalidate = 300;
export const dynamicParams = true;

export async function generateStaticParams() {
  const editions = await getContentProvider().listPublicNewsletters();
  return editions
    .filter((edition): edition is typeof edition & { slug: string } => Boolean(edition.slug))
    .map((edition) => ({ edicion: edition.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ edicion: string }>;
}): Promise<Metadata> {
  const { edicion } = await params;
  const provider = getContentProvider();
  const [edition, settings] = await Promise.all([
    provider.getPublicNewsletterBySlug(edicion),
    provider.getSiteSettings(),
  ]);

  if (!edition) {
    return { title: "Edición no disponible", robots: { index: false, follow: false } };
  }

  const origin = settings.content.websiteUrl;
  const canonical = absoluteUrl(`/newsletter/${edition.slug}`, origin);

  return {
    title: { absolute: edition.content.seoTitle },
    description: edition.content.seoDescription,
    alternates: { canonical },
    openGraph: {
      title: edition.content.seoTitle,
      description: edition.content.seoDescription,
      url: canonical,
      type: "article",
      locale: "es_AR",
      ...(edition.content.releasedAt ? { publishedTime: edition.content.releasedAt } : {}),
    },
  };
}

export default async function EditionPage({ params }: { params: Promise<{ edicion: string }> }) {
  const { edicion } = await params;
  const provider = getContentProvider();
  const [edition, settings, page] = await Promise.all([
    provider.getPublicNewsletterBySlug(edicion),
    provider.getSiteSettings(),
    provider.getNewsletterPage(),
  ]);

  if (!edition) notFound();

  const date = formatEditionDate(edition.content.releasedAt);

  return (
    <>
      <article className="bg-void pb-20 pt-24 md:pb-28 md:pt-32">
        <div className="container-pc max-w-3xl">
          <Link href="/newsletter" className="eyebrow link-underline">
            {page.content.editionBackLabel}
          </Link>

          <header className="mt-8 border-b border-line/60 pb-10">
            <h1 className="display-lg text-starlight">{edition.content.title}</h1>
            {date ? (
              <time dateTime={edition.content.releasedAt} className="eyebrow mt-5 block">
                {date}
              </time>
            ) : null}
            <p className="mt-6 max-w-prose text-lg leading-relaxed text-muted">
              {edition.content.excerpt}
            </p>
          </header>

          {edition.content.coverUrl ? (
            <figure className="mt-10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={edition.content.coverUrl}
                alt={edition.content.coverAlt ?? ""}
                className="w-full rounded-2xl border border-line"
                loading="lazy"
                decoding="async"
              />
            </figure>
          ) : null}

          <div className="mt-12">
            <EditionBody blocks={edition.content.body} />
          </div>

          <footer className="mt-16 border-t border-line/60 pt-10">
            <p className="eyebrow">{page.content.editionContinueLabel}</p>
            <div className="mt-5">
              <SubscribeForm source="edition-page" fallbackEmail={settings.content.contactEmail} compact />
            </div>
            <p className="mt-6 text-sm text-muted">
              {page.content.editionClosingNote} {page.content.editionManagePrompt}{" "}
              <Link href="/suscripcion" className="link-underline text-starlight">
                {page.content.editionManageLabel}
              </Link>
              .
            </p>
          </footer>
        </div>
      </article>
    </>
  );
}
