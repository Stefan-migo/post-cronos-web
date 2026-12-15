/**
 * Navigation and static labels — the only strings that belong to the site
 * shell rather than to editorial content.
 */
export const navigation = [
  { href: "/#muestra", label: "La muestra" },
  { href: "/escuadrona", label: "Escuadrona" },
  { href: "/newsletter", label: "Newsletter" },
  { href: "/#contacto", label: "Contacto" },
] as const;

export const heroActions = [
  { href: "/#muestra", label: "Conocé la muestra" },
  { href: "/newsletter", label: "Suscribite" },
] as const;

/**
 * Footer link groups. Contact details (email, social) come from site settings,
 * so they are rendered by the footer itself rather than listed here.
 */
export const footerNavGroups = [
  {
    title: "Explorar",
    links: [
      { href: "/#muestra", label: "La muestra" },
      { href: "/escuadrona", label: "Escuadrona" },
      { href: "/newsletter", label: "Newsletter" },
    ],
  },
  {
    title: "Suscripción",
    links: [
      { href: "/suscripcion", label: "Gestionar suscripción" },
      { href: "/privacidad", label: "Privacidad" },
    ],
  },
] as const;

export const contactTopics = [
  { value: "prensa", label: "Prensa" },
  { value: "sponsors", label: "Sponsors" },
  { value: "colaboraciones", label: "Colaboraciones" },
  { value: "otras", label: "Otras consultas" },
] as const;

export type ContactTopic = (typeof contactTopics)[number]["value"];

/**
 * Canonical origin. `NEXT_PUBLIC_SITE_URL` wins; otherwise the configured
 * editorial origin; otherwise localhost for development. Metadata, canonical
 * links and the sitemap all resolve through this one function.
 */
export function siteOrigin(configured?: string): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const candidate = fromEnv || configured || "http://localhost:3000";
  return candidate.replace(/\/+$/, "");
}

export function absoluteUrl(path: string, configured?: string): string {
  const origin = siteOrigin(configured);
  if (!path.startsWith("/")) return `${origin}/${path}`;
  return `${origin}${path}`;
}

/** True for absolute HTTPS URLs; used to tell editorial overrides from repo assets. */
export function isHttps(value: string): boolean {
  return /^https:\/\//.test(value);
}
