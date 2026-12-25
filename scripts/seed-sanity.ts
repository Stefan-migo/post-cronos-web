/**
 * Carga los seeds versionados del repo en Sanity de forma idempotente.
 *
 *   npm run seed:sanity
 *
 * Se ejecuta a través de `scripts/seed-sanity.mjs`, que empaqueta este entry
 * con esbuild usando el tsconfig del repo. Requiere:
 *
 *   NEXT_PUBLIC_SANITY_PROJECT_ID
 *   NEXT_PUBLIC_SANITY_DATASET
 *   NEXT_PUBLIC_SANITY_API_VERSION   (por defecto 2026-12-01)
 *   SANITY_API_WRITE_TOKEN
 *
 * Los singletons y las colecciones se escriben con `createOrReplace` e IDs
 * deterministas. Las imágenes con ruta relativa bajo `public/` se suben una vez
 * por ejecución con el cliente de escritura; las URLs https remotas se omiten
 * y se informan. Ninguna imagen se inventa y el token nunca se imprime.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { createClient, type SanityClient } from "@sanity/client";
import type { NewsletterBlock } from "@/content/types";
import { artistSeed } from "@/content/seeds/artist";
import { escuadronaPageSeed } from "@/content/seeds/escuadrona-page";
import { homeSeed } from "@/content/seeds/home";
import { newsletterPageSeed } from "@/content/seeds/newsletter-page";
import { newsletterSeeds } from "@/content/seeds/newsletters";
import { processPhotoSeeds } from "@/content/seeds/process-photos";
import { projectSeed } from "@/content/seeds/project";
import { roomSeeds } from "@/content/seeds/rooms";
import { siteSettingsSeed } from "@/content/seeds/site-settings";
import { teamSeeds } from "@/content/seeds/team";

const DEFAULT_API_VERSION = "2026-12-01";
const PUBLIC_DIR = path.resolve(process.cwd(), "public");

const SINGLETON_IDS = {
  siteSettings: "site-settings",
  homePage: "home-page",
  project: "project-post-cronos",
  escuadronaPage: "escuadrona-page",
  newsletterPage: "newsletter-page",
  artist: "artist-hora-french",
} as const;

interface SeedConfig {
  projectId: string;
  dataset: string;
  apiVersion: string;
  writeToken: string;
}

interface SeededDocument extends Record<string, unknown> {
  _id: string;
  _type: string;
}

function readConfig(): SeedConfig {
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID?.trim();
  const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET?.trim();
  const apiVersion =
    process.env.NEXT_PUBLIC_SANITY_API_VERSION?.trim() || DEFAULT_API_VERSION;
  const writeToken = process.env.SANITY_API_WRITE_TOKEN?.trim();

  const missing: string[] = [];
  if (!projectId) missing.push("NEXT_PUBLIC_SANITY_PROJECT_ID");
  if (!dataset) missing.push("NEXT_PUBLIC_SANITY_DATASET");
  if (!writeToken) missing.push("SANITY_API_WRITE_TOKEN");

  if (!projectId || !dataset || !writeToken || missing.length > 0) {
    console.error(
      [
        `[seed] Faltan variables de entorno de Sanity: ${missing.join(", ")}.`,
        "Definilas en .env.local (el script lo lee solo) o en el entorno, y reintentá.",
        "No se escribió ningún documento.",
      ].join("\n"),
    );
    process.exit(1);
  }

  return { projectId, dataset, apiVersion, writeToken };
}

function compact<T extends Record<string, unknown>>(value: T): T {
  const output: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (entry !== undefined) output[key] = entry;
  }
  return output as T;
}

/** `room-distopia` stays as-is; an unprefixed seed id gets the type prefix. */
function collectionId(prefix: string, seedId: string): string {
  return seedId.startsWith(`${prefix}-`) ? seedId : `${prefix}-${seedId}`;
}

class ImageUploader {
  private readonly cache = new Map<string, string>();
  readonly uploaded: string[] = [];
  readonly skippedRemote: string[] = [];

  constructor(private readonly client: SanityClient) {}

