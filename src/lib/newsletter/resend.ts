export interface OutboundEmail {
  to: string;
  subject: string;
  text: string;
  html: string;
  /**
   * Duplicate-send prevention. The provider treats a repeated key as the same
   * logical send, so a retried request cannot deliver twice.
   */
  idempotencyKey: string;
  replyTo?: string;
  /** Extra headers for the provider, such as List-Unsubscribe on bulk mail. */
  headers?: Record<string, string>;
}

export interface EmailProvider {
  readonly name: string;
  send(email: OutboundEmail): Promise<{ id: string }>;
}

export interface EmailConfiguration {
  apiKey: string;
  from: string;
  replyTo?: string;
}

export function readEmailConfiguration(env: NodeJS.ProcessEnv = process.env): EmailConfiguration | null {
  const apiKey = env.RESEND_API_KEY?.trim();
  const from = env.NEWSLETTER_FROM_EMAIL?.trim();
  if (!apiKey || !from) return null;
  const replyTo = env.NEWSLETTER_REPLY_TO?.trim();
  return replyTo ? { apiKey, from, replyTo } : { apiKey, from };
}

/**
 * Thin Resend client written against the documented HTTP API instead of the
 * SDK: fewer moving parts, and the whole behaviour is replaceable in a test.
 *
 * Sending is never simulated. Without credentials the caller gets `null` from
 * `readEmailConfiguration()` and the UI says so.
 */
export function createResendProvider(
  configuration: EmailConfiguration,
  fetchImpl: typeof fetch = fetch,
): EmailProvider {
  return {
    name: "resend",
    async send(email) {
      const response = await fetchImpl("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          authorization: `Bearer ${configuration.apiKey}`,
          "content-type": "application/json",
          "idempotency-key": email.idempotencyKey,
        },
        body: JSON.stringify({
          from: configuration.from,
          to: [email.to],
          subject: email.subject,
          text: email.text,
          html: email.html,
          ...(configuration.replyTo || email.replyTo
            ? { reply_to: email.replyTo ?? configuration.replyTo }
            : {}),
          ...(email.headers && Object.keys(email.headers).length > 0
            ? { headers: email.headers }
            : {}),
        }),
        signal: AbortSignal.timeout(10_000),
      });

      const payload = (await safeJson(response)) as { id?: string; message?: string } | null;

      if (!response.ok) {
        throw new Error(
          `Resend rejected the message (${response.status}): ${payload?.message ?? "no detail"}`,
        );
      }

      if (!payload?.id) {
        throw new Error("Resend accepted the request but returned no message id.");
      }

      return { id: payload.id };
    },
  };
}

export function createEmailProvider(env: NodeJS.ProcessEnv = process.env): EmailProvider | null {
  const configuration = readEmailConfiguration(env);
  return configuration ? createResendProvider(configuration) : null;
}

async function safeJson(response: Response): Promise<unknown> {
  try {
    return (await response.json()) as unknown;
  } catch {
    return null;
  }
}
