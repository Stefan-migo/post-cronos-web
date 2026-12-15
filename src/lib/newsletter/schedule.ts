import type { EmailProvider } from "./resend";
import { sendEdition, type SanitySendConfiguration } from "./send-edition";
import type { SubscriberStore } from "./store";

/**
 * Scheduler for newsletter editions on Sanity's Free plan.
 *
 * The editor leaves the edition as a draft and stamps `sendAt` +
 * `sendRequestedAt` from the Studio ("Programar edición"). Each cron run:
 *   1. finds drafts whose `sendAt` has passed and publishes them through the
 *      Sanity Actions API (validating required fields first, because the
 *      Actions API does not run Studio validation),
 *   2. finds published editions whose `sendAt` has passed and sends them with
 *      `sendEdition`, which claims `sentAt` atomically and is idempotent.
 *
 * Before sending, `releasedAt` is moved up to the send time when it is missing
 * or in the past: the public gate requires `sentAt <= releasedAt`, so a late
 * cron run must not leave the edition permanently hidden.
 */
export interface ScheduleDependencies {
  sanity: SanitySendConfiguration | null;
  store: SubscriberStore | null;
  email: EmailProvider | null;
  origin: string;
  tokenSecret: string | null;
  fetchImpl?: typeof fetch;
  now?: Date;
}

export interface ScheduleError {
  id: string;
  reason: string;
}

export type ScheduleStatus = "not_configured" | "ok" | "partial";

export interface ScheduleResult {
  status: ScheduleStatus;
  published: number;
  sent: number;
  failed: number;
  errors: ScheduleError[];
}

interface DueDraft {
  _id: string;
  _rev: string;
  title?: string | null;
  slug?: string | null;
  excerpt?: string | null;
  releasedAt?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  coverAlt?: string | null;
  hasCover?: boolean;
  body?: unknown;
}

