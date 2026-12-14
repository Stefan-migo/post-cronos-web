import { createHash } from "node:crypto";
import type { NewsletterBlock, NewsletterDocument } from "@/content/types";
import type { EmailProvider } from "./resend";
import { editionEmail } from "./mail";
import { normalizeEmail, type SubscriberStore } from "./store";
import { signToken } from "./tokens";

/** Server-only configuration: the write token never leaves this module's callers. */
export interface SanitySendConfiguration {
  projectId: string;
  dataset: string;
  apiVersion: string;
  writeToken: string;
}

export interface SendEditionDependencies {
  sanity: SanitySendConfiguration | null;
  store: SubscriberStore | null;
  email: EmailProvider | null;
  origin: string;
  tokenSecret: string | null;
  fetchImpl?: typeof fetch;
  now?: Date;
}

export type SendEditionResult =
  | { status: "not_configured" }
  | { status: "invalid_request" }
  | { status: "not_authorized" }
  | { status: "already_sent" }
  | { status: "sent"; sent: number; failed: 0 }
  | { status: "send_failed"; sent: number; failed: number };

interface RawEdition {
  _id: string;
  _rev?: string;
  title?: string | null;
  excerpt?: string | null;
  slug?: string | null;
  releasedAt?: string | null;
  sentAt?: string | null;
  sendRequestedAt?: string | null;
  coverUrl?: string | null;
  coverAlt?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  body?: unknown;
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const REQUEST_TIMEOUT_MS = 8000;

const EDITION_QUERY = `*[_type == "newsletterEdition" && slug.current == $slug][0]{
  _id, _rev,
  title, excerpt, releasedAt, sentAt, sendRequestedAt, coverAlt, seoTitle, seoDescription,
  "slug": slug.current,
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
}`;

/**
 * Server-side send flow for a newsletter edition.
 *
 * Authorization lives in Sanity: the Studio action (which requires an editor's
 * Sanity write session) stamps `sendRequestedAt` on the published document.
 * This module re-reads that document with the server write token, claims
 * `sentAt` atomically with the revision it read, and only then delivers through
 * Resend. No shared secret is ever bundled into the Studio browser code.
 */
export async function sendEdition(
  input: { slug: unknown },
  deps: SendEditionDependencies,
): Promise<SendEditionResult> {
  const slug = typeof input.slug === "string" ? input.slug.trim() : "";
  if (slug.length === 0 || slug.length > 120 || !SLUG_PATTERN.test(slug)) {
    return { status: "invalid_request" };
  }

  const { sanity, store, email } = deps;
  if (!sanity || !store || !email) return { status: "not_configured" };

  const fetchImpl = deps.fetchImpl ?? fetch;
  const now = deps.now ?? new Date();
  const nowIso = now.toISOString();

  try {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const edition = await readEdition(slug, sanity, fetchImpl);
      if (!edition || edition.slug !== slug) return { status: "not_authorized" };
      if (edition.sentAt) return { status: "already_sent" };
      if (!edition.sendRequestedAt) return { status: "not_authorized" };

      const claim = await claimEdition(edition, nowIso, sanity, fetchImpl);
      if (claim.kind === "conflict") {
        // Someone else touched the document between read and patch. Re-read
        // once and re-evaluate the guard before giving up.
        if (attempt === 0) continue;
        return { status: "send_failed", sent: 0, failed: 0 };
      }
      if (!claim.document || claim.document.sentAt !== nowIso) {
        return { status: "already_sent" };
      }

      return await deliver(edition, slug, deps, { email, store }, now, nowIso);
    }
  } catch {
    return { status: "send_failed", sent: 0, failed: 0 };
  }

  return { status: "send_failed", sent: 0, failed: 0 };
}

