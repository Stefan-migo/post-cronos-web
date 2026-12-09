import type { Metadata } from "next";
import { getContentProvider } from "@/content";
import { EditionList } from "@/components/newsletter/edition-list";
import { SubscribeForm } from "@/components/newsletter/subscribe-form";
import { SectionHeading } from "@/components/ui/section-heading";
import { absoluteUrl } from "@/lib/navigation";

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
  const [home, editions, settings] = await Promise.all([
    provider.getHomeContent(),
    provider.listPublicNewsletters(),
    provider.getSiteSettings(),
  ]);

  return (
    <>
      <section className="border-b border-line/60 bg-void pb-16 pt-28 md:pb-24 md:pt-36">
        <div className="container-pc grid gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-20">
          <div>
            <SectionHeading index="—" eyebrow="Newsletter" title="Cartas desde 2060" />
            <p className="prose-pc mt-6">{home.content.newsletterIntro}</p>
          </div>
          <div className="lg:pt-6">
            <SubscribeForm source="newsletter-page" fallbackEmail={settings.content.contactEmail} />
            <p className="mt-6 text-xs leading-relaxed text-muted/80">
              La suscripción se confirma por correo. Hasta que confirmes el enlace, no recibís ninguna
              edición. El acceso con Google no es necesario y no otorga ningún permiso editorial.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-void py-20 md:py-28">
        <div className="container-pc">
          <div className="flex flex-col gap-3 md:flex-row md:items-baseline md:justify-between">
            <h2 className="display-md text-starlight">Archivo</h2>
            <p className="eyebrow">{editions.length} ediciones públicas</p>
          </div>
          <div className="mt-10">
            <EditionList editions={editions} titleAs="h3" />
          </div>
        </div>
      </section>
    </>
  );
}
