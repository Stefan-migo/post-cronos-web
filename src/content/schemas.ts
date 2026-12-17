import { z } from "zod";

/**
 * Runtime contracts for every editorial document Post-Cronos consumes.
 *
 * These mirror the inventory in `docs/content-models.md` (v1) and are the only
 * place where editorial shape is allowed to be described. Providers validate
 * through them; components only ever receive already-validated data.
 *
 * Documented deviations from the inventory are marked `DEVIATION` and recorded
 * in `docs/DECISIONS.md`.
 */

export const SUPPORTED_SCHEMA_VERSION = 1 as const;

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const DOCUMENT_ID_PATTERN = /^[a-z0-9][a-z0-9-]*$/;

/** Slugs are identifiers, never titles. */
const slugField = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(SLUG_PATTERN, "lowercase letters, digits and single hyphens only");

/** Stable editorial identity, independent of title and slug. */
export const documentId = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(DOCUMENT_ID_PATTERN, "lowercase letters, digits and single hyphens only");

/** `required` alone does not reject blank strings, so blank is rejected here. */
export function requiredText(max: number) {
  return z.string().trim().min(1, "required").max(max, `at most ${max} characters`);
}

export function optionalText(max: number) {
  return z.string().trim().min(1, "must not be blank when present").max(max).optional();
}

export function requiredTextarea(max: number) {
  return requiredText(max);
}

const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/;

export const isoDateTime = z
  .string()
  .trim()
  .refine((value) => ISO_DATE_TIME.test(value) && !Number.isNaN(Date.parse(value)), {
    message: "expected an ISO 8601 date-time with an explicit offset or Z",
  });

export const optionalIsoDateTime = isoDateTime.optional();

export function isHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.length > 0;
  } catch {
    return false;
  }
}

/**
 * A public media reference is either an absolute HTTPS URL (Sanity's image CDN)
 * or a root-relative path to a file versioned in this repository. Protocol
 * relative `//host` values and traversal are rejected.
 */
export function isSitePath(value: string): boolean {
  if (!value.startsWith("/") || value.startsWith("//")) return false;
  if (value.includes("..") || value.includes("\\")) return false;
  return value.length > 1;
}

export const mediaUrl = z
  .string()
  .trim()
  .min(1)
  .max(2048)
  .refine((value) => isHttpsUrl(value) || isSitePath(value), {
    message: "expected an absolute https URL or a root-relative path",
  });

export const optionalMediaUrl = mediaUrl.optional();

export const webUrl = z
  .string()
  .trim()
  .min(1)
  .max(2048)
  .refine(isHttpsUrl, { message: "expected an absolute https URL" });

export const optionalWebUrl = webUrl.optional();

export const emailAddress = z
  .string()
  .trim()
  .min(3)
  .max(254)
  .refine((value) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value), {
    message: "expected a valid email address",
  });

/** Non-negative integer; order is ascending with ties broken by document id. */
export const position = z.number().int().min(0);

export const positiveInteger = z.number().int().min(1);

/**
 * Card size selector. Only two sizes render: `portrait` (3:4) and `square`
 * (1:1). `landscape` is kept in the contract because documents published
 * before the normalization still carry it; the card renders it as `square`
 * (see `components/team/card-ratio.ts`), so the grid never shows tiny cards.
 */
export const cardRatio = z.enum(["portrait", "square", "landscape"]);

export type CardRatio = z.infer<typeof cardRatio>;

// ---------------------------------------------------------------------------
// Documents
// ---------------------------------------------------------------------------

/**
 * The envelope every provider must satisfy, whether it reads seeds or HTTP.
 * `publishedAt` is `null` for local development content and a real timestamp
 * for anything that came from a CMS publication.
 */
export function documentSchema<TContent extends z.ZodType>(content: TContent) {
  return z.strictObject({
    id: documentId,
    schemaVersion: z.literal(SUPPORTED_SCHEMA_VERSION),
    slug: slugField.optional(),
    publishedAt: isoDateTime.nullable(),
    content,
  });
}

// ---------------------------------------------------------------------------
// home — singleton
// ---------------------------------------------------------------------------

export const homeContentSchema = z.strictObject({
  title: requiredText(100),
  tagline: requiredTextarea(240),
  projectIntro: requiredTextarea(1200),
  journeyTitle: requiredText(120),
  journeyIntro: requiredTextarea(500),
  roomsCtaLabel: requiredText(80),
  teamTitle: requiredText(120),
  teamIntro: requiredTextarea(500),
  teamCtaLabel: requiredText(120),
  /** Landing Escuadrona section photo (optional until HC-05 media exists). */
  teamImageUrl: optionalMediaUrl,
  teamImageAlt: optionalText(240),
  newsletterTitle: requiredText(120),
  newsletterIntro: requiredTextarea(400),
  newsletterListTitle: requiredText(120),
  newsletterCtaLabel: requiredText(80),
  contactTitle: requiredText(160),
  contactLede: requiredTextarea(600),
  contactMailtoLabel: requiredText(160),
  /**
   * DEVIATION: the inventory marks the four hero asset URLs required. They are
   * optional editorial overrides: absent means use the definitive local helmet
   * and star-field images, plus the repository brand vectors.
   * Tighten back to required once HC-05 media exists.
   */
  backgroundUrl: optionalMediaUrl,
  helmetUrl: optionalMediaUrl,
  symbolUrl: optionalMediaUrl,
  wordmarkUrl: optionalMediaUrl,
  heroImageAlt: requiredText(200),
  seoTitle: requiredText(70),
  seoDescription: requiredText(180),
});

