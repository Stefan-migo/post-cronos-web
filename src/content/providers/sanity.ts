import type { z } from "zod";
import type {
  ArtistDocument,
  ContentProvider,
  EscuadronaPageDocument,
  HomeDocument,
  NewsletterDocument,
  NewsletterPageDocument,
  ProcessPhotoDocument,
  ProjectDocument,
  RoomDocument,
  SiteSettings,
  TeamDocument,
} from "../types";
import { ContentContractError, ContentUnavailableError } from "../types";
import {
  artistDocumentSchema,
  escuadronaPageDocumentSchema,
  homeDocumentSchema,
  newsletterDocumentSchema,
  newsletterPageDocumentSchema,
  processPhotoDocumentSchema,
  projectDocumentSchema,
  roomDocumentSchema,
  siteSettingsDocumentSchema,
  teamDocumentSchema,
} from "../schemas";
import { findPublicEdition, selectPublicEditions } from "../newsletter-release";

/**
 * Sanity reads. Public content is fetched over the Sanity HTTP query API with
 * Next's fetch cache: a positive `revalidate` window plus one shared cache tag
 * (`sanity`) that the revalidation webhook invalidates on publish. Documents
 * are projected straight into the site contract shape and still pass through
 * Zod: a malformed document is a contract error, never a broken page.
 */
export interface SanityProviderOptions {
  projectId: string;
  dataset: string;
  apiVersion: string;
  readToken?: string;
  revalidateSeconds?: number;
  fetchImpl?: typeof fetch;
  now?: () => Date;
}

const DEFAULT_REVALIDATE_SECONDS = 300;
const REQUEST_TIMEOUT_MS = 8000;
export const SANITY_CACHE_TAG = "sanity";

/** Cache key for every Sanity read; the webhook invalidates this tag. */
export function sanityTags(): string[] {
  return [SANITY_CACHE_TAG];
}

// ---------------------------------------------------------------------------
// GROQ projections. Each one outputs the site contract, so the Zod schemas
// stay the single description of editorial shape.
// ---------------------------------------------------------------------------

const HOME_QUERY = `*[_type == "homePage"][0]{
  _id, _updatedAt,
  "content": {
    title, tagline, projectIntro, journeyTitle, journeyIntro, roomsCtaLabel,
    teamTitle, teamIntro, teamCtaLabel, teamImageAlt,
    newsletterTitle, newsletterIntro, newsletterListTitle, newsletterCtaLabel,
    contactTitle, contactLede, contactMailtoLabel,
    heroImageAlt, seoTitle, seoDescription,
    "backgroundUrl": backgroundImage.asset->url,
    "helmetUrl": helmetImage.asset->url,
    "teamImageUrl": teamImage.asset->url
  }
}`;

const PROJECT_QUERY = `*[_type == "project"][0]{
  _id, _updatedAt,
  "content": {
    title, subtitle, description, venue, venueCaption, dateLabel, dateCaption, visitInfo,
    quote, quoteSource, closingLine,
    journeyImageAlt, sectionImageAlt,
    "journeyImageUrl": journeyImage.asset->url,
    "sectionImageUrl": sectionImage.asset->url
  }
}`;

const SITE_SETTINGS_QUERY = `*[_type == "siteSettings"][0]{
  _id, _updatedAt,
  "content": {
    title, contactEmail, instagramUrl, websiteUrl, footerCredit,
    processTitle, processSubtitle, roomNumberLabel,
    teamSeoTitle, newsletterSeoTitle, teamSeoDescription, newsletterSeoDescription,
    subscribeSuccessMessage,
    "sponsors": sponsors[]{ name, "logoUrl": logo.asset->url, logoAlt, url, position, visible }
  }
}`;

const ESCUADRONA_PAGE_QUERY = `*[_type == "escuadronaPage"][0]{
  _id, _updatedAt,
  "content": {
    eyebrow, heading, intro, artistRoleLabel, teamGridTitle, creditsTitle,
    backgroundAlt,
    "backgroundUrl": backgroundImage.asset->url,
    credits[]{ label, people, note }
  }
}`;

