import { z } from "zod";
import type {
  ArtistDocument,
  ContentProvider,
  HomeDocument,
  NewsletterDocument,
  ProcessPhotoDocument,
  ProjectDocument,
  RoomDocument,
  SiteSettings,
  TeamDocument,
} from "../types";
import {
  ContentConfigurationError,
  ContentContractError,
  ContentNotFoundError,
  ContentUnavailableError,
  IncompatibleSchemaVersionError,
} from "../types";
import {
  artistContentSchema,
  artistDocumentSchema,
  homeContentSchema,
  homeDocumentSchema,
  processPhotoContentSchema,
  processPhotoDocumentSchema,
  projectContentSchema,
  projectDocumentSchema,
  roomContentSchema,
  roomDocumentSchema,
  sortByPosition,
  teamContentSchema,
  teamDocumentSchema,
  SUPPORTED_SCHEMA_VERSION,
} from "../schemas";

/**
 * HTTP adapter for a published HandCode installation.
 *
 * Written against the shapes HandCode actually serves today
 * (`docs/handcode-integration.md`, evidence recorded in `odd/tasks/post-cronos-web.md` L5):
 *
 *   GET /api/cms/v1/singletons/{model} -> { data: { document_id, data, schema_version, published_at } }
 *   GET /api/cms/v1/content/{model}?limit=&offset=
 *       -> { data: [ { document_id, slug, data, schema_version, published_at } ],
 *            pagination: { limit, offset, total } }
 *   errors -> { code, message, requestId } with 404 NOT_FOUND, 400 INVALID_PAGINATION, 500 INTERNAL_ERROR
 *
 * The adapter validates rather than trusts: envelope shape, schema version,
 * content fields, then transforms into the site document the UI already knows.
 * A version it does not understand fails loudly instead of degrading.
 */

const MAX_PAGE_SIZE = 100;
const MAX_PAGES = 50;
const REQUEST_TIMEOUT_MS = 8000;
const TRANSIENT_RETRIES = 2;

const publishedItemSchema = z.object({
  document_id: z.string().min(1),
  slug: z.string().min(1).optional().nullable(),
  data: z.unknown(),
  schema_version: z.number().int(),
  published_at: z.string().min(1),
});

const listEnvelopeSchema = z.object({
  data: z.array(publishedItemSchema),
  pagination: z.object({
    limit: z.number().int(),
    offset: z.number().int(),
    total: z.number().int(),
  }),
});

const singletonEnvelopeSchema = z.object({
  data: publishedItemSchema,
});

const errorEnvelopeSchema = z.object({
  code: z.string(),
  message: z.string().optional(),
  requestId: z.string().optional(),
});

type PublishedItem = z.infer<typeof publishedItemSchema>;

export interface HandCodeProviderOptions {
  baseUrl: string;
  /** Seconds Next.js may reuse a cached response. Propagation TTL, not a rule. */
  revalidateSeconds?: number;
  fetchImpl?: typeof fetch;
}

