import type { Metadata } from "next";
import Image from "next/image";
import { getContentProvider } from "@/content";
import { ArtistFeature } from "@/components/gallery/artist-feature";
import { ProcessGallery } from "@/components/gallery/process-gallery";
import { TeamMasonry } from "@/components/team/team-masonry";
import { cardMembers } from "@/components/team/visible-team";
import { SectionHeading } from "@/components/ui/section-heading";
import { absoluteUrl } from "@/lib/navigation";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const provider = getContentProvider();
  const settings = await provider.getSiteSettings();
  const origin = settings.content.websiteUrl;

  return {
    title: { absolute: settings.content.teamSeoTitle },
    description: settings.content.teamSeoDescription,
    alternates: { canonical: absoluteUrl("/escuadrona", origin) },
    openGraph: {
      title: settings.content.teamSeoTitle,
      description: settings.content.teamSeoDescription,
      url: absoluteUrl("/escuadrona", origin),
      locale: "es_AR",
      type: "website",
    },
  };
}

export default async function EscuadronaPage() {
  const provider = getContentProvider();
  const [page, artist, team, photos, settings] = await Promise.all([
    provider.getEscuadronaPage(),
    provider.getArtist(),
    provider.listTeam(),
    provider.listProcessPhotos(),
    provider.getSiteSettings(),
  ]);

  const cards = cardMembers(team);
  const processPhotos = photos.filter((photo) => !photo.content.roomSlug);
  const eyebrow = page.content.eyebrow.trim();
  const intro = page.content.intro.trim();
  const hasEyebrow = eyebrow.length > 0;
  const teamGridTitle = page.content.teamGridTitle.trim();

  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-line/60 bg-void pb-16 pt-28 md:pb-24 md:pt-36">
        {page.content.backgroundUrl ? (
          <>
            <Image
              src={page.content.backgroundUrl}
              alt={page.content.backgroundAlt ?? ""}
              fill
              sizes="100vw"
              loading="eager"
              fetchPriority="high"
              className="-z-10 object-cover object-center"
            />
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-void/70" />
          </>
        ) : null}
        <div className="container-pc">
          <div className={hasEyebrow ? "" : "mx-auto flex max-w-3xl flex-col items-center text-center"}>
            {hasEyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
            <h1 className={`display-xl max-w-[14ch] text-starlight${hasEyebrow ? " mt-6" : ""}`}>
              {page.content.heading}
            </h1>
            {intro ? (
              <p className={`prose-pc mt-8 text-lg${hasEyebrow ? "" : " text-center"}`}>{intro}</p>
            ) : null}
          </div>
        </div>
      </section>

      <section className="border-b border-line/60 bg-night py-20 md:py-28">
        <div className="container-pc">
          <ArtistFeature artist={artist} role={page.content.artistRoleLabel} />
        </div>
      </section>

      <section className="bg-void py-20 md:py-28">
        <div className="container-pc">
          {cards.length > 0 ? (
            <>
              {teamGridTitle ? <SectionHeading title={teamGridTitle} /> : null}
              <div className={teamGridTitle ? "mt-12" : ""}>
                <TeamMasonry members={cards} />
              </div>
            </>
          ) : null}
        </div>
      </section>

      {processPhotos.length > 0 ? (
        <section className="border-t border-line/60 bg-night">
          <ProcessGallery
            photos={processPhotos}
            title={settings.content.processTitle}
            subtitle={settings.content.processSubtitle}
          />
        </section>
      ) : null}

      <section className="border-t border-line/60 bg-void py-20 md:py-28">
        <div className="container-pc">
          <SectionHeading title={page.content.creditsTitle} />
          <dl className="mt-12 grid gap-x-12 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {page.content.credits.map((group) => (
              <div key={group.label} className="border-t border-line/60 pt-4">
                <dt className="eyebrow">{group.label}</dt>
                <dd className="mt-2 text-sm leading-relaxed text-starlight">
                  {group.people.join(" · ")}
                  {group.note ? (
                    <span className="mt-1 block text-xs text-muted">{group.note}</span>
                  ) : null}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </>
  );
}