const NEWSLETTER_PAGE_QUERY = `*[_type == "newsletterPage"][0]{
  _id, _updatedAt,
  "content": {
    heading, intro, note, archiveTitle, heroImageAlt, archiveCountTemplate,
    archiveEmptyTitle, archiveEmptyBody, editionReadLabel, editionBackLabel,
    editionContinueLabel, editionClosingNote, editionManagePrompt, editionManageLabel,
    "heroImageUrl": heroImage.asset->url
  }
}`;

const ARTIST_QUERY = `*[_type == "artist"][0]{
  _id, _updatedAt,
  "content": {
    name, bio, imageAlt, websiteUrl,
    "imageUrl": image.asset->url
  }
}`;

const ROOMS_QUERY = `*[_type == "room"] | order(position asc, _id asc){
  _id, _updatedAt,
  "slug": slug.current,
  "content": {
    title, summary, number, processTitle, processSubtitle, processEmptyMessage, showProcess,
    position, imageAlt,
    "imageUrl": image.asset->url,
    "imageWidth": image.asset->metadata.dimensions.width,
    "imageHeight": image.asset->metadata.dimensions.height
  }
}`;

const TEAM_QUERY = `*[_type == "teamMember"] | order(position asc, _id asc){
  _id, _updatedAt,
  "content": {
    name, role, statement, cardRatio, websiteUrl, socialUrl, featured, position,
    imageAlt,
    "imageUrl": image.asset->url,
    "imageWidth": image.asset->metadata.dimensions.width,
    "imageHeight": image.asset->metadata.dimensions.height
  }
}`;

const PROCESS_PHOTOS_QUERY = `*[_type == "processPhoto"] | order(position asc, _id asc){
  _id, _updatedAt,
  "content": {
    title, caption, credit, position, imageAlt,
    "imageUrl": image.asset->url,
    "imageWidth": image.asset->metadata.dimensions.width,
    "imageHeight": image.asset->metadata.dimensions.height,
    "roomSlug": room->slug.current
  }
}`;

const NEWSLETTERS_QUERY = `*[_type == "newsletterEdition"] | order(_id asc){
  _id, _updatedAt,
  "slug": slug.current,
  "content": {
    title, excerpt, releasedAt, sentAt, coverAlt, seoTitle, seoDescription,
    "coverUrl": cover.asset->url,
    "body": body[]{
      ...,
      _type == "newsletterImage" => {
        "src": asset->url,
        "width": asset->metadata.dimensions.width,
        "height": asset->metadata.dimensions.height,
        alt, caption, credit
      },
      _type == "newsletterGallery" => {
        columns,
        "images": images[]{
          "src": asset->url,
          "width": asset->metadata.dimensions.width,
          "height": asset->metadata.dimensions.height,
          alt, caption, credit
        }
      }
    }
  }
}`;

// ---------------------------------------------------------------------------
// Mapping helpers
// ---------------------------------------------------------------------------

const DOCUMENT_ID = /^[a-z0-9][a-z0-9-]*$/;

/**
 * Sanity document ids are opaque (`room-la-distopia`, a UUID, or a draft id).
 * The site contract wants a stable lowercase identifier, so the provider
 * derives one deterministically instead of asking editors to type a second id.
 */
export function toDocumentId(rawId: string): string {
  const normalized = rawId
    .replace(/^drafts\./, "")
    .replace(/^versions\./, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const base = normalized.length > 0 ? normalized : "document";
  const candidate = DOCUMENT_ID.test(base) ? base : `d-${base}`;
  return candidate.slice(0, 120);
}

/** GROQ returns `null` for absent optional fields; Zod optional fields want the key gone. */
export function stripNulls(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripNulls);
  if (value !== null && typeof value === "object") {
    const output: Record<string, unknown> = {};
    for (const [key, inner] of Object.entries(value as Record<string, unknown>)) {
      if (inner === null || inner === undefined) continue;
      output[key] = stripNulls(inner);
    }
    return output;
  }
  return value;
}