// ---------------------------------------------------------------------------
// project — singleton
// ---------------------------------------------------------------------------

export const projectContentSchema = z.strictObject({
  title: requiredText(120),
  subtitle: optionalText(160),
  description: requiredTextarea(2000),
  venue: optionalText(160),
  venueCaption: requiredText(60),
  dateLabel: optionalText(120),
  dateCaption: requiredText(60),
  visitInfo: optionalText(600),
  journeyImageUrl: optionalMediaUrl,
  journeyImageAlt: optionalText(240),
  /** Section device: full-bleed background image for the "what it is" block. */
  sectionImageUrl: optionalMediaUrl,
  sectionImageAlt: optionalText(240),
  /** Pull quote and closing line of the "what it is" block. */
  quote: optionalText(240),
  quoteSource: optionalText(120),
  closingLine: optionalText(160),
});

// ---------------------------------------------------------------------------
// rooms — collection
// ---------------------------------------------------------------------------

export const roomContentSchema = z.strictObject({
  title: requiredText(100),
  number: optionalText(12),
  summary: requiredTextarea(600),
  /**
   * DEVIATION: the schema keeps these optional until the media library exists
   * (HC-05), but every seeded room ships all four so its page can render the
   * photograph without layout shift.
   */
  imageUrl: optionalMediaUrl,
  imageAlt: optionalText(240),
  imageWidth: positiveInteger.optional(),
  imageHeight: positiveInteger.optional(),
  processTitle: optionalText(120),
  processSubtitle: optionalText(300),
  processEmptyMessage: optionalText(300),
  position,
});

// ---------------------------------------------------------------------------
// team — collection
// ---------------------------------------------------------------------------

export const teamContentSchema = z.strictObject({
  name: requiredText(100),
  role: requiredText(160),
  statement: requiredTextarea(700),
  /** DEVIATION: optional until portraits are approved (HC-05). */
  imageUrl: optionalMediaUrl,
  imageAlt: optionalText(200),
  imageWidth: positiveInteger.optional(),
  imageHeight: positiveInteger.optional(),
  cardRatio,
  websiteUrl: optionalWebUrl,
  socialUrl: optionalWebUrl,
  featured: z.boolean(),
  position,
});

// ---------------------------------------------------------------------------
// artist — singleton (Hora French)
// ---------------------------------------------------------------------------

export const artistContentSchema = z.strictObject({
  name: requiredText(100),
  bio: requiredTextarea(1800),
  imageUrl: optionalMediaUrl,
  imageAlt: optionalText(200),
  websiteUrl: optionalWebUrl,
});

// ---------------------------------------------------------------------------
// processPhotos — collection
// ---------------------------------------------------------------------------

export const processPhotoContentSchema = z.strictObject({
  title: requiredText(120),
  imageUrl: mediaUrl,
  imageAlt: requiredText(240),
  imageWidth: positiveInteger,
  imageHeight: positiveInteger,
  caption: optionalText(300),
  credit: requiredText(160),
  /**
   * Room page the photograph belongs to (S20). Optional on purpose: a photo
   * without it belongs to no room page and still appears in the general
   * process gallery, so documents written before this field keep validating.
   */
  roomSlug: slugField.optional(),
  position,
});

// ---------------------------------------------------------------------------
// siteSettings — global
// ---------------------------------------------------------------------------

export const siteSettingsContentSchema = z.strictObject({
  title: requiredText(100),
  contactEmail: requiredText(254),
  instagramUrl: optionalWebUrl,
  websiteUrl: webUrl,
  footerCredit: optionalText(300),
  processTitle: requiredText(120),
  processSubtitle: optionalText(300),
  /** Prefix of the room number label ("Sala 01", "Sala 02"). */
  roomNumberLabel: requiredText(40),
  teamSeoTitle: requiredText(70),
  newsletterSeoTitle: requiredText(70),
  teamSeoDescription: requiredText(180),
  newsletterSeoDescription: requiredText(180),
});

// ---------------------------------------------------------------------------
// escuadronaPage — singleton (copy and credits of /escuadrona)
// ---------------------------------------------------------------------------

/**
 * Credits are not profiles (see seeds/team.ts): one entry per technical credit
 * line, kept in editorial order. `position` is implicit: array order wins.
 */
