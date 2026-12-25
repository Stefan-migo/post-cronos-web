import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getContentProvider } from "@/content";
import { ProcessGallery } from "@/components/gallery/process-gallery";
import { absoluteUrl } from "@/lib/navigation";
import { resolveRoomProcessSection, roomDisplayNumber } from "@/lib/rooms";

/**
 * One page per room (S19, S20). The slug is the room's own identifier, so the
 * URL cannot drift from the editorial collection; `dynamicParams` lets a room
 * the CMS publishes later render without a rebuild, and an unknown slug is a
 * plain 404.
 *
 * The process photographs are not copied into the page: they are the existing
 * `process-photos` collection, selected by the optional `roomSlug` on the
 * document and rendered with the shared gallery of La Escuadrona (S15). The
 * room toggle `showProcess` can hide the whole section without deleting photos.
 */
export const revalidate = 300;
export const dynamicParams = true;

export async function generateStaticParams() {
  const rooms = await getContentProvider().listRooms();
  return rooms
    .filter((room): room is typeof room & { slug: string } => Boolean(room.slug))
    .map((room) => ({ slug: room.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const provider = getContentProvider();
  const [rooms, settings] = await Promise.all([provider.listRooms(), provider.getSiteSettings()]);
  const room = rooms.find((item) => item.slug === slug);

  if (!room) {
    return { title: "Sala no disponible", robots: { index: false, follow: false } };
  }

  const origin = settings.content.websiteUrl;
  const canonical = absoluteUrl(`/salas/${room.slug}`, origin);
  const socialImage = room.content.imageUrl
    ? {
        url: absoluteUrl(room.content.imageUrl, origin),
        alt: room.content.imageAlt ?? room.content.title,
      }
    : undefined;

  return {
    title: { absolute: room.content.title },
    description: room.content.summary,
    alternates: { canonical },
    openGraph: {
      title: room.content.title,
      description: room.content.summary,
      url: canonical,
      type: "article",
      locale: "es_AR",
      ...(socialImage ? { images: [socialImage] } : {}),
    },
  };
}

export default async function RoomPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const provider = getContentProvider();
  const [rooms, photos, settings] = await Promise.all([
    provider.listRooms(),
    provider.listProcessPhotos(),
    provider.getSiteSettings(),
  ]);

  const index = rooms.findIndex((room) => room.slug === slug);
  const room = rooms[index];
  if (!room) notFound();

  const roomPhotos = photos.filter((photo) => photo.content.roomSlug === room.slug);
  const processSection = resolveRoomProcessSection({
    room: room.content,
    settings: settings.content,
    photos: roomPhotos,
  });
  const nextRoom = rooms.length > 1 ? rooms[(index + 1) % rooms.length] : undefined;
  const nextSlug = nextRoom?.slug;

  return (
    <article className="bg-void pb-20 md:pb-28">
      <header className="relative border-b border-line/60">
        <div className="relative aspect-[4/3] w-full overflow-hidden sm:aspect-[16/9] lg:aspect-[21/9]">
          {room.content.imageUrl ? (
            <Image
              src={room.content.imageUrl}
              alt={room.content.imageAlt ?? ""}
              fill
              preload
              sizes="100vw"
              className="object-cover object-center"
            />
          ) : null}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-void via-void/55 to-void/10"
          />
        </div>

        <div className="container-pc relative -mt-24 md:-mt-32">
          <Link href="/#muestra" className="eyebrow link-underline">
            ← El recorrido
          </Link>
          <p className="eyebrow mt-6 text-ember">
            {settings.content.roomNumberLabel} {roomDisplayNumber(room.content, index)}
          </p>
          <h1 className="display-lg mt-4 text-starlight">{room.content.title}</h1>
        </div>
      </header>

      <div className="container-pc mt-10 md:mt-14">
        <p className="prose-pc max-w-2xl text-lg text-starlight">{room.content.summary}</p>
      </div>

      {processSection.visible ? (
        <section className="border-t border-line/60 bg-night">
          <ProcessGallery
            photos={processSection.photos}
            title={processSection.title}
            subtitle={processSection.subtitle}
          />
        </section>
      ) : null}

      {nextSlug ? (
        <div className="container-pc">
          <nav aria-label="Recorrido" className="mt-4 border-t border-line/60 pt-10">
            <div className="sm:text-right">
              <p className="eyebrow">Siguiente sala</p>
              <Link
                href={`/salas/${nextSlug}`}
                className="link-underline mt-3 inline-flex items-center gap-3 font-display text-xl uppercase text-starlight md:text-2xl"
              >
                {nextRoom?.content.title}
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </nav>
        </div>
      ) : null}
    </article>
  );
}
