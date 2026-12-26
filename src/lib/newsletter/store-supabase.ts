import type { SubscriberRecord, SubscriberStore, SubscriberStatus } from "./store";

/** Server-only adapter: never import this module into a client component. */
export interface SupabaseConfiguration {
  url: string;
  serviceRoleKey: string;
}

interface SupabaseRow {
  email: string;
  status: SubscriberStatus;
  consent_text: string;
  consent_version: string;
  requested_at: string;
  confirmed_at: string | null;
  unsubscribed_at: string | null;
  bounced_at: string | null;
  welcome_sent_at: string | null;
  source: string;
}

/**
 * Supabase renamed its API keys in the dashboard: what used to be `service_role` is
 * now the "secret key" (`sb_secret_...`). Both names are accepted, newest first, so
 * a value copied straight from Settings → API works without translating it here.
 */
export function readSupabaseConfiguration(env: NodeJS.ProcessEnv = process.env): SupabaseConfiguration | null {
  const url = env.SUPABASE_URL?.trim();
  const secretKey = (env.SUPABASE_SECRET_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY)?.trim();
  return url && secretKey ? { url: url.replace(/\/+$/, ""), serviceRoleKey: secretKey } : null;
}

export interface SupabaseSubscriberStore extends SubscriberStore {
  claim(record: SubscriberRecord): Promise<SubscriberRecord | null>;
  markWelcomeSent(email: string, requestedAt: string, sentAt: string): Promise<void>;
  ping(): Promise<void>;
}

export function createSupabaseSubscriberStore(
  configuration: SupabaseConfiguration,
  fetchImpl: typeof fetch = fetch,
): SupabaseSubscriberStore {
  const baseUrl = configuration.url.replace(/\/+$/, "");
  const headers = {
    apikey: configuration.serviceRoleKey,
    Authorization: `Bearer ${configuration.serviceRoleKey}`,
    "content-type": "application/json",
  };

  async function request(operation: "get" | "put" | "claim" | "mark_welcome" | "list" | "ping", url: string, init: RequestInit): Promise<Response> {
    let response: Response;
    try {
      response = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(8000) });
    } catch {
      throw new Error(`Supabase subscriber ${operation} failed (network or timeout).`);
    }
    if (!response.ok) throw new Error(`Supabase subscriber ${operation} failed (${response.status}).`);
    return response;
  }

  async function readRows(response: Response, operation: "claim"): Promise<unknown[]> {
    if (response.status === 204) return [];
    const text = await response.text();
    if (!text.trim()) return [];
    try {
      const parsed = JSON.parse(text) as unknown;
      if (!Array.isArray(parsed)) {
        throw new Error(`Supabase subscriber ${operation} failed (invalid JSON response).`);
      }
      return parsed;
    } catch {
      throw new Error(`Supabase subscriber ${operation} failed (invalid JSON response).`);
    }
  }

  function rowBody(record: SubscriberRecord) {
    return {
      email: record.email,
      status: record.status,
      consent_text: record.consentText,
      consent_version: record.consentVersion,
      requested_at: record.requestedAt,
      confirmed_at: record.confirmedAt ?? null,
      unsubscribed_at: record.unsubscribedAt ?? null,
      bounced_at: record.bouncedAt ?? null,
      welcome_sent_at: record.welcomeSentAt ?? null,
      source: record.source,
    };
  }

  return {
    async get(email) {
      const query = new URLSearchParams({ email: `eq.${email}`, select: "*" });
      const response = await request("get", `${baseUrl}/rest/v1/newsletter_subscribers?${query}`, {
        method: "GET", headers,
      });
      let rows: SupabaseRow[];
      try { rows = await response.json() as SupabaseRow[]; } catch {
        throw new Error("Supabase subscriber get failed (invalid JSON response).");
      }
      const row = rows[0];
      if (!row) return null;
      const result: SubscriberRecord = {
        email: row.email,
        status: row.status,
        consentText: row.consent_text,
        consentVersion: row.consent_version,
        requestedAt: new Date(row.requested_at).toISOString(),
        source: row.source,
        ...(row.confirmed_at ? { confirmedAt: new Date(row.confirmed_at).toISOString() } : {}),
        ...(row.unsubscribed_at ? { unsubscribedAt: new Date(row.unsubscribed_at).toISOString() } : {}),
        ...(row.bounced_at ? { bouncedAt: new Date(row.bounced_at).toISOString() } : {}),
        ...(row.welcome_sent_at ? { welcomeSentAt: new Date(row.welcome_sent_at).toISOString() } : {}),
      };
      return result;
    },
    async put(record) {
      const query = new URLSearchParams({ on_conflict: "email" });
      // on_conflict=email makes concurrent submissions converge on one subscriber row.
      await request("put", `${baseUrl}/rest/v1/newsletter_subscribers?${query}`, {
        method: "POST",
        headers: { ...headers, Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify(rowBody(record)),
      });
    },
    async claim(record) {
      const insertQuery = new URLSearchParams({ on_conflict: "email" });
      const inserted = await request("claim", `${baseUrl}/rest/v1/newsletter_subscribers?${insertQuery}`, {
        method: "POST",
        headers: { ...headers, Prefer: "resolution=ignore-duplicates,return=representation" },
        body: JSON.stringify(rowBody(record)),
      });
      if ((await readRows(inserted, "claim")).length > 0) return record;

      const reactivateQuery = new URLSearchParams({
        email: `eq.${record.email}`,
        status: "in.(pending,unsubscribed)",
      });
      const updated = await request("claim", `${baseUrl}/rest/v1/newsletter_subscribers?${reactivateQuery}`, {
        method: "PATCH",
        headers: { ...headers, Prefer: "return=representation" },
        body: JSON.stringify(rowBody(record)),
      });
      return (await readRows(updated, "claim")).length > 0 ? record : null;
    },
    async markWelcomeSent(email, requestedAt, sentAt) {
      const query = new URLSearchParams({
        email: `eq.${email}`,
        requested_at: `eq.${requestedAt}`,
      });
      await request("mark_welcome", `${baseUrl}/rest/v1/newsletter_subscribers?${query}`, {
        method: "PATCH",
        headers: { ...headers, Prefer: "return=minimal" },
        body: JSON.stringify({ welcome_sent_at: sentAt }),
      });
    },
    async ping() {
      // Single-row read: activity for the free project, never a write.
      const query = new URLSearchParams({ select: "email", limit: "1" });
      await request("ping", `${baseUrl}/rest/v1/newsletter_subscribers?${query}`, {
        method: "GET",
        headers,
      });
    },
    async listConfirmed() {
      const pageSize = 1000;
      const confirmed: { email: string }[] = [];
      for (let offset = 0; ; offset += pageSize) {
        const query = new URLSearchParams({ status: "eq.confirmed", select: "email" });
        const response = await request("list", `${baseUrl}/rest/v1/newsletter_subscribers?${query}`, {
          method: "GET",
          headers: { ...headers, Range: `${offset}-${offset + pageSize - 1}` },
        });
        let rows: { email?: unknown }[];
        try {
          rows = (await response.json()) as { email?: unknown }[];
        } catch {
          throw new Error("Supabase subscriber list failed (invalid JSON response).");
        }
        if (!Array.isArray(rows)) {
          throw new Error("Supabase subscriber list failed (invalid JSON response).");
        }
        for (const row of rows) {
          if (row && typeof row.email === "string") confirmed.push({ email: row.email });
        }
        if (rows.length < pageSize) break;
      }
      return confirmed;
    },
  };
}