export const creditGroupSchema = z.strictObject({
  label: requiredText(160),
  people: z.array(requiredText(200)).min(1).max(20),
  note: optionalText(300),
});

export const escuadronaPageContentSchema = z.strictObject({
  eyebrow: requiredText(120),
  heading: requiredText(120),
  intro: requiredTextarea(500),
  artistRoleLabel: requiredText(120),
  teamGridTitle: requiredText(160),
  creditsTitle: requiredText(120),
  backgroundUrl: optionalMediaUrl,
  backgroundAlt: optionalText(240),
  credits: z.array(creditGroupSchema).min(1).max(60),
});

// ---------------------------------------------------------------------------
// newsletterPage — singleton (copy and labels of /newsletter)
// ---------------------------------------------------------------------------

export const newsletterPageContentSchema = z.strictObject({
  heading: requiredText(140),
  intro: requiredTextarea(400),
  note: requiredTextarea(400),
  heroImageUrl: optionalMediaUrl,
  heroImageAlt: optionalText(240),
  archiveTitle: requiredText(80),
  archiveCountTemplate: optionalText(80),
  archiveEmptyTitle: optionalText(80),
  archiveEmptyBody: optionalText(400),
  editionReadLabel: optionalText(80),
  editionBackLabel: requiredText(80),
  editionContinueLabel: requiredText(80),
  editionClosingNote: requiredTextarea(300),
  editionManagePrompt: requiredText(120),
  editionManageLabel: requiredText(120),
});

// ---------------------------------------------------------------------------
// newsletters — collection
// ---------------------------------------------------------------------------

/**
 * Body format is an open decision (HC-06). Until it is agreed the site accepts
 * a validated block union only: no HTML, no JSON hidden inside a textarea.
 */
export const newsletterBlockSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("paragraph"), text: requiredTextarea(2000) }),
  z.strictObject({ kind: z.literal("heading"), text: requiredText(160) }),
  z.strictObject({ kind: z.literal("quote"), text: requiredTextarea(600) }),
  z.strictObject({
    kind: z.literal("list"),
    items: z.array(requiredText(400)).min(1).max(20),
  }),
  // Credit is optional editorial attribution; dimensions prevent layout shift.
  z.strictObject({
    kind: z.literal("image"),
    src: mediaUrl,
    alt: requiredText(240),
    width: positiveInteger,
    height: positiveInteger,
    caption: optionalText(300),
    credit: optionalText(160),
  }),
  // Ordered photo grid (S43): 2 or 3 columns, 2 to 9 images, one shared caption line.
  z.strictObject({
    kind: z.literal("gallery"),
    columns: z.union([z.literal(2), z.literal(3)]),
    images: z
      .array(
        z.strictObject({
          src: mediaUrl,
          alt: requiredText(240),
          width: positiveInteger,
          height: positiveInteger,
          caption: optionalText(300),
          credit: optionalText(160),
        }),
      )
      .min(2)
      .max(9),
  }),
]);

export const newsletterContentSchema = z
  .strictObject({
    title: requiredText(140),
    excerpt: requiredTextarea(400),
    body: z.array(newsletterBlockSchema).min(1).max(120),
    coverUrl: optionalMediaUrl,
    coverAlt: optionalText(240),
    /**
     * Release boundary. An edition is publicly readable only when `releasedAt`
     * is present and in the past AND it was actually sent (`sentAt`), so an
     * approved-but-unsent draft can never leak. See `newsletter-release.ts`.
     */
    sentAt: optionalIsoDateTime,
    releasedAt: optionalIsoDateTime,
    seoTitle: requiredText(70),
    seoDescription: requiredText(180),
  })
  .refine((value) => value.coverUrl === undefined || value.coverAlt !== undefined, {
    message: "coverAlt is required when coverUrl is present",
    path: ["coverAlt"],
  });

// ---------------------------------------------------------------------------
// Document schemas
// ---------------------------------------------------------------------------

export const homeDocumentSchema = documentSchema(homeContentSchema);
export const projectDocumentSchema = documentSchema(projectContentSchema);
export const roomDocumentSchema = documentSchema(roomContentSchema);
export const teamDocumentSchema = documentSchema(teamContentSchema);
export const artistDocumentSchema = documentSchema(artistContentSchema);
export const processPhotoDocumentSchema = documentSchema(processPhotoContentSchema);
export const siteSettingsDocumentSchema = documentSchema(siteSettingsContentSchema);
export const escuadronaPageDocumentSchema = documentSchema(escuadronaPageContentSchema);
export const newsletterPageDocumentSchema = documentSchema(newsletterPageContentSchema);
export const newsletterDocumentSchema = documentSchema(newsletterContentSchema);

/** Editorially ordered collections: `position` ascending, ties broken by id. */
export function sortByPosition<T extends { id: string; content: { position: number } }>(
  documents: readonly T[],
): T[] {
  return [...documents].sort((a, b) => {
    const delta = a.content.position - b.content.position;
    return delta !== 0 ? delta : a.id.localeCompare(b.id);
  });
}
