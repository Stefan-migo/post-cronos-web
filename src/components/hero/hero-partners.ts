/**
 * Partner marks shown in the hero, sized by optical weight rather than by a
 * shared height: the Cabustra lockup is a dense stacked mark, the Hora French
 * signature is airy script and the Museo Evita crest is nearly square, so
 * matching their heights would make one of them read heavier than the others.
 *
 * Every destination is an official, verified site; the labels are the
 * accessible names of the links.
 */
export interface HeroPartner {
  src: string;
  label: string;
  href: string;
  height: string;
}

export const HERO_PARTNERS: readonly HeroPartner[] = [
  {
    src: "/brand/cabustra.svg",
    label: "Cabustra Entertainment",
    href: "https://cabustra.com/",
    height: "h-[4.25rem] md:h-20",
  },
  {
    src: "/brand/hora-french.svg",
    label: "Hora French",
    href: "https://horafrench.com/",
    height: "h-[2.625rem] md:h-12",
  },
  {
    src: "/brand/museo-evita-blanco.svg",
    label: "Museo Evita Palacio Ferreyra",
    href: "https://cultura.cba.gov.ar/museo-superior-de-bellas-artes-evita-palacio-ferreyra/",
    height: "h-11 md:h-16",
  },
];
