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

export function createSupabaseSubscriberStore(
  configuration: SupabaseConfiguration,
  fetchImpl: typeof fetch = fetch,
): SubscriberStore {
  const baseUrl = configuration.url.replace(/\/+$/, "");
  const headers = {
    apikey: configuration.serviceRoleKey,
    Authorization: `Bearer ${configuration.serviceRoleKey}`,
    "content-type": "application/json",
  };

  async function request(operation: "get" | "put", url: string, init: RequestInit): Promise<Response> {
    let response: Response;
    try {
      response = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(8000) });
    } catch {
      throw new Error(`Supabase subscriber ${operation} failed (network or timeout).`);
    }
    if (!response.ok) throw new Error(`Supabase subscriber ${operation} failed (${response.status}).`);
    return response;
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
      };
      return result;
    },
    async put(record) {
      const query = new URLSearchParams({ on_conflict: "email" });
      // on_conflict=email makes concurrent submissions converge on one subscriber row.
      await request("put", `${baseUrl}/rest/v1/newsletter_subscribers?${query}`, {
        method: "POST",
        headers: { ...headers, Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({
          email: record.email,
          status: record.status,
          consent_text: record.consentText,
          consent_version: record.consentVersion,
          requested_at: record.requestedAt,
          confirmed_at: record.confirmedAt ?? null,
          unsubscribed_at: record.unsubscribedAt ?? null,
          bounced_at: record.bouncedAt ?? null,
          source: record.source,
        }),
      });
    },
  };
}