async function deliver(
  edition: RawEdition,
  slug: string,
  deps: SendEditionDependencies,
  configured: { email: EmailProvider; store: SubscriberStore },
  now: Date,
  nowIso: string,
): Promise<SendEditionResult> {
  let recipients: { email: string }[];
  try {
    recipients = await configured.store.listConfirmed();
  } catch {
    return { status: "send_failed", sent: 0, failed: 0 };
  }

  const document = toNewsletterDocument(edition, slug, nowIso);
  const origin = deps.origin.replace(/\/+$/, "");
  let sent = 0;
  let failed = 0;

  for (const recipient of recipients) {
    const address = normalizeEmail(recipient.email);
    if (!address) {
      failed += 1;
      continue;
    }
    try {
      const token = deps.tokenSecret
        ? signToken(address, "unsubscribe", deps.tokenSecret, now)
        : null;
      const unsubscribeUrl = token
        ? `${origin}/api/newsletter/unsubscribe?token=${encodeURIComponent(token)}`
        : `${origin}/suscripcion`;
      const idempotencyKey = createHash("sha256")
        .update(`edition-send:${slug}:${address}`)
        .digest("hex");
      await configured.email.send(
        editionEmail({
          to: address,
          edition: document,
          origin,
          unsubscribeUrl,
          idempotencyKey,
        }),
      );
      sent += 1;
    } catch {
      // Keep delivering to the rest: one bad address must not silence the run.
      failed += 1;
    }
  }

  if (failed > 0) return { status: "send_failed", sent, failed };
  return { status: "sent", sent, failed: 0 };
}