interface DuePublished {
  _id: string;
  _rev?: string | null;
  slug?: string | null;
  releasedAt?: string | null;
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const REQUEST_TIMEOUT_MS = 8000;

const DUE_DRAFTS_QUERY = `*[_id in path("drafts.**") && _type == "newsletterEdition" && defined(sendRequestedAt) && defined(sendAt) && dateTime(sendAt) <= dateTime($now) && !defined(sentAt)]{
  _id, _rev, title, "slug": slug.current, excerpt, releasedAt, seoTitle, seoDescription, coverAlt,
  "hasCover": defined(cover),
  "body": body[]{_type, alt, caption, credit, columns, "images": images[]{alt, caption, credit}}
}`;

const DUE_PUBLISHED_QUERY = `*[_type == "newsletterEdition" && !(_id in path("drafts.**")) && defined(sendRequestedAt) && defined(sendAt) && dateTime(sendAt) <= dateTime($now) && !defined(sentAt)]{
  _id, _rev, "slug": slug.current, releasedAt
}`;

const PUBLISHED_STATE_QUERY = `*[_id in $ids]{ _id, sentAt }`;

function apiBase(sanity: SanitySendConfiguration): string {
  return `https://${sanity.projectId}.api.sanity.io/v${sanity.apiVersion}`;
}

function headers(sanity: SanitySendConfiguration): Record<string, string> {
  return {
    accept: "application/json",
    "content-type": "application/json",
    authorization: `Bearer ${sanity.writeToken}`,
  };
}

async function querySanity<T>(
  query: string,
  params: Record<string, unknown>,
  sanity: SanitySendConfiguration,
  fetchImpl: typeof fetch,
): Promise<T[]> {
  const search = new URLSearchParams({ query });
  for (const [key, value] of Object.entries(params)) search.set(key, JSON.stringify(value));
  const response = await fetchImpl(
    `${apiBase(sanity)}/data/query/${sanity.dataset}?${search.toString()}`,
    {
      method: "GET",
      headers: headers(sanity),
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    },
  );
  if (!response.ok) throw new Error(`Sanity query failed (${response.status}).`);
  const payload = (await safeJson(response)) as { result?: unknown; error?: unknown } | null;
  if (!payload || payload.error || !Array.isArray(payload.result)) {
    throw new Error("Sanity query failed.");
  }
  return payload.result as T[];
}

function nonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function validateDueDraft(draft: DueDraft): string | null {
  const title = draft.title ?? "";
  const slug = draft.slug ?? "";
  const excerpt = draft.excerpt ?? "";
  const seoTitle = draft.seoTitle ?? "";
  const seoDescription = draft.seoDescription ?? "";
  const releasedAt = draft.releasedAt ?? "";
  if (title.trim().length === 0 || title.length > 140) return "invalid_title";
  if (slug.length === 0 || slug.length > 120 || !SLUG_PATTERN.test(slug)) return "invalid_slug";
  if (excerpt.trim().length === 0 || excerpt.length > 400) return "invalid_excerpt";
  if (seoTitle.trim().length === 0 || seoTitle.length > 70) return "invalid_seo_title";
  if (seoDescription.trim().length === 0 || seoDescription.length > 180) return "invalid_seo_description";
  const bodyError = validateBodyNodes(draft.body);
  if (bodyError) return bodyError;
  if (draft.hasCover === true && !nonEmpty(draft.coverAlt)) return "missing_cover_alt";
  if (releasedAt.trim().length === 0 || Number.isNaN(Date.parse(releasedAt))) return "invalid_released_at";
  return null;
}

/** Mirrors the body constraints of the Studio schema (D6) that the Actions API skips. */
function validateBodyNodes(body: unknown): string | null {
  if (!Array.isArray(body) || body.length === 0) return "missing_body";
  if (body.length > 120) return "invalid_body";
  for (const node of body) {
    if (!node || typeof node !== "object") return "invalid_body";
    const value = node as {
      _type?: unknown;
      alt?: unknown;
      caption?: unknown;
      credit?: unknown;
      columns?: unknown;
      images?: unknown;
    };
    if (value._type === "block") continue;
    if (value._type === "newsletterImage") {
      if (!validImageMeta(value)) return "invalid_body";
      continue;
    }
    if (value._type === "newsletterGallery") {
      const columns = Number(value.columns);
      if (columns !== 2 && columns !== 3) return "invalid_body";
      if (!Array.isArray(value.images) || value.images.length < 2 || value.images.length > 9) {
        return "invalid_body";
      }
      for (const image of value.images) {
        if (!image || typeof image !== "object" || !validImageMeta(image as Record<string, unknown>)) {
          return "invalid_body";
        }
      }
      continue;
    }
    return "invalid_body";
  }
  return null;
}

function validImageMeta(value: Record<string, unknown>): boolean {
  const alt = value.alt;
  if (!nonEmpty(alt) || alt.length > 240) return false;
  const caption = value.caption;
  if (caption !== undefined && caption !== null) {
    if (typeof caption !== "string" || caption.length > 300) return false;
  }
  const credit = value.credit;
  if (credit !== undefined && credit !== null) {
    if (typeof credit !== "string" || credit.length > 160) return false;
  }
  return true;
}

async function publishDueDraft(
  draft: DueDraft,
  publishedId: string,
  sanity: SanitySendConfiguration,
  fetchImpl: typeof fetch,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  let response: Response;
  try {
    response = await fetchImpl(`${apiBase(sanity)}/data/actions/${sanity.dataset}`, {
      method: "POST",
      headers: headers(sanity),
      body: JSON.stringify({
        actions: [
          {
            actionType: "sanity.action.document.publish",
            draftId: draft._id,
            publishedId,
            ifDraftRevisionId: draft._rev,
          },
        ],
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    return { ok: false, reason: "publish_network_error" };
  }
  if (!response.ok) return { ok: false, reason: `publish_failed_${response.status}` };
  return { ok: true };
}

async function normalizeReleasedAt(
  edition: DuePublished,
  now: Date,
  sanity: SanitySendConfiguration,
  fetchImpl: typeof fetch,
): Promise<boolean> {
  const released = typeof edition.releasedAt === "string" ? Date.parse(edition.releasedAt) : Number.NaN;
  if (!Number.isNaN(released) && released >= now.getTime()) return true;
  try {
    const response = await fetchImpl(`${apiBase(sanity)}/data/mutate/${sanity.dataset}`, {
      method: "POST",
      headers: headers(sanity),
      body: JSON.stringify({
        mutations: [
          {
            patch: {
              id: edition._id,
              ...(typeof edition._rev === "string" && edition._rev.length > 0
                ? { ifRevisionID: edition._rev }
                : {}),
              set: { releasedAt: now.toISOString() },
            },
          },
        ],
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function runScheduledNewsletters(
  deps: ScheduleDependencies,
): Promise<ScheduleResult> {
  const { sanity, store, email } = deps;
  const empty = { published: 0, sent: 0, failed: 0, errors: [] as ScheduleError[] };
  if (!sanity || !store || !email) return { status: "not_configured", ...empty };

  const fetchImpl = deps.fetchImpl ?? fetch;
  const now = deps.now ?? new Date();
  const nowIso = now.toISOString();
  const errors: ScheduleError[] = [];
  let published = 0;
  let sent = 0;
  let failed = 0;

  const dueDrafts = await querySanity<DueDraft>(DUE_DRAFTS_QUERY, { $now: nowIso }, sanity, fetchImpl);
  const draftPublishedIds = dueDrafts
    .filter((draft) => typeof draft._id === "string" && typeof draft._rev === "string")
    .map((draft) => draft._id.replace(/^drafts\./, ""));
  const publishedStates = draftPublishedIds.length > 0
    ? await querySanity<{ _id: string; sentAt?: string | null }>(
        PUBLISHED_STATE_QUERY,
        { $ids: draftPublishedIds },
        sanity,
        fetchImpl,
      )
    : [];
  const alreadySentPublished = new Set(
    publishedStates.filter((state) => nonEmpty(state.sentAt)).map((state) => state._id),
  );
  for (const draft of dueDrafts) {
    if (typeof draft._id !== "string" || typeof draft._rev !== "string") {
      errors.push({ id: String(draft._id ?? "unknown"), reason: "invalid_draft" });
      continue;
    }
    const publishedId = draft._id.replace(/^drafts\./, "");
    if (alreadySentPublished.has(publishedId)) {
      errors.push({ id: draft._id, reason: "published_already_sent" });
      continue;
    }
    const invalid = validateDueDraft(draft);
    if (invalid) {
      errors.push({ id: draft._id, reason: invalid });
      continue;
    }
    const outcome = await publishDueDraft(draft, publishedId, sanity, fetchImpl);
    if (!outcome.ok) {
      errors.push({ id: draft._id, reason: outcome.reason });
      continue;
    }
    published += 1;
  }

  const duePublished = await querySanity<DuePublished>(
    DUE_PUBLISHED_QUERY,
    { $now: nowIso },
    sanity,
    fetchImpl,
  );
  for (const edition of duePublished) {
    if (
      typeof edition._id !== "string" ||
      typeof edition.slug !== "string" ||
      typeof edition._rev !== "string" ||
      edition._rev.length === 0
    ) {
      errors.push({ id: String(edition._id ?? "unknown"), reason: "invalid_published_edition" });
      continue;
    }
    const normalized = await normalizeReleasedAt(edition, now, sanity, fetchImpl);
    if (!normalized) {
      errors.push({ id: edition._id, reason: "released_at_update_failed" });
      continue;
    }
    const result = await sendEdition(
      { slug: edition.slug },
      {
        sanity,
        store,
        email,
        origin: deps.origin,
        tokenSecret: deps.tokenSecret,
        fetchImpl,
        now,
      },
    );
    switch (result.status) {
      case "sent":
        sent += result.sent;
        break;
      case "send_failed":
        sent += result.sent;
        failed += result.failed > 0 ? result.failed : 1;
        errors.push({ id: edition._id, reason: "send_failed" });
        break;
      case "already_sent":
        break;
      case "not_authorized":
        errors.push({ id: edition._id, reason: "not_authorized" });
        break;
      case "invalid_request":
        errors.push({ id: edition._id, reason: "invalid_request" });
        break;
      case "not_configured":
        return { status: "not_configured", published, sent, failed, errors };
    }
  }

  return {
    status: errors.length === 0 && failed === 0 ? "ok" : "partial",
    published,
    sent,
    failed,
    errors,
  };
}

async function safeJson(response: Response): Promise<unknown> {
  try {
    return (await response.json()) as unknown;
  } catch {
    return null;
  }
}
