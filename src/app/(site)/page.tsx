import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getContentProvider } from "@/content";
import { ContactForm } from "@/components/contact/contact-form";
import { AccordionGallery } from "@/components/gallery/accordion-gallery";
import { HeroScene } from "@/components/hero/hero-scene";
import { EditionCards } from "@/components/newsletter/edition-cards";
import { SubscribeForm } from "@/components/newsletter/subscribe-form";
import { InstagramLink } from "@/components/ui/instagram-link";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import { instagramHref } from "@/lib/footer";
import { absoluteUrl, contactTopics, isHttps } from "@/lib/navigation";
import { roomDisplayNumber } from "@/lib/rooms";

/** Editorial content is re-read so newsletter releases show up without a build. */
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const provider = getContentProvider();
  const [home, settings] = await Promise.all([provider.getHomeContent(), provider.getSiteSettings()]);
  const origin = settings.content.websiteUrl;

  return {
    title: { absolute: home.content.seoTitle },
    description: home.content.seoDescription,
    alternates: { canonical: absoluteUrl("/", origin) },
    openGraph: {
      title: home.content.seoTitle,
      description: home.content.seoDescription,
      url: absoluteUrl("/", origin),
      type: "website",
      locale: "es_AR",
    },
  };
}

function paragraphs(text: string): string[] {
  return text
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export default async function HomePage() {
  const provider = getContentProvider();
  const [home, project, rooms, editions, settings] = await Promise.all([
    provider.getHomeContent(),
    provider.getProject(),
    provider.listRooms(),
    provider.listPublicNewsletters(),
    provider.getSiteSettings(),
  ]);

  const instagramUrl = instagramHref(settings.content);
  const projectParagraphs = paragraphs(project.content.description);
  const journeyParagraphs = paragraphs(home.content.journeyIntro);
  const journeyImageUrl = project.content.journeyImageUrl;
  const teamImageUrl = home.content.teamImageUrl;
  const hasJourneyContent = Boolean(home.content.journeyTitle.trim()) || Boolean(journeyImageUrl) || journeyParagraphs.length > 0;

  /* A room without a slug has no page to link to, so it stays out of the accordion. */
  const linkedRooms = rooms.filter(
    (room): room is typeof room & { slug: string } => Boolean(room.slug),
  );

  const helmetOverride =
    home.content.helmetUrl && isHttps(home.content.helmetUrl) ? home.content.helmetUrl : undefined;

  return (
    <>
      <HeroScene
        tagline={home.content.tagline}
        helmetSrc={helmetOverride}
        backgroundSrc={home.content.backgroundUrl}
      />

      {/* 2. What Post-Cronos is (S4). Its own section carries the selected
          background, limited to this block; the text group stays vertically
          centred and grows naturally with long copy. */}
      <section
        id="muestra"
        className="scroll-mt-24 relative isolate overflow-hidden border-t border-line/60 bg-void"
      >
        {project.content.sectionImageUrl ? (
          <div className="pointer-events-none absolute inset-0">
            {/* `fill` needs a positioned ancestor from its own whitelist.
                The layer stays absolute inside the presentation section so the
                background never spills over the recorrido below. */}
            <div className="absolute inset-0">
              <Image
                src={project.content.sectionImageUrl}
                alt={project.content.sectionImageAlt ?? ""}
                fill
                sizes="100vw"
                className="object-cover object-[62%_30%] md:object-center"
              />
            </div>
            {/* Mobile keeps one uniform veil; the directional gradient
                belongs to the desktop layout, where the text sits on the
                right. Applying it on mobile put the opaque side exactly
                over the figure and the block read as pure black. */}
            <div aria-hidden="true" className="absolute inset-0 bg-void/50 md:bg-void/25" />
            <div
              aria-hidden="true"
              className="absolute inset-0 hidden bg-gradient-to-l from-void via-void/85 to-transparent md:block"
            />
          </div>
        ) : null}

        <div className="container-pc relative z-10 flex min-h-svh items-center py-20 md:py-28">
          <Reveal className="max-w-[38rem] md:ml-auto">
            {project.content.subtitle ? (
              <p className="eyebrow mb-4 text-ember">{project.content.subtitle}</p>
            ) : null}
            {project.content.title ? (
              <SectionHeading title={project.content.title} lede={projectParagraphs[0]} />
            ) : null}

            {(project.content.title ? projectParagraphs.slice(1) : projectParagraphs).length > 0 ? (
              <div className={`prose-pc${project.content.title ? " mt-10" : ""}`}>
                {(project.content.title ? projectParagraphs.slice(1) : projectParagraphs).map((part) => (
                  <p key={part.slice(0, 24)}>{part}</p>
                ))}
              </div>
            ) : null}

            {project.content.quote ? (
              <figure className="mt-12 border-l-2 border-ember pl-6">
                <blockquote className="font-display text-2xl uppercase leading-tight text-starlight md:text-3xl">
                  {project.content.quote}
                </blockquote>
                {project.content.quoteSource ? (
                  <figcaption className="eyebrow mt-4 italic">
                    {project.content.quoteSource}
                  </figcaption>
                ) : null}
              </figure>
            ) : null}

            {project.content.closingLine ? (
              <p className="mt-10 font-display text-xl uppercase leading-snug text-starlight md:text-2xl">
                {project.content.closingLine}
              </p>
            ) : null}

            {project.content.visitInfo ? (
              <p className="prose-pc mt-8">{project.content.visitInfo}</p>
            ) : null}

            {(project.content.venue || project.content.dateLabel) && (
              <dl className="mt-14 grid gap-6 border-y border-starlight/20 py-8 sm:grid-cols-2">
                {project.content.dateLabel ? (
                  <div>
                    {project.content.dateCaption ? (
                      <dt className="eyebrow">{project.content.dateCaption}</dt>
                    ) : null}
                    <dd
                      className={`font-display text-xl uppercase text-starlight${project.content.dateCaption ? " mt-2" : ""}`}
                    >
                      {project.content.dateLabel}
                    </dd>
                  </div>
                ) : null}
                {project.content.venue ? (
                  <div>
                    {project.content.venueCaption ? (
                      <dt className="eyebrow">{project.content.venueCaption}</dt>
                    ) : null}
                    <dd
                      className={`font-display text-xl uppercase text-starlight${project.content.venueCaption ? " mt-2" : ""}`}
                    >
                      {project.content.venue}
                    </dd>
                  </div>
                ) : null}
              </dl>
            )}
          </Reveal>
        </div>
      </section>

      {/* 3. Recorrido (S4): its own black section so the heading is fully
          visible before the plan render, with the rooms accordion kept in the
          same editorial order. */}
      <section id="recorrido" className="scroll-mt-24 border-t border-line/60 bg-void">
        <div className="container-pc pb-20 pt-16 md:pb-28 md:pt-24">
          {/* Journey block (S17): the plan render carries the dossier text. */}
          {hasJourneyContent ? (
            <div>
              {home.content.journeyTitle ? (
                <Reveal>
                  <SectionHeading title={home.content.journeyTitle} />
                </Reveal>
              ) : null}

              {journeyImageUrl ? (
                <Reveal
                  as="figure"
                  delay={1}
                  className={`overflow-hidden rounded-3xl border border-line bg-night${
                    home.content.journeyTitle ? " mt-10" : ""
                  }`}
                >
                  {/*
                    The wrapper reserves the render's real 1772:803 ratio, so the
                    block never shifts when the image lands. On narrow screens a
                    minimum height keeps the overlay text unclipped at the footer
                    width (546 CSS px); the image is cropped, never the text.
                  */}
                  <div
                    className="relative min-h-[22rem] w-full sm:min-h-0"
                    style={{ aspectRatio: "1772 / 803" }}
                  >
                    <Image
                      src={journeyImageUrl}
                      alt={project.content.journeyImageAlt ?? ""}
                      fill
                      sizes="(min-width: 78rem) 1136px, 100vw"
                      className="object-contain object-center"
                    />
                    {/* Dark enough for white text at every width, and it keeps
                        the overlay over the plan's black centre, not the lit
                        corners. Only drawn when there is overlay copy. */}
                    {journeyParagraphs.length > 0 ? (
                      <>
                        <div aria-hidden="true" className="absolute inset-0 bg-void/60" />
                        <figcaption className="absolute inset-0 flex items-center justify-center p-5 sm:p-8">
                          <div className="prose-pc max-w-[34rem] text-center text-starlight">
                            {journeyParagraphs.map((part) => (
                              <p key={part.slice(0, 24)}>{part}</p>
                            ))}
                          </div>
                        </figcaption>
                      </>
                    ) : null}
                  </div>
                </Reveal>
              ) : journeyParagraphs.length > 0 ? (
                <div className={`prose-pc${home.content.journeyTitle ? " mt-8" : ""}`}>
                  {journeyParagraphs.map((part) => (
                    <p key={part.slice(0, 24)}>{part}</p>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          {linkedRooms.length > 0 ? (
            <Reveal delay={1} className={hasJourneyContent ? "mt-16 md:mt-20" : ""}>
              <AccordionGallery
                ctaLabel={home.content.roomsCtaLabel}
                numberLabel={settings.content.roomNumberLabel}
                items={linkedRooms.map((room, index) => ({
                  slug: room.slug,
                  number: roomDisplayNumber(room.content, index),
                  href: `/salas/${room.slug}`,
                  title: room.content.title,
                  summary: room.content.summary,
                  imageUrl: room.content.imageUrl,
                  imageAlt: room.content.imageAlt,
                  imageWidth: room.content.imageWidth,
                  imageHeight: room.content.imageHeight,
                }))}
              />
            </Reveal>
          ) : null}
        </div>
      </section>

      {/* 4. Escuadrona */}
      <section className="relative isolate overflow-hidden border-t border-line/60 bg-night py-20 md:py-28">
        {/* The photo is the section's background: the block keeps its compact
            height and the image is cropped into it instead of pushing it down. */}
        {teamImageUrl ? (
          <>
            <Image
              src={teamImageUrl}
              alt={home.content.teamImageAlt ?? ""}
              fill
              sizes="100vw"
              className="-z-10 object-cover object-center"
            />
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-void/70" />
            <div
              aria-hidden="true"
              className="absolute inset-0 -z-10 hidden bg-gradient-to-r from-void/80 via-void/40 to-transparent md:block"
            />
          </>
        ) : null}
        <div
          className={`container-pc grid gap-12${
            home.content.teamTitle ? " md:grid-cols-2 md:items-end md:gap-16" : ""
          }`}
        >
          {home.content.teamTitle ? <SectionHeading title={home.content.teamTitle} level={2} /> : null}
          {home.content.teamIntro || home.content.teamCtaLabel ? (
            <div>
              {home.content.teamIntro ? (
                <p className="text-lg leading-relaxed text-starlight/85">{home.content.teamIntro}</p>
              ) : null}
              {home.content.teamCtaLabel ? (
                <Link
                  href="/escuadrona"
                  className={`${home.content.teamIntro ? "mt-8 " : ""}inline-flex items-center gap-3 rounded-full border border-line bg-void/40 px-6 py-3 text-sm font-medium text-starlight backdrop-blur-sm transition-colors hover:border-ember hover:text-ember`}
                >
                  {home.content.teamCtaLabel}
                  <span aria-hidden="true">→</span>
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>
      </section>

      {/* 5. Newsletter. The one white surface on the page: the jump from the
          dark rooms to a letter on white paper is the contrast this cut relies
          on, so every piece of type here is set in dark against it. */}
      <section className="border-t border-line/60 bg-white py-20 [color-scheme:light] md:py-28">
        <div className="container-pc grid gap-14 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-20">
          {/* SectionHeading is a shared dark component, so its heading is
              retinted from the column instead of from inside the component. */}
          <div className="[&_h2]:text-void">
            {home.content.newsletterTitle ? (
              <SectionHeading title={home.content.newsletterTitle} size="compact" />
            ) : null}
            {home.content.newsletterIntro ? (
              <p
                className={`prose-pc text-void/70${
                  home.content.newsletterTitle ? " mt-6" : ""
                }`}
              >
                {home.content.newsletterIntro}
              </p>
            ) : null}
            <div className="mt-10">
              <SubscribeForm
                source="landing"
                fallbackEmail={settings.content.contactEmail}
                successMessage={settings.content.subscribeSuccessMessage}
                tone="light"
              />
            </div>
          </div>
          <div>
            {home.content.newsletterListTitle || home.content.newsletterCtaLabel ? (
              <div className="flex items-baseline justify-between gap-4">
                {home.content.newsletterListTitle ? (
                  <h3 className="eyebrow text-void/60">{home.content.newsletterListTitle}</h3>
                ) : null}
                {home.content.newsletterCtaLabel ? (
                  <Link
                    href="/newsletter"
                    className="text-sm text-void/60 transition-colors hover:text-void"
                  >
                    {home.content.newsletterCtaLabel}
                  </Link>
                ) : null}
              </div>
            ) : null}
            <div
              className={
                home.content.newsletterListTitle || home.content.newsletterCtaLabel ? "mt-5" : ""
              }
            >
              <EditionCards editions={editions} />
            </div>
          </div>
        </div>
      </section>

      {/* 6. Contact */}
      <section id="contacto" className="scroll-mt-24 border-t border-line/60 bg-night py-20 md:py-28">
        <div className="container-pc grid gap-14 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-20">
          <div>
            {home.content.contactTitle ? (
              <SectionHeading title={home.content.contactTitle} lede={home.content.contactLede || undefined} />
            ) : home.content.contactLede ? (
              <p className="prose-pc">{home.content.contactLede}</p>
            ) : null}
            <p
              className={`text-sm text-muted${
                home.content.contactTitle || home.content.contactLede ? " mt-8" : ""
              }`}
            >
              {home.content.contactMailtoLabel ? `${home.content.contactMailtoLabel} ` : null}
              <a href={`mailto:${settings.content.contactEmail}`} className="link-underline text-starlight">
                {settings.content.contactEmail}
              </a>
              .
            </p>
            {instagramUrl ? (
              <p className="mt-4 text-sm text-muted">
                <InstagramLink
                  url={instagramUrl}
                  className="link-underline text-starlight"
                />
              </p>
            ) : null}
          </div>
          <ContactForm topics={contactTopics} fallbackEmail={settings.content.contactEmail} />
        </div>
      </section>
    </>
  );
}
