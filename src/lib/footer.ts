import type { SiteSettingsContent } from "@/content/types";

export type Sponsor = SiteSettingsContent["sponsors"][number];

/**
 * Verified destinations and institutional collaborators that belong to the
 * site shell. Sponsors are editorial and live in site settings, independent
 * from these three institutional partners.
 */
export const HANDCODE_URL = "https://handcode.handcode-site.workers.dev/";

export const INSTITUTIONAL_PARTNERS = ["Cabustra", "Hora French", "Museo Evita"] as const;

/**
 * Published sponsors, visible only, ordered by `position` ascending. Ties keep
 * the original editorial order, so sorting stays deterministic.
 */
export function publishedSponsors(
  settings: Pick<SiteSettingsContent, "sponsors">,
): Sponsor[] {
  return (settings.sponsors ?? [])
    .map((sponsor, index) => ({ sponsor, index }))
    .filter(({ sponsor }) => sponsor.visible === true)
    .sort(
      (a, b) => a.sponsor.position - b.sponsor.position || a.index - b.index,
    )
    .map(({ sponsor }) => sponsor);
}

/** Instagram URL when editorial configured one; blank or absent means hidden. */
export function instagramHref(
  settings: Pick<SiteSettingsContent, "instagramUrl">,
): string | null {
  const value = settings.instagramUrl?.trim();
  return value ? value : null;
}
