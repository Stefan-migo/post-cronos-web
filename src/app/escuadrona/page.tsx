import type { Metadata } from "next";
import { getContentProvider } from "@/content";
import { credits } from "@/content/credits";
import { PLACEHOLDERS } from "@/content/seeds/provenance";
import { ArtistFeature } from "@/components/gallery/artist-feature";
import { ProcessGallery } from "@/components/gallery/process-gallery";
import { TeamMasonry } from "@/components/team/team-masonry";
import { PendingNote } from "@/components/ui/pending-note";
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
  const [home, artist, team, photos] = await Promise.all([
    provider.getHomeContent(),
    provider.getArtist(),
    provider.listTeam(),
    provider.listProcessPhotos(),
  ]);

  const pendingMembers = team.filter((member) => member.id in PLACEHOLDERS).length;
  const pendingMessage =
    pendingMembers > 0
      ? `${pendingMembers} de ${team.length} tarjetas muestran el rol confirmado por la ficha técnica, pero todavía no tienen statement ni retrato aprobados. Los nombres y roles provienen del dossier; no se agregaron personas.`
      : undefined;

  return (
    <>
      <section className="border-b border-line/60 bg-void pb-16 pt-28 md:pb-24 md:pt-36">
        <div className="container-pc">
          <p className="eyebrow">Hora French · Post-Cronos</p>
          <h1 className="display-xl mt-6 max-w-[14ch] text-starlight">Escuadrona</h1>
          <p className="prose-pc mt-8 text-lg">{home.content.teamIntro}</p>
        </div>
      </section>

      <section className="border-b border-line/60 bg-night py-20 md:py-28">
        <div className="container-pc">
          <ArtistFeature artist={artist} role="Dirección" />
        </div>
      </section>

      <section className="bg-void py-20 md:py-28">
        <div className="container-pc">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <SectionHeading
              index="01"
              eyebrow="El equipo"
              title="Quiénes construyen Post-Cronos"
              lede="Cada tarjeta se abre con clic, toque o teclado. Solo una puede estar abierta a la vez."
            />
            <p className="eyebrow md:text-right">{team.length} personas</p>
          </div>

          {team.length > 0 ? (
            <div className="mt-12">
              <TeamMasonry members={team} />
            </div>
          ) : (
            <p className="prose-pc mt-10">
              La nómina todavía no está publicada. Cuando esté aprobada, cada integrante aparece acá.
            </p>
          )}

          <PendingNote className="mt-10 max-w-2xl" message={pendingMessage} label="Contenido pendiente" />
        </div>
      </section>

      {/* The gallery owns its own section heading so the 0 / 1 / many states
          stay consistent; wrapping it again would duplicate the title. */}
      <section className="border-t border-line/60 bg-night">
        <ProcessGallery photos={photos} />
      </section>

      <section className="border-t border-line/60 bg-void py-20 md:py-28">
        <div className="container-pc">
          <SectionHeading index="03" eyebrow="Ficha técnica" title="Créditos" />
          <dl className="mt-12 grid gap-x-12 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {credits.map((group) => (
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