async function readEdition(
  slug: string,
  sanity: SanitySendConfiguration,
  fetchImpl: typeof fetch,
): Promise<RawEdition | null> {
  const search = new URLSearchParams({ query: EDITION_QUERY });
  search.set("$slug", JSON.stringify(slug));
  const response = await fetchImpl(
    `https://${sanity.projectId}.api.sanity.io/v${sanity.apiVersion}/data/query/${sanity.dataset}?${search.toString()}`,
    {
      method: "GET",
      headers: {
        accept: "application/json",
        authorization: `Bearer ${sanity.writeToken}`,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    },
  );
  if (!response.ok) throw new Error(`Sanity edition read failed (${response.status}).`);
  const payload = (await safeJson(response)) as { result?: unknown; error?: unknown } | null;
  if (!payload || payload.error) throw new Error("Sanity edition read failed.");
  const result = payload.result;
  if (!result || typeof result !== "object") return null;
  return result as RawEdition;
}

type ClaimOutcome =
  | { kind: "claimed"; document: RawEdition | null }
  | { kind: "conflict" };

async function claimEdition(
  edition: RawEdition,
  nowIso: string,
  sanity: SanitySendConfiguration,
  fetchImpl: typeof fetch,
): Promise<ClaimOutcome> {
  if (!edition._id || !edition._rev) throw new Error("Sanity edition has no id or revision.");
  const response = await fetchImpl(
    `https://${sanity.projectId}.api.sanity.io/v${sanity.apiVersion}/data/mutate/${sanity.dataset}?returnDocuments=true`,
    {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        authorization: `Bearer ${sanity.writeToken}`,
      },
      body: JSON.stringify({
        mutations: [
          {
            patch: {
              id: edition._id,
              ifRevisionID: edition._rev,
              setIfMissing: { sentAt: nowIso },
            },
          },
        ],
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    },
  );

  if (!response.ok) {
    const payload = (await safeJson(response)) as
      | { error?: { type?: string; description?: string } }
      | null;
    const errorType = payload?.error?.type ?? "";
    if (response.status === 409 || /revision/i.test(errorType)) {
      return { kind: "conflict" };
    }
    throw new Error(`Sanity edition claim failed (${response.status}).`);
  }

  const payload = (await safeJson(response)) as
    | { results?: { document?: RawEdition }[]; document?: RawEdition }
    | null;
  const document = payload?.results?.[0]?.document ?? payload?.document ?? null;
  return { kind: "claimed", document };
}

function toNewsletterDocument(
  edition: RawEdition,
  slug: string,
  sentAt: string,
): NewsletterDocument {
  const title = typeof edition.title === "string" ? edition.title : "";
  const excerpt = typeof edition.excerpt === "string" ? edition.excerpt : "";
  const coverUrl = typeof edition.coverUrl === "string" && edition.coverUrl.length > 0
    ? edition.coverUrl
    : undefined;
  const coverAlt = typeof edition.coverAlt === "string" && edition.coverAlt.length > 0
    ? edition.coverAlt
    : undefined;
  const releasedAt = typeof edition.releasedAt === "string" && edition.releasedAt.length > 0
    ? edition.releasedAt
    : undefined;

  return {
    id: slug,
    schemaVersion: 1,
    slug,
    publishedAt: null,
    content: {
      title,
      excerpt,
      body: portableTextToBlocks(edition.body),
      ...(coverUrl ? { coverUrl } : {}),
      ...(coverAlt ? { coverAlt } : {}),
      releasedAt,
      sentAt,
      seoTitle: typeof edition.seoTitle === "string" && edition.seoTitle.length > 0
        ? edition.seoTitle
        : title,
      seoDescription:
        typeof edition.seoDescription === "string" && edition.seoDescription.length > 0
          ? edition.seoDescription
          : excerpt,
    },
  };
}

/** Same Portable Text projection the public provider uses, kept local to the send path. */
function portableTextToBlocks(raw: unknown): NewsletterBlock[] {
  if (!Array.isArray(raw)) return [];
  const blocks: NewsletterBlock[] = [];
  let pendingList: string[] | null = null;

  const flushList = () => {
    if (pendingList && pendingList.length > 0) blocks.push({ kind: "list", items: pendingList });
    pendingList = null;
  };

  for (const item of raw) {
    if (item === null || typeof item !== "object") continue;
    const node = item as Record<string, unknown>;

    if (node._type === "newsletterImage") {
      flushList();
      const caption =
        typeof node.caption === "string" && node.caption.trim().length > 0
          ? node.caption
          : undefined;
      const credit =
        typeof node.credit === "string" && node.credit.trim().length > 0
          ? node.credit
          : undefined;
      blocks.push({
        kind: "image",
        src: typeof node.src === "string" ? node.src : "",
        alt: typeof node.alt === "string" ? node.alt : "",
        width: typeof node.width === "number" ? node.width : 1,
        height: typeof node.height === "number" ? node.height : 1,
        ...(caption ? { caption } : {}),
        ...(credit ? { credit } : {}),
      });
      continue;
    }

    if (node._type === "newsletterGallery") {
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
          const credit =
            typeof image.credit === "string" && image.credit.trim().length > 0
              ? image.credit
              : undefined;
          return {
            src: typeof image.src === "string" ? image.src : "",
            alt: typeof image.alt === "string" ? image.alt : "",
            width: typeof image.width === "number" ? image.width : 1,
            height: typeof image.height === "number" ? image.height : 1,
            ...(caption ? { caption } : {}),
            ...(credit ? { credit } : {}),
          };
        });
      blocks.push({
        kind: "gallery",
        columns: Number(node.columns) === 2 ? 2 : 3,
        images,
      });
      continue;
    }

    if (node._type !== "block") continue;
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

    if (node.listItem === "bullet" || node.listItem === "number") {
      pendingList ??= [];
      pendingList.push(text);
      continue;
    }
    flushList();

    const style = node.style;
    if (style === "h2" || style === "h3" || style === "h4") {
      blocks.push({ kind: "heading", text });
    } else if (style === "blockquote") {
      blocks.push({ kind: "quote", text });
    } else {
      blocks.push({ kind: "paragraph", text });
    }
  }
  flushList();
  return blocks;
}

async function safeJson(response: Response): Promise<unknown> {
  try {
    return (await response.json()) as unknown;
  } catch {
    return null;
  }
}
