import type { SiteSettings } from "../types";

/**
 * Source: dossier pages 11-12. Address, domain and social profiles are printed
 * on the dossier closing page as design copy, not as confirmed operations, so
 * they are flagged in `provenance.ts` and must be confirmed before launch.
 * `NEXT_PUBLIC_SITE_URL` overrides the canonical origin per environment.
 */
export const siteSettingsSeed: SiteSettings = {
  id: "site-settings-2026",
  schemaVersion: 1,
  publishedAt: null,
  content: {
    title: "Post-Cronos",
    contactEmail: "info@postcronos.com",
    websiteUrl: "https://www.postcronos.com",
    processTitle: "Proceso",
    processSubtitle: "",
    roomNumberLabel: "Sala",
    footerCredit: "Una muestra de Hora French. Una producción de Cabustra Entertainment.",
    subscribeSuccessMessage:
      "Tu suscripción ha sido confirmada, recibirás novedades de Post-Cronos en tu correo.",
    sponsors: [],
    teamSeoTitle: "Escuadrona — Post-Cronos",
    newsletterSeoTitle: "Newsletter — Post-Cronos",
    teamSeoDescription:
      "El equipo que construye Post-Cronos: dirección, curaduría, producción, escenografía y tecnología, con Hora French y la galería del proceso.",
    newsletterSeoDescription:
      "Archivo de ediciones del newsletter de Post-Cronos y suscripción para recibir las próximas entregas.",
  },
};