  async image(url: string | undefined): Promise<Record<string, unknown> | undefined> {
    if (!url) return undefined;

    if (/^https:\/\//i.test(url)) {
      if (!this.skippedRemote.includes(url)) {
        this.skippedRemote.push(url);
        console.warn(`[seed] imagen remota omitida (no se sube): ${url}`);
      }
      return undefined;
    }

    if (!url.startsWith("/") || url.startsWith("//")) {
      console.warn(`[seed] imagen con origen no soportado; se omite: ${url}`);
      return undefined;
    }

    let assetId = this.cache.get(url);
    if (!assetId) {
      const filePath = path.join(PUBLIC_DIR, url.replace(/^\/+/, ""));
      if (!filePath.startsWith(`${PUBLIC_DIR}${path.sep}`) || !existsSync(filePath)) {
        throw new Error(`No existe el archivo de imagen requerido por los seeds: public${url}`);
      }
      const filename = path.basename(filePath);
      const asset = await this.client.assets.upload("image", readFileSync(filePath), {
        filename,
      });
      assetId = asset._id;
      this.cache.set(url, assetId);
      this.uploaded.push(filename);
    }

    return {
      _type: "image",
      asset: { _type: "reference", _ref: assetId },
    };
  }
}

function portableTextBody(
  body: readonly NewsletterBlock[],
  seedId: string,
  imageBlocks: { skipped: number },
): Record<string, unknown>[] {
  const blocks: Record<string, unknown>[] = [];

  body.forEach((block, blockIndex) => {
    if (block.kind === "gallery") {
      imageBlocks.skipped += 1;
      console.warn(
        `[seed] ${seedId}: galería omitida (${block.images.length} imágenes); los seeds no traen galerías.`,
      );
      return;
    }

    if (block.kind === "image") {
      imageBlocks.skipped += 1;
      console.warn(
        `[seed] ${seedId}: bloque de imagen omitido (${block.src}); los seeds no traen imágenes de cuerpo.`,
      );
      return;
    }

    if (block.kind === "list") {
      block.items.forEach((item, itemIndex) => {
        blocks.push({
          _key: `${seedId}-${blockIndex}-${itemIndex}`,
          _type: "block",
          style: "normal",
          listItem: "bullet",
          level: 1,
          marks: [],
          markDefs: [],
          children: [
            {
              _key: `${seedId}-${blockIndex}-${itemIndex}-span`,
              _type: "span",
              text: item,
              marks: [],
            },
          ],
        });
      });
      return;
    }

    const style =
      block.kind === "heading" ? "h2" : block.kind === "quote" ? "blockquote" : "normal";
    blocks.push({
      _key: `${seedId}-${blockIndex}`,
      _type: "block",
      style,
      marks: [],
      markDefs: [],
      children: [
        {
          _key: `${seedId}-${blockIndex}-span`,
          _type: "span",
          text: block.text,
          marks: [],
        },
      ],
    });
  });

  return blocks;
}

