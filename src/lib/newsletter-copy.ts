/**
 * Newsletter page copy defaults (S6): every optional `newsletterPage` field
 * falls back to the strings the delivered page already shows.
 */
export const DEFAULT_NEWSLETTER_HERO_IMAGE = "/newsletter/cartas-desde-2060.webp";
export const DEFAULT_ARCHIVE_COUNT_TEMPLATE = "{count} ediciones públicas";
export const DEFAULT_ARCHIVE_EMPTY_TITLE = "Archivo vacío";
export const DEFAULT_ARCHIVE_EMPTY_BODY =
  "Todavía no hay ediciones públicas. Cada edición aparece acá después de su envío por correo y de su liberación pública; mientras tanto no existe una URL que la exponga.";
export const DEFAULT_EDITION_READ_LABEL = "Leer edición";
export const DEFAULT_SUBSCRIBE_SUCCESS_MESSAGE =
  "Tu suscripción ha sido confirmada, recibirás novedades de Post-Cronos en tu correo.";

/**
 * Shared success copy for the active subscription state (S9). An absent or
 * blank Sanity value falls back to the default so the success card never
 * renders without text; a non-blank Sanity value overrides it.
 */
export function resolveSubscribeSuccessMessage(value?: string): string {
  return value?.trim() || DEFAULT_SUBSCRIBE_SUCCESS_MESSAGE;
}

/** Substitutes every `{count}` token, using the default template when absent. */
export function formatArchiveCount(template: string | undefined, count: number): string {
  const source = template?.trim() ? template : DEFAULT_ARCHIVE_COUNT_TEMPLATE;
  return source.replaceAll("{count}", String(count));
}
