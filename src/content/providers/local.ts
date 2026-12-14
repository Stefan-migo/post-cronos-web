import { z } from "zod";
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
import { ContentContractError } from "../types";
import {
  artistDocumentSchema,
  homeDocumentSchema,
  newsletterDocumentSchema,
  newsletterPageDocumentSchema,
  processPhotoDocumentSchema,
  projectDocumentSchema,
  roomDocumentSchema,
  siteSettingsDocumentSchema,
  escuadronaPageDocumentSchema,
  sortByPosition,
  teamDocumentSchema,
} from "../schemas";
import { artistSeed } from "../seeds/artist";
import { escuadronaPageSeed } from "../seeds/escuadrona-page";
import { fixtureNewsletters, fixtureProcessPhotos } from "../seeds/fixtures";
import { homeSeed } from "../seeds/home";
import { newsletterPageSeed } from "../seeds/newsletter-page";
import { newsletterSeeds } from "../seeds/newsletters";
import { processPhotoSeeds } from "../seeds/process-photos";
import { projectSeed } from "../seeds/project";
import { roomSeeds } from "../seeds/rooms";
import { siteSettingsSeed } from "../seeds/site-settings";
import { teamSeeds } from "../seeds/team";
import { selectPublicEditions, findPublicEdition } from "../newsletter-release";

/** Every document is validated at read time, even when it ships in the repo. */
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
  const parsed = values.map((value, index) =>
    parseDocument(schema, value, `${label}[${index}]`),
  );
  return parsed as z.infer<T>[];
}

export interface LocalProviderOptions {
  /** Development-only fixtures. Enabled by `CONTENT_FIXTURES=1`. */
  fixtures?: boolean;
  now?: () => Date;
}

export function createLocalContentProvider(options: LocalProviderOptions = {}): ContentProvider {
  const useFixtures = options.fixtures ?? process.env.CONTENT_FIXTURES === "1";
  const now = options.now ?? (() => new Date());

  const processPhotos = useFixtures
    ? [...processPhotoSeeds, ...fixtureProcessPhotos]
    : processPhotoSeeds;
  const newsletters = useFixtures ? [...newsletterSeeds, ...fixtureNewsletters] : newsletterSeeds;

  return {
    source: "local",

    async getHomeContent(): Promise<HomeDocument> {
      return parseDocument(homeDocumentSchema, homeSeed, "home");
    },

    async getProject(): Promise<ProjectDocument> {
      return parseDocument(projectDocumentSchema, projectSeed, "project");
    },

    async getEscuadronaPage(): Promise<EscuadronaPageDocument> {
      return parseDocument(escuadronaPageDocumentSchema, escuadronaPageSeed, "escuadronaPage");
    },

    async getNewsletterPage(): Promise<NewsletterPageDocument> {
      return parseDocument(newsletterPageDocumentSchema, newsletterPageSeed, "newsletterPage");
    },

    async listRooms(): Promise<RoomDocument[]> {
      return sortByPosition(parseCollection(roomDocumentSchema, roomSeeds, "rooms"));
    },

    async listTeam(): Promise<TeamDocument[]> {
      return sortByPosition(parseCollection(teamDocumentSchema, teamSeeds, "team"));
    },

    async getArtist(): Promise<ArtistDocument> {
      return parseDocument(artistDocumentSchema, artistSeed, "artist");
    },

    async listProcessPhotos(): Promise<ProcessPhotoDocument[]> {
      return sortByPosition(
        parseCollection(processPhotoDocumentSchema, processPhotos, "processPhotos"),
      );
    },

    async getSiteSettings(): Promise<SiteSettings> {
      return parseDocument(siteSettingsDocumentSchema, siteSettingsSeed, "siteSettings");
    },

    async listPublicNewsletters(at: Date = now()): Promise<NewsletterDocument[]> {
      const validated = parseCollection(newsletterDocumentSchema, newsletters, "newsletters");
      return selectPublicEditions(validated, at);
    },

    async getPublicNewsletterBySlug(slug: string, at: Date = now()): Promise<NewsletterDocument | null> {
      const validated = parseCollection(newsletterDocumentSchema, newsletters, "newsletters");
      return findPublicEdition(validated, slug, at);
    },
  };
}
