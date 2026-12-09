import type { Metadata } from "next";
import Link from "next/link";
import { getContentProvider } from "@/content";
import { PLACEHOLDERS } from "@/content/seeds/provenance";
import { ContactForm } from "@/components/contact/contact-form";
import { HeroScene } from "@/components/hero/hero-scene";
import { EditionList } from "@/components/newsletter/edition-list";
import { SubscribeForm } from "@/components/newsletter/subscribe-form";
import { PendingNote } from "@/components/ui/pending-note";
import { SectionHeading } from "@/components/ui/section-heading";
import { absoluteUrl, contactTopics, isHttps } from "@/lib/navigation";

/** Editorial content is re-read so newsletter releases show up without a build. */
export const revalidate = 300;

const ROOM_ACCENTS = ["text-dystopia", "text-solar", "text-desire"] as const;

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
  const [home, project, rooms, team, editions, settings] = await Promise.all([
    provider.getHomeContent(),
    provider.getProject(),
    provider.listRooms(),
    provider.listTeam(),
    provider.listPublicNewsletters(),
    provider.getSiteSettings(),
  ]);

  const helmetOverride =
    home.content.helmetUrl && isHttps(home.content.helmetUrl) ? home.content.helmetUrl : undefined;
  const layerNote =
    process.env.NODE_ENV === "development" && !helmetOverride
      ? "Capa provisional: casco dibujado a la espera del original con transparencia."
      : undefined;

  return (
    <>
      <HeroScene
        tagline={home.content.tagline}
        eyebrow="Córdoba · 2060"
        helmetSrc={helmetOverride}
        layerNote={layerNote}
      />

      {/* 2. What Post-Cronos is, and the three rooms */}
      <section id="muestra" className="scroll-mt-24 border-t border-line/60 bg-void py-20 md:py-28">
        <div className="container-pc">
          <div className="grid gap-12 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] md:gap-16">
            <SectionHeading
              index="01"
              eyebrow="Qué es"
              title={project.content.title}
              lede={project.content.description.split(/\n{2,}/)[0]}
            />
            <div className="prose-pc md:pt-14">
              {paragraphs(project.content.description)
                .slice(1)
                .map((part) => (
                  <p key={part.slice(0, 24)}>{part}</p>
                ))}
            </div>
          </div>

          {(project.content.venue || project.content.dateLabel) && (
            <dl className="mt-14 grid gap-6 border-y border-line/60 py-8 sm:grid-cols-2 lg:grid-cols-4">
              {project.content.dateLabel ? (
                <div>
                  <dt className="eyebrow">Fecha</dt>
                  <dd className="mt-2 font-display text-xl uppercase text-starlight">
                    {project.content.dateLabel}
                  </dd>
                </div>
              ) : null}
              {project.content.venue ? (
                <div>
                  <dt className="eyebrow">Sede</dt>
                  <dd className="mt-2 font-display text-xl uppercase text-starlight">
                    {project.content.venue}
                  </dd>
                </div>
              ) : null}
              <div>
                <dt className="eyebrow">Salas</dt>
                <dd className="mt-2 font-display text-xl uppercase text-starlight">
                  {rooms.length} en recorrido
                </dd>
              </div>
              <div>
                <dt className="eyebrow">Escuadrona</dt>
                <dd className="mt-2 font-display text-xl uppercase text-starlight">
                  {team.length} personas
                </dd>
              </div>
            </dl>
          )}

          {project.content.visitInfo ? (
            <p className="prose-pc mt-8">{project.content.visitInfo}</p>
          ) : null}

          <PendingNote
            className="mt-8 max-w-2xl"
            message={PLACEHOLDERS["project-post-cronos"]}
            label="Datos a confirmar"
          />

          {rooms.length > 0 ? (
            <div className="mt-20">
              <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                <SectionHeading index="02" eyebrow="El recorrido" title="Tres salas, un loop" />
                <p className="prose-pc max-w-md text-sm md:text-right">{home.content.journeyIntro}</p>
              </div>

              <ol className="mt-12 grid gap-px overflow-hidden rounded-3xl border border-line bg-line md:grid-cols-3">
                {rooms.map((room, index) => {
                  const accent = ROOM_ACCENTS[index % ROOM_ACCENTS.length];
                  return (
                    <li key={room.id} className="group relative bg-void p-7 transition-colors hover:bg-night md:p-9">
                      <div className="flex items-baseline justify-between gap-4">
                        <span className={`font-display text-4xl ${accent}`}>
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="eyebrow">{room.slug}</span>
                      </div>
                      <h3 className="mt-8 font-display text-2xl uppercase leading-none text-starlight md:text-3xl">
                        {room.content.title}
                      </h3>
                      <p className="mt-4 text-sm leading-relaxed text-muted">{room.content.summary}</p>
                      <span
                        aria-hidden="true"
                        className={`absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 transition-transform duration-500 group-hover:scale-x-100 ${
                          index === 0 ? "bg-dystopia" : index === 1 ? "bg-solar" : "bg-desire"
                        }`}
                      />
                    </li>
                  );
                })}
              </ol>
            </div>
          ) : null}
        </div>
      </section>

      {/* 3. Escuadrona */}
      <section className="border-t border-line/60 bg-night py-20 md:py-28">
        <div className="container-pc grid gap-12 md:grid-cols-2 md:items-end md:gap-16">
          <SectionHeading index="03" eyebrow="Quiénes lo hacen" title="Escuadrona" level={2} />
          <div>
            <p className="text-lg leading-relaxed text-muted">{home.content.teamIntro}</p>
            <Link
              href="/escuadrona"
              className="mt-8 inline-flex items-center gap-3 rounded-full border border-line px-6 py-3 text-sm font-medium text-starlight transition-colors hover:border-ember hover:text-ember"
            >
              Conocé a la Escuadrona
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 4. Newsletter */}
      <section className="border-t border-line/60 bg-void py-20 md:py-28">
        <div className="container-pc grid gap-14 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-20">
          <div>
            <SectionHeading index="04" eyebrow="Newsletter" title="Cartas desde 2060" />
            <p className="prose-pc mt-6">{home.content.newsletterIntro}</p>
            <div className="mt-10">
              <SubscribeForm source="landing" fallbackEmail={settings.content.contactEmail} />
            </div>
          </div>
          <div>
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="eyebrow">Últimas ediciones</h3>
              <Link href="/newsletter" className="text-sm text-muted transition-colors hover:text-ember">
                Ver archivo
              </Link>
            </div>
            <div className="mt-5">
              <EditionList editions={editions.slice(0, 3)} />
            </div>
          </div>
        </div>
      </section>

      {/* 5. Contact */}
      <section id="contacto" className="scroll-mt-24 border-t border-line/60 bg-night py-20 md:py-28">
        <div className="container-pc grid gap-14 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-20">
          <div>
            <SectionHeading
              index="05"
              eyebrow="Contacto"
              title="Prensa, sponsors y colaboraciones"
              lede="Elegí el motivo y contanos qué necesitás. Leemos todo lo que llega."
            />
            <p className="mt-8 text-sm text-muted">
              También podés escribir a{" "}
              <a href={`mailto:${settings.content.contactEmail}`} className="link-underline text-starlight">
                {settings.content.contactEmail}
              </a>
              .
            </p>
          </div>
          <ContactForm topics={contactTopics} fallbackEmail={settings.content.contactEmail} />
        </div>
      </section>
    </>
  );
}
