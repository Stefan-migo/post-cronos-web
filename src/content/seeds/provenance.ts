/**
 * Provenance of the initial content set.
 *
 * The dossier is an art-direction and content source, not a signed-off
 * editorial export. Everything that still needs human approval is listed here
 * instead of being invented, and the same inventory powers `npm run
 * check:launch`, which refuses to call this content launch-ready.
 *
 * Keys are stable document ids. Values say exactly what is missing.
 */
export const PLACEHOLDERS: Readonly<Record<string, string>> = {
  "team-hora-french":
    "Statement de tarjeta pendiente: el dossier solo aporta la biografía de artista (modelo `artist`).",
  "team-luz-novillo-corvalan": "Statement pendiente: el dossier aporta el rol, no la biografía.",
  "team-emilia-benzo": "Statement pendiente: el dossier aporta el rol, no la biografía.",
  "team-gaston-revol": "Statement pendiente: el dossier aporta el rol, no la biografía.",
  "team-daniel-santos": "Statement pendiente: el dossier aporta el rol, no la biografía.",
  "team-camila-jorquera-vocos": "Statement pendiente: el dossier aporta el rol, no la biografía.",
  "team-noe-de-los-pajaros": "Statement pendiente: el dossier aporta el rol, no la biografía.",
  "team-pablo-lavezzari": "Statement pendiente: el dossier aporta el rol, no la biografía.",
  "team-nicolas-cabral": "Statement pendiente: el dossier aporta el rol, no la biografía.",
  "team-natalia-fernandez": "Statement pendiente: el dossier aporta el rol, no la biografía.",
  "team-sebastian-ferrero": "Statement pendiente: el dossier aporta el rol, no la biografía.",
  "team-juan-pablo-peralta": "Statement pendiente: el dossier aporta el rol, no la biografía.",
  "team-federica-jachymiak": "Statement pendiente: el dossier aporta el rol, no la biografía.",
  "team-gino-trefilio": "Statement pendiente: el dossier aporta el rol, no la biografía.",
  "team-jorge-adalpi": "Statement pendiente: el dossier aporta el rol, no la biografía.",
  "team-lucas-aguirre": "Statement pendiente: el dossier aporta el rol, no la biografía.",
  "team-octavio-revol-molina": "Statement pendiente: el dossier aporta el rol, no la biografía.",
  "artist-hora-french": "Retrato oficial pendiente y derechos de imagen sin confirmar.",
  "project-post-cronos":
    "Sede y fecha provienen del dossier y `docs/content-models.md` pide confirmarlas antes de publicarlas. `visitInfo` no tiene fuente: no se inventan horarios.",
  "site-settings-2026": "Correo, dominio y redes citados en el dossier; falta confirmación operativa.",
};

/** Copy that is deliberately provisional and must not read as final content. */
export const PENDING_STATEMENT = "Statement pendiente de aprobación.";

/** Editorial text that still has to be written or approved. */
export const LAUNCH_BLOCKERS: readonly string[] = [
  "Statements y retratos de la Escuadrona (nómina, roles y derechos de imagen a confirmar).",
  "Fotografías del proceso con texto alternativo y crédito obligatorio.",
  "Imágenes de las tres salas.",
  "Confirmación de sede, julio de 2027, correo de contacto, dominio e Instagram.",
  "Licencia de la fotografía del campo estrellado: `public/hero/campo-estrellado.jpg` es el mismo archivo de stock que se había retirado, sólo renombrado. Confirmar su licencia o reemplazarlo por un campo generado propio.",
  "Derechos de las imágenes de obras citadas en el dossier y créditos de las fotografías del proceso.",
];

export function placeholderIds(): string[] {
  return Object.keys(PLACEHOLDERS).sort();
}

export function isPlaceholder(id: string): boolean {
  return id in PLACEHOLDERS;
}