function portableTextToBlocks(raw: unknown): unknown[] {
  if (!Array.isArray(raw)) return [];
  const blocks: unknown[] = [];
  let pendingList: string[] | null = null;

  const flushList = () => {
    if (pendingList && pendingList.length > 0) blocks.push({ kind: "list", items: pendingList });
    pendingList = null;
  };

  for (const item of raw) {
    if (item === null || typeof item !== "object") continue;
    const node = item as Record<string, unknown>;
    const type = node._type;

    if (type === "newsletterImage") {
      flushList();
      blocks.push({
        kind: "image",
        src: node.src,
        alt: node.alt,
        width: node.width,
        height: node.height,
        caption: node.caption ?? undefined,
        credit: node.credit,
      });
      continue;
    }

    if (type === "newsletterGallery") {
      flushList();
      const rawImages = Array.isArray(node.images) ? node.images : [];
      const images = rawImages
        .filter(
          (image): image is Record<string, unknown> =>
            image !== null && typeof image === "object",
        )
        .map((image) => {
          const caption =
            typeof image.caption === "string" && image.caption.trim().length > 0
              ? image.caption
              : undefined;
          return {
            src: image.src,
            alt: image.alt,
            width: image.width,
            height: image.height,
            ...(caption ? { caption } : {}),
            credit: image.credit,
          };
        });
      blocks.push({
        kind: "gallery",
        columns: Number(node.columns) === 2 ? 2 : 3,
        images,
      });
      continue;
    }

    if (type !== "block") continue;

    const children = Array.isArray(node.children) ? node.children : [];
    const text = children
      .map((child) =>
        child !== null && typeof child === "object"
          ? String((child as { text?: unknown }).text ?? "")
          : "",
      )
      .join("")
      .trim();
    if (text.length === 0) continue;

    const listItem = node.listItem;
    if (listItem === "bullet" || listItem === "number") {
      pendingList ??= [];
      pendingList.push(text);
      continue;
    }
    flushList();

    const style = node.style;
    if (style === "h2" || style === "h3" || style === "h4") blocks.push({ kind: "heading", text });
    else if (style === "blockquote") blocks.push({ kind: "quote", text });
    else blocks.push({ kind: "paragraph", text });
  }
  flushList();
  return blocks;
}

interface RawDocument {
  _id: string;
  _updatedAt?: string;
  slug?: string;
}

function envelope(raw: RawDocument, content: unknown): Record<string, unknown> {
  const document: Record<string, unknown> = {
    id: toDocumentId(raw._id),
    schemaVersion: 1,
    publishedAt: raw._updatedAt ?? null,
    content,
  };
  if (raw.slug) document.slug = raw.slug;
  return document;
}

function parseDocument<T extends z.ZodType>(schema: T, value: unknown, label: string): z.infer<T> {
  const result = schema.safeParse(value);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("; ");
    throw new ContentContractError(
      `Content document "${label}" does not satisfy the site contract.`,
      issues,
    );
  }
  return result.data as z.infer<T>;
}

function parseCollection<T extends z.ZodType>(schema: T, values: readonly unknown[], label: string) {
  const parsed = values.map((value, index) => parseDocument(schema, value, `${label}[${index}]`));
  return parsed as z.infer<T>[];
}

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

