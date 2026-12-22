import type { Metadata } from "next";
import Image from "next/image";
import { getContentProvider } from "@/content";
import { EditionList } from "@/components/newsletter/edition-list";
import { SubscribeForm } from "@/components/newsletter/subscribe-form";
import { SectionHeading } from "@/components/ui/section-heading";
import { absoluteUrl } from "@/lib/navigation";
import {
  DEFAULT_NEWSLETTER_HERO_IMAGE,
  formatArchiveCount,
} from "@/lib/newsletter-copy";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const provider = getContentProvider();
  const settings = await provider.getSiteSettings();
  const origin = settings.content.websiteUrl;

  return {
    title: { absolute: settings.content.newsletterSeoTitle },
    description: settings.content.newsletterSeoDescription,
    alternates: { canonical: absoluteUrl("/newsletter", origin) },
    openGraph: {
      title: settings.content.newsletterSeoTitle,
      description: settings.content.newsletterSeoDescription,
      url: absoluteUrl("/newsletter", origin),
      locale: "es_AR",
      type: "website",
    },
  };
}

export default async function NewsletterPage() {
  const provider = getContentProvider();
  const [page, editions, settings] = await Promise.all([
    provider.getNewsletterPage(),
    provider.listPublicNewsletters(),
    provider.getSiteSettings(),
  ]);

  return (
    <>
      {/* The hero sits over the newsletter's own render: the veil keeps the
          type legible while the turquoise still reads as the section's face. */}
      <section className="relative isolate overflow-hidden border-b border-line/60 bg-void pb-16 pt-28 md:pb-24 md:pt-36">
        <Image
          src={page.content.heroImageUrl ?? DEFAULT_NEWSLETTER_HERO_IMAGE}
          alt={page.content.heroImageAlt ?? ""}
          fill
          sizes="100vw"
          loading="eager"
          fetchPriority="high"
          className="-z-10 object-cover object-center"
        />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-void/65" />
        <div className="container-pc grid gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-20">
          <div>
            <SectionHeading title={page.content.heading} size="compact" />
            <p className="prose-pc mt-6">{page.content.intro}</p>
          </div>
          <div className="lg:pt-6">
            <SubscribeForm
              source="newsletter-page"
              fallbackEmail={settings.content.contactEmail}
              successMessage={settings.content.subscribeSuccessMessage}
            />
            {page.content.note.trim() ? (
              <p className="mt-6 text-xs leading-relaxed text-starlight/70">{page.content.note}</p>
            ) : null}
          </div>
        </div>
      </section>

      {/* White archive block, matching the landing's newsletter section. */}
      <section className="bg-white py-20 [color-scheme:light] md:py-28">
        <div className="container-pc">
          <div className="flex flex-col gap-3 md:flex-row md:items-baseline md:justify-between">
            <h2 className="display-md text-void">{page.content.archiveTitle}</h2>
            <p className="eyebrow text-void/60">
              {formatArchiveCount(page.content.archiveCountTemplate, editions.length)}
            </p>
          </div>
          <div className="mt-10">
            <EditionList
              editions={editions}
              titleAs="h3"
              readLabel={page.content.editionReadLabel}
              emptyTitle={page.content.archiveEmptyTitle}
              emptyBody={page.content.archiveEmptyBody}
            />
          </div>
        </div>
      </section>
    </>
  );
}