async function buildDocuments(uploader: ImageUploader): Promise<{
  documents: SeededDocument[];
  skippedBodyImages: number;
}> {
  const documents: SeededDocument[] = [];

  const settings = siteSettingsSeed.content;
  const sponsorDocs = await Promise.all(
    settings.sponsors.map(async (sponsor, index) =>
      compact({
        _key: `sponsor-${index + 1}`,
        _type: "sponsor",
        name: sponsor.name,
        logo: await uploader.image(sponsor.logoUrl),
        logoAlt: sponsor.logoAlt,
        url: sponsor.url,
        position: sponsor.position,
        visible: sponsor.visible,
      }),
    ),
  );
  documents.push({
    _id: SINGLETON_IDS.siteSettings,
    _type: "siteSettings",
    ...compact({
      title: settings.title,
      contactEmail: settings.contactEmail,
      instagramUrl: settings.instagramUrl,
      websiteUrl: settings.websiteUrl,
      footerCredit: settings.footerCredit,
      processTitle: settings.processTitle,
      processSubtitle: settings.processSubtitle,
      roomNumberLabel: settings.roomNumberLabel,
      teamSeoTitle: settings.teamSeoTitle,
      newsletterSeoTitle: settings.newsletterSeoTitle,
      teamSeoDescription: settings.teamSeoDescription,
      newsletterSeoDescription: settings.newsletterSeoDescription,
      subscribeSuccessMessage: settings.subscribeSuccessMessage,
      sponsors: sponsorDocs,
    }),
  });

  const home = homeSeed.content;
  documents.push({
    _id: SINGLETON_IDS.homePage,
    _type: "homePage",
    ...compact({
      title: home.title,
      tagline: home.tagline,
      projectIntro: home.projectIntro,
      journeyTitle: home.journeyTitle,
      journeyIntro: home.journeyIntro,
      roomsCtaLabel: home.roomsCtaLabel,
      teamTitle: home.teamTitle,
      teamIntro: home.teamIntro,
      teamCtaLabel: home.teamCtaLabel,
      teamImage: await uploader.image(home.teamImageUrl),
      teamImageAlt: home.teamImageAlt,
      newsletterTitle: home.newsletterTitle,
      newsletterIntro: home.newsletterIntro,
      newsletterListTitle: home.newsletterListTitle,
      newsletterCtaLabel: home.newsletterCtaLabel,
      contactTitle: home.contactTitle,
      contactLede: home.contactLede,
      contactMailtoLabel: home.contactMailtoLabel,
      backgroundImage: await uploader.image(home.backgroundUrl),
      helmetImage: await uploader.image(home.helmetUrl),
      heroImageAlt: home.heroImageAlt,
      seoTitle: home.seoTitle,
      seoDescription: home.seoDescription,
    }),
  });

  const project = projectSeed.content;
  documents.push({
    _id: SINGLETON_IDS.project,
    _type: "project",
    ...compact({
      title: project.title,
      subtitle: project.subtitle,
      description: project.description,
      venue: project.venue,
      venueCaption: project.venueCaption,
      dateLabel: project.dateLabel,
      dateCaption: project.dateCaption,
      visitInfo: project.visitInfo,
      quote: project.quote,
      quoteSource: project.quoteSource,
      closingLine: project.closingLine,
      journeyImage: await uploader.image(project.journeyImageUrl),
      journeyImageAlt: project.journeyImageAlt,
      sectionImage: await uploader.image(project.sectionImageUrl),
      sectionImageAlt: project.sectionImageAlt,
    }),
  });

  const escuadrona = escuadronaPageSeed.content;
  documents.push({
    _id: SINGLETON_IDS.escuadronaPage,
    _type: "escuadronaPage",
    ...compact({
      eyebrow: escuadrona.eyebrow,
      heading: escuadrona.heading,
      intro: escuadrona.intro,
      artistRoleLabel: escuadrona.artistRoleLabel,
      teamGridTitle: escuadrona.teamGridTitle,
      creditsTitle: escuadrona.creditsTitle,
      backgroundImage: await uploader.image(escuadrona.backgroundUrl),
      backgroundAlt: escuadrona.backgroundAlt,
      credits: escuadrona.credits.map((credit, index) =>
        compact({
          _key: `credit-${index + 1}`,
          _type: "creditGroup",
          label: credit.label,
          people: credit.people,
          note: credit.note,
        }),
      ),
    }),
  });

  const newsletterPage = newsletterPageSeed.content;
  documents.push({
    _id: SINGLETON_IDS.newsletterPage,
    _type: "newsletterPage",
    ...compact({
      heading: newsletterPage.heading,
      intro: newsletterPage.intro,
      note: newsletterPage.note,
      heroImage: await uploader.image(newsletterPage.heroImageUrl),
      heroImageAlt: newsletterPage.heroImageAlt,
      archiveTitle: newsletterPage.archiveTitle,
      archiveCountTemplate: newsletterPage.archiveCountTemplate,
      archiveEmptyTitle: newsletterPage.archiveEmptyTitle,
      archiveEmptyBody: newsletterPage.archiveEmptyBody,
      editionReadLabel: newsletterPage.editionReadLabel,
      editionBackLabel: newsletterPage.editionBackLabel,
      editionContinueLabel: newsletterPage.editionContinueLabel,
      editionClosingNote: newsletterPage.editionClosingNote,
      editionManagePrompt: newsletterPage.editionManagePrompt,
      editionManageLabel: newsletterPage.editionManageLabel,
    }),
  });

  const artist = artistSeed.content;
  documents.push({
    _id: SINGLETON_IDS.artist,
    _type: "artist",
    ...compact({
      name: artist.name,
      bio: artist.bio,
      image: await uploader.image(artist.imageUrl),
      imageAlt: artist.imageAlt,
      websiteUrl: artist.websiteUrl,
    }),
  });

  const roomIdBySlug = new Map<string, string>();
  for (const room of roomSeeds) {
    const id = collectionId("room", room.id);
    const content = room.content;
    if (room.slug) roomIdBySlug.set(room.slug, id);
    documents.push({
      _id: id,
      _type: "room",
      ...compact({
        title: content.title,
        number: content.number,
        slug: { _type: "slug", current: room.slug },
        summary: content.summary,
        image: await uploader.image(content.imageUrl),
        imageAlt: content.imageAlt,
        processTitle: content.processTitle,
        processSubtitle: content.processSubtitle,
        processEmptyMessage: content.processEmptyMessage,
        showProcess: content.showProcess,
        position: content.position,
      }),
    });
  }

  for (const member of teamSeeds) {
    const content = member.content;
    documents.push({
      _id: collectionId("team", member.id),
      _type: "teamMember",
      ...compact({
        name: content.name,
        role: content.role,
        statement: content.statement,
        image: await uploader.image(content.imageUrl),
        imageAlt: content.imageAlt,
        cardRatio: content.cardRatio,
        websiteUrl: content.websiteUrl,
        socialUrl: content.socialUrl,
        featured: content.featured,
        position: content.position,
      }),
    });
  }

  for (const photo of processPhotoSeeds) {
    const content = photo.content;
    let roomId: string | undefined;
    if (content.roomSlug) {
      roomId = roomIdBySlug.get(content.roomSlug);
      if (!roomId) {
        console.warn(
          `[seed] ${photo.id}: roomSlug "${content.roomSlug}" no coincide con ninguna sala; se omite la referencia.`,
        );
      }
    }
    documents.push({
      _id: collectionId("process", photo.id),
      _type: "processPhoto",
      ...compact({
        title: content.title,
        image: await uploader.image(content.imageUrl),
        imageAlt: content.imageAlt,
        caption: content.caption,
        credit: content.credit,
        room: roomId ? { _type: "reference", _ref: roomId } : undefined,
        position: content.position,
      }),
    });
  }

  const imageBlocks = { skipped: 0 };
  for (const edition of newsletterSeeds) {
    if (!edition.slug) {
      throw new Error(`La edición ${edition.id} no tiene slug; Sanity lo requiere.`);
    }
    const content = edition.content;
    const cover = await uploader.image(content.coverUrl);
    documents.push({
      _id: collectionId("newsletter", edition.id),
      _type: "newsletterEdition",
      ...compact({
        title: content.title,
        slug: { _type: "slug", current: edition.slug },
        excerpt: content.excerpt,
        cover,
        coverAlt: cover ? content.coverAlt : undefined,
        releasedAt: content.releasedAt,
        sentAt: content.sentAt,
        seoTitle: content.seoTitle,
        seoDescription: content.seoDescription,
        body: portableTextBody(content.body, edition.id, imageBlocks),
      }),
    });
  }

  return { documents, skippedBodyImages: imageBlocks.skipped };
}