export function createSanityContentProvider(options: SanityProviderOptions): ContentProvider {
  const { projectId, dataset, apiVersion, readToken } = options;
  const revalidateSeconds = options.revalidateSeconds ?? DEFAULT_REVALIDATE_SECONDS;
  const fetchImpl = options.fetchImpl ?? fetch;
  const now = options.now ?? (() => new Date());

  async function query(groq: string, label: string): Promise<unknown> {
    const search = new URLSearchParams({ query: groq });
    const url = `https://${projectId}.api.sanity.io/v${apiVersion}/data/query/${dataset}?${search.toString()}`;
    const headers: Record<string, string> = { accept: "application/json" };
    if (readToken) headers.authorization = `Bearer ${readToken}`;

    let lastError: unknown;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const response = await fetchImpl(url, {
          headers,
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
          ...({ next: { revalidate: revalidateSeconds, tags: sanityTags() } } as object),
        } as RequestInit);
        if (!response.ok) {
          if ((response.status >= 500 || response.status === 429) && attempt === 0) continue;
          throw new ContentUnavailableError(
            `Sanity query "${label}" answered ${response.status}.`,
            "The CMS is unreachable; the site never falls back to seeds automatically.",
          );
        }
        const payload = (await response.json()) as { result?: unknown; error?: unknown };
        if (payload.error) {
          throw new ContentUnavailableError(
            `Sanity query "${label}" failed.`,
            JSON.stringify(payload.error).slice(0, 300),
          );
        }
        return payload.result;
      } catch (error) {
        lastError = error;
        if (error instanceof ContentUnavailableError) throw error;
        if (attempt === 0) continue;
      }
    }
    throw new ContentUnavailableError(
      `Sanity query "${label}" could not be completed.`,
      lastError instanceof Error ? lastError.message : undefined,
    );
  }

  async function fetchSingleton<T extends z.ZodType>(
    groq: string,
    schema: T,
    label: string,
    mapContent?: (content: unknown) => unknown,
  ): Promise<z.infer<T>> {
    const raw = await query(groq, label);
    if (raw === null || raw === undefined) {
      throw new ContentContractError(
        `Content document "${label}" is missing from the CMS.`,
        "Singletons (siteSettings, homePage, project, escuadronaPage, newsletterPage, artist) must exist and be published.",
      );
    }
    const document = raw as RawDocument & { content?: unknown };
    const content = mapContent ? mapContent(document.content) : stripNulls(document.content);
    return parseDocument(schema, envelope(document, content), label);
  }

  async function fetchCollection<T extends z.ZodType>(
    groq: string,
    schema: T,
    label: string,
    mapContent?: (content: unknown) => unknown,
  ): Promise<z.infer<T>[]> {
    const raw = await query(groq, label);
    if (!Array.isArray(raw)) {
      throw new ContentContractError(`Sanity query "${label}" did not return a list.`);
    }
    return parseCollection(
      schema,
      raw.map((entry) => {
        const document = entry as RawDocument & { content?: unknown };
        const content = mapContent ? mapContent(document.content) : stripNulls(document.content);
        return envelope(document, content);
      }),
      label,
    );
  }

  const mapNewsletterContent = (content: unknown): unknown => {
    if (content === null || typeof content !== "object") return content;
    const record = { ...(content as Record<string, unknown>) };
    record.body = portableTextToBlocks(record.body);
    return stripNulls(record);
  };

  return {
    source: "sanity",

    getHomeContent(): Promise<HomeDocument> {
      return fetchSingleton(HOME_QUERY, homeDocumentSchema, "homePage");
    },

    getProject(): Promise<ProjectDocument> {
      return fetchSingleton(PROJECT_QUERY, projectDocumentSchema, "project");
    },

    getEscuadronaPage(): Promise<EscuadronaPageDocument> {
      return fetchSingleton(ESCUADRONA_PAGE_QUERY, escuadronaPageDocumentSchema, "escuadronaPage");
    },

    getNewsletterPage(): Promise<NewsletterPageDocument> {
      return fetchSingleton(NEWSLETTER_PAGE_QUERY, newsletterPageDocumentSchema, "newsletterPage");
    },

    listRooms(): Promise<RoomDocument[]> {
      return fetchCollection(ROOMS_QUERY, roomDocumentSchema, "room");
    },

    listTeam(): Promise<TeamDocument[]> {
      return fetchCollection(TEAM_QUERY, teamDocumentSchema, "teamMember");
    },

    getArtist(): Promise<ArtistDocument> {
      return fetchSingleton(ARTIST_QUERY, artistDocumentSchema, "artist");
    },

    listProcessPhotos(): Promise<ProcessPhotoDocument[]> {
      return fetchCollection(PROCESS_PHOTOS_QUERY, processPhotoDocumentSchema, "processPhoto");
    },

    getSiteSettings(): Promise<SiteSettings> {
      return fetchSingleton(SITE_SETTINGS_QUERY, siteSettingsDocumentSchema, "siteSettings");
    },

    async listPublicNewsletters(at: Date = now()): Promise<NewsletterDocument[]> {
      const editions = await fetchCollection(
        NEWSLETTERS_QUERY,
        newsletterDocumentSchema,
        "newsletterEdition",
        mapNewsletterContent,
      );
      return selectPublicEditions(editions, at);
    },

    async getPublicNewsletterBySlug(
      slug: string,
      at: Date = now(),
    ): Promise<NewsletterDocument | null> {
      const editions = await fetchCollection(
        NEWSLETTERS_QUERY,
        newsletterDocumentSchema,
        "newsletterEdition",
        mapNewsletterContent,
      );
      return findPublicEdition(editions, slug, at);
    },
  };
}
