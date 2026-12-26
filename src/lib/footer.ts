import type { SiteSettingsContent } from "@/content/types";

export type Sponsor = SiteSettingsContent["sponsors"][number];

/**
 * Verified destinations and institutional collaborators that belong to the
 * site shell. Sponsors are editorial and live in site settings, independent
 * from these three institutional partners.
 */
export const HANDCODE_URL = "https://handcode.handcode-site.workers.dev/";

export interface InstitutionalPartner {
  name: string;
  src: string;
  height: string;
  /** Official site when the partner has one; the museum mark stays unlinked. */
  href?: string;
}

/** Institutional marks in the bottom bar, sized by optical weight. */
export const INSTITUTIONAL_PARTNERS: readonly InstitutionalPartner[] = [
  { name: "Cabustra", src: "/brand/cabustra.svg", height: "h-4", href: "https://cabustra.com/" },
  { name: "Hora French", src: "/brand/hora-french.svg", height: "h-3", href: "https://horafrench.com/" },
  { name: "Museo Evita", src: "/brand/museo-evita-blanco.svg", height: "h-7" },
];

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
