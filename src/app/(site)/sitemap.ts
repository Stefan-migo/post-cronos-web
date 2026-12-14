import type { MetadataRoute } from "next";
import { getContentProvider } from "@/content";
import { siteOrigin } from "@/lib/navigation";

/**
 * Only publicly readable editions enter the sitemap. An unreleased edition is
 * never listed here, so the sitemap cannot be used to discover one.
 */
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const provider = getContentProvider();
  const [settings, editions, rooms] = await Promise.all([
    provider.getSiteSettings(),
    provider.listPublicNewsletters(),
    provider.listRooms(),
  ]);
  const origin = siteOrigin(settings.content.websiteUrl);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${origin}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${origin}/escuadrona`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${origin}/newsletter`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${origin}/privacidad`, changeFrequency: "yearly", priority: 0.2 },
  ];

  /* One entry per room (S19): the room pages are part of the public site. */
  const roomRoutes: MetadataRoute.Sitemap = rooms
    .filter((room): room is typeof room & { slug: string } => Boolean(room.slug))
    .map((room) => ({
      url: `${origin}/salas/${room.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    }));

  const editionRoutes: MetadataRoute.Sitemap = editions
    .filter((edition) => Boolean(edition.slug))
    .map((edition) => ({
      url: `${origin}/newsletter/${edition.slug}`,
      lastModified: edition.content.releasedAt ? new Date(edition.content.releasedAt) : undefined,
      changeFrequency: "yearly" as const,
      priority: 0.6,
    }));

  return [...staticRoutes, ...roomRoutes, ...editionRoutes];
}