async function main(): Promise<void> {
  const config = readConfig();
  const client = createClient({
    projectId: config.projectId,
    dataset: config.dataset,
    apiVersion: config.apiVersion,
    token: config.writeToken,
    useCdn: false,
  });

  const uploader = new ImageUploader(client);
  const { documents, skippedBodyImages } = await buildDocuments(uploader);

  const transaction = client.transaction();
  for (const document of documents) {
    // An edition that already exists keeps its send state (sentAt/sendRequestedAt).
    if (document._type === "newsletterEdition") transaction.createIfNotExists(document);
    else transaction.createOrReplace(document);
  }
  await transaction.commit();

  const counts = new Map<string, number>();
  for (const document of documents) {
    counts.set(document._type, (counts.get(document._type) ?? 0) + 1);
  }

  console.log("Seed de Sanity completo:");
  for (const [type, count] of [...counts.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    console.log(`  ${type}: ${count}`);
  }
  console.log(`  documentos escritos: ${documents.length}`);
  console.log(
    `  assets subidos: ${uploader.uploaded.length}${
      uploader.uploaded.length > 0 ? ` (${uploader.uploaded.join(", ")})` : ""
    }`,
  );
  console.log(`  URLs remotas omitidas: ${uploader.skippedRemote.length}`);
  for (const url of uploader.skippedRemote) console.log(`    - ${url}`);
  if (skippedBodyImages > 0) {
    console.log(`  bloques de imagen omitidos en newsletters: ${skippedBodyImages}`);
  }
}

main().catch((error: unknown) => {
  console.error(
    `[seed] Falló la carga a Sanity: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exit(1);
});
