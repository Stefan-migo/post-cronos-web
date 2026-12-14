import type { z } from "zod";
import type {
  artistContentSchema,
  homeContentSchema,
  newsletterContentSchema,
  processPhotoContentSchema,
  projectContentSchema,
  roomContentSchema,
  siteSettingsContentSchema,
  escuadronaPageContentSchema,
  newsletterPageContentSchema,
  teamContentSchema,
  artistDocumentSchema,
  homeDocumentSchema,
  newsletterDocumentSchema,
  processPhotoDocumentSchema,
  projectDocumentSchema,
  roomDocumentSchema,
  siteSettingsDocumentSchema,
  escuadronaPageDocumentSchema,
  newsletterPageDocumentSchema,
  teamDocumentSchema,
} from "./schemas";

export type HomeContent = z.infer<typeof homeContentSchema>;
export type ProjectContent = z.infer<typeof projectContentSchema>;
export type RoomContent = z.infer<typeof roomContentSchema>;
export type TeamContent = z.infer<typeof teamContentSchema>;
export type ArtistContent = z.infer<typeof artistContentSchema>;
export type ProcessPhotoContent = z.infer<typeof processPhotoContentSchema>;
export type SiteSettingsContent = z.infer<typeof siteSettingsContentSchema>;
export type NewsletterContent = z.infer<typeof newsletterContentSchema>;
export type NewsletterBlock = NewsletterContent["body"][number];

export type HomeDocument = z.infer<typeof homeDocumentSchema>;
export type ProjectDocument = z.infer<typeof projectDocumentSchema>;
export type RoomDocument = z.infer<typeof roomDocumentSchema>;
export type TeamDocument = z.infer<typeof teamDocumentSchema>;
export type ArtistDocument = z.infer<typeof artistDocumentSchema>;
export type ProcessPhotoDocument = z.infer<typeof processPhotoDocumentSchema>;
export type SiteSettings = z.infer<typeof siteSettingsDocumentSchema>;
export type EscuadronaPageContent = z.infer<typeof escuadronaPageContentSchema>;
export type EscuadronaPageDocument = z.infer<typeof escuadronaPageDocumentSchema>;
export type NewsletterPageContent = z.infer<typeof newsletterPageContentSchema>;
export type NewsletterPageDocument = z.infer<typeof newsletterPageDocumentSchema>;
export type NewsletterDocument = z.infer<typeof newsletterDocumentSchema>;

/**
 * The single boundary every page consumes. Local seeds and the future HandCode
 * HTTP adapter both implement it; nothing above this line knows where content
 * came from.
 */
export interface ContentProvider {
  /** Name used in build logs and in the `/api/health/content` report. */
  readonly source: "local" | "sanity";
  getHomeContent(): Promise<HomeDocument>;
  getProject(): Promise<ProjectDocument>;
  getEscuadronaPage(): Promise<EscuadronaPageDocument>;
  getNewsletterPage(): Promise<NewsletterPageDocument>;
  listRooms(): Promise<RoomDocument[]>;
  listTeam(): Promise<TeamDocument[]>;
  getArtist(): Promise<ArtistDocument>;
  /** Empty means "no gallery yet": the component hides or degrades. */
  listProcessPhotos(): Promise<ProcessPhotoDocument[]>;
  getSiteSettings(): Promise<SiteSettings>;
  /** Only editions that already passed the release boundary. */
  listPublicNewsletters(now?: Date): Promise<NewsletterDocument[]>;
  getPublicNewsletterBySlug(slug: string, now?: Date): Promise<NewsletterDocument | null>;
}

export type ContentErrorCode =
  | "configuration"
  | "unavailable"
  | "contract"
  | "schema_version"
  | "not_found";

/** Errors the UI can render as a recoverable state, never as fake content. */
export class ContentError extends Error {
  readonly code: ContentErrorCode;
  readonly detail?: string;

  constructor(code: ContentErrorCode, message: string, detail?: string) {
    super(message);
    this.name = "ContentError";
    this.code = code;
    this.detail = detail;
  }
}

export class ContentConfigurationError extends ContentError {
  constructor(message: string, detail?: string) {
    super("configuration", message, detail);
    this.name = "ContentConfigurationError";
  }
}

export class ContentUnavailableError extends ContentError {
  constructor(message: string, detail?: string) {
    super("unavailable", message, detail);
    this.name = "ContentUnavailableError";
  }
}

export class ContentContractError extends ContentError {
  constructor(message: string, detail?: string) {
    super("contract", message, detail);
    this.name = "ContentContractError";
  }
}

export class IncompatibleSchemaVersionError extends ContentError {
  constructor(message: string, detail?: string) {
    super("schema_version", message, detail);
    this.name = "IncompatibleSchemaVersionError";
  }
}

export class ContentNotFoundError extends ContentError {
  constructor(message: string, detail?: string) {
    super("not_found", message, detail);
    this.name = "ContentNotFoundError";
  }
}