function isTransient(status: number): boolean {
  return status >= 500 || status === 429;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function createHandCodeContentProvider(options: HandCodeProviderOptions): ContentProvider {
  const baseUrl = options.baseUrl.replace(/\/+$/, "");
  if (!baseUrl) {
    throw new ContentConfigurationError("HANDCODE_CMS_URL is empty.");
  }

  const revalidate = options.revalidateSeconds ?? 300;
  const fetchImpl = options.fetchImpl ?? fetch;

  async function request(path: string): Promise<unknown> {
    const url = `${baseUrl}${path}`;
    let lastError: unknown;

    for (let attempt = 0; attempt <= TRANSIENT_RETRIES; attempt += 1) {
      try {
        const response = await fetchImpl(url, {
          headers: { accept: "application/json" },
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
          next: { revalidate },
        } as RequestInit);

        if (response.ok) {
          return (await response.json()) as unknown;
        }

        if (response.status === 404) {
          const body = await safeJson(response);
          const parsed = errorEnvelopeSchema.safeParse(body);
          throw new ContentNotFoundError(
            `HandCode has no published snapshot at ${path}.`,
            parsed.success ? parsed.data.code : undefined,
          );
        }

        if (isTransient(response.status) && attempt < TRANSIENT_RETRIES) {
          await sleep(250 * (attempt + 1) ** 2);
          continue;
        }

        const body = await safeJson(response);
        const parsed = errorEnvelopeSchema.safeParse(body);
        throw new ContentContractError(
          `HandCode answered ${response.status} for ${path}.`,
          parsed.success ? `${parsed.data.code}${parsed.data.requestId ? ` (request ${parsed.data.requestId})` : ""}` : undefined,
        );
      } catch (error) {
        if (error instanceof ContentNotFoundError || error instanceof ContentContractError) {
          const status = (error as { status?: number }).status;
          if (!(typeof status === "number" && isTransient(status)) || attempt === TRANSIENT_RETRIES) {
            throw error;
          }
        }
        lastError = error;
        if (attempt === TRANSIENT_RETRIES) break;
        await sleep(250 * (attempt + 1) ** 2);
      }
    }

    throw new ContentUnavailableError(
      `HandCode could not be reached at ${baseUrl}.`,
      lastError instanceof Error ? lastError.message : String(lastError),
    );
  }

  function assertSupportedVersion(item: PublishedItem, model: string): void {
    if (item.schema_version !== SUPPORTED_SCHEMA_VERSION) {
      throw new IncompatibleSchemaVersionError(
        `Model "${model}" answers with schema_version ${item.schema_version}; this site supports ${SUPPORTED_SCHEMA_VERSION}.`,
        "Add an adapter or migration before switching CONTENT_SOURCE to handcode.",
      );
    }
  }

  function transform<T extends z.ZodType>(
    item: PublishedItem,
    contentSchema: T,
    model: string,
  ): { id: string; schemaVersion: number; slug?: string; publishedAt: string; content: z.infer<T> } {
    assertSupportedVersion(item, model);
    const parsed = contentSchema.safeParse(item.data);
    if (!parsed.success) {
      const issues = parsed.error.issues
        .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
        .join("; ");
      throw new ContentContractError(
        `HandCode document "${item.document_id}" (${model}) does not satisfy the site contract.`,
        issues,
      );
    }
    return {
      id: item.document_id,
      schemaVersion: item.schema_version,
      slug: item.slug ?? undefined,
      publishedAt: item.published_at,
      content: parsed.data as z.infer<T>,
    };
  }

  async function getSingleton<T extends z.ZodType>(
    model: string,
    contentSchema: T,
  ): Promise<{ id: string; schemaVersion: number; publishedAt: string; content: z.infer<T> }> {
    const raw = await request(`/api/cms/v1/singletons/${model}`);
    const envelope = singletonEnvelopeSchema.safeParse(raw);
    if (!envelope.success) {
      throw new ContentContractError(
        `HandCode returned an unexpected singleton envelope for "${model}".`,
        envelope.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; "),
      );
    }
    return transform(envelope.data.data, contentSchema, model);
  }

  async function listCollection<T extends z.ZodType>(
    model: string,
    contentSchema: T,
  ): Promise<ReturnType<typeof transform<T>>[]> {
    const items: PublishedItem[] = [];
    let offset = 0;

    for (let page = 0; page < MAX_PAGES; page += 1) {
      const raw = await request(
        `/api/cms/v1/content/${model}?limit=${MAX_PAGE_SIZE}&offset=${offset}`,
      );
      const envelope = listEnvelopeSchema.safeParse(raw);
      if (!envelope.success) {
        throw new ContentContractError(
          `HandCode returned an unexpected list envelope for "${model}".`,
          envelope.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; "),
        );
      }

      const { data, pagination } = envelope.data;
      items.push(...data);
      if (data.length === 0 || items.length >= pagination.total) break;
      offset = pagination.offset + data.length;
    }

    return items.map((item) => transform(item, contentSchema, model));
  }

  return {
    source: "handcode",

    async getHomeContent(): Promise<HomeDocument> {
      const document = await getSingleton("home", homeContentSchema);
      return homeDocumentSchema.parse({ ...document, slug: undefined }) as HomeDocument;
    },

    async getProject(): Promise<ProjectDocument> {
      const document = await getSingleton("project", projectContentSchema);
      return projectDocumentSchema.parse({ ...document, slug: undefined }) as ProjectDocument;
    },

    async listRooms(): Promise<RoomDocument[]> {
      const documents = await listCollection("rooms", roomContentSchema);
      return sortByPosition(
        documents.map((document) => roomDocumentSchema.parse(document) as RoomDocument),
      );
    },

    async listTeam(): Promise<TeamDocument[]> {
      const documents = await listCollection("team", teamContentSchema);
      return sortByPosition(
        documents.map((document) => teamDocumentSchema.parse(document) as TeamDocument),
      );
    },

    async getArtist(): Promise<ArtistDocument> {
      const document = await getSingleton("artist", artistContentSchema);
      return artistDocumentSchema.parse({ ...document, slug: undefined }) as ArtistDocument;
    },

    async listProcessPhotos(): Promise<ProcessPhotoDocument[]> {
      const documents = await listCollection("process-photos", processPhotoContentSchema);
      return sortByPosition(
        documents.map(
          (document) => processPhotoDocumentSchema.parse(document) as ProcessPhotoDocument,
        ),
      );
    },

    async getSiteSettings(): Promise<SiteSettings> {
      // `siteSettings` is a global. HandCode serves no globals endpoint yet.
      throw new ContentConfigurationError(
        "HandCode does not expose a globals endpoint yet, so siteSettings cannot be read over HTTP.",
        "Tracked as HC-02 in docs/handcode-integration.md. Keep CONTENT_SOURCE=local until it exists.",
      );
    },

    async listPublicNewsletters(): Promise<NewsletterDocument[]> {
      throw new ContentUnavailableError(
        "Newsletter editions cannot be read through the public API yet: HandCode has no release boundary, so an unreleased edition could travel to the browser.",
        "Tracked as HC-07 in docs/handcode-integration.md. Editions stay on the local provider until that gate exists.",
      );
    },

    async getPublicNewsletterBySlug(): Promise<NewsletterDocument | null> {
      throw new ContentUnavailableError(
        "Newsletter editions cannot be read through the public API yet: HandCode has no release boundary.",
        "Tracked as HC-07 in docs/handcode-integration.md.",
      );
    },
  };
}

async function safeJson(response: Response): Promise<unknown> {
  try {
    return (await response.json()) as unknown;
  } catch {
    return null;
  }
}
