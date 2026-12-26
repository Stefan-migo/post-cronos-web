import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, join } from "node:path";
import { createSupabaseSubscriberStore, readSupabaseConfiguration } from "./store-supabase";

export type SubscriberStatus = "pending" | "confirmed" | "unsubscribed" | "bounced" | "complained";

export interface SubscriberRecord {
  /** normalized (trimmed, lowercased) address */
  email: string;
  status: SubscriberStatus;
  /** the exact consent wording the person accepted */
  consentText: string;
  consentVersion: string;
  requestedAt: string;
  confirmedAt?: string;
  unsubscribedAt?: string;
  bouncedAt?: string;
  /** When the single welcome email was accepted; null/absent means it may still need delivery. */
  welcomeSentAt?: string;
  source: string;
}

export interface SubscriberStore {
  get(email: string): Promise<SubscriberRecord | null>;
  put(record: SubscriberRecord): Promise<void>;
  /**
   * Atomically claims a direct subscription: inserts a new active address or
   * reactivates a pending/unsubscribed one. Returns the stored record only for
   * the request that won, and null for an already active or suppressed address.
   */
  claim?(record: SubscriberRecord): Promise<SubscriberRecord | null>;
  /** Records a successful welcome delivery without touching status changes made concurrently. */
  markWelcomeSent?(email: string, requestedAt: string, sentAt: string): Promise<void>;
  /** Every subscriber with status `confirmed`, normalized addresses only. */
  listConfirmed(): Promise<{ email: string }[]>;
  /**
   * Best-effort read of a single row so the Supabase free project receives
   * activity and does not pause after a week without signups or sends.
   */
  ping?(): Promise<void>;
}

/** The state the UI must show when no durable store exists. */
export class StoreUnavailableError extends Error {
  readonly reason: string;

  constructor(reason: string) {
    super("Subscriber storage is not configured.");
    this.name = "StoreUnavailableError";
    this.reason = reason;
  }
}

interface StoreFile {
  version: 1;
  subscribers: Record<string, SubscriberRecord>;
}

/**
 * Development store: one JSON file, written atomically.
 *
 * It is explicitly not production storage — a serverless or multi-instance
 * deployment would lose or race writes. `createSubscriberStore()` refuses to
 * hand it out in a production build, which is what makes the missing decision
 * visible instead of silently lossy.
 */
class FileSubscriberStore implements SubscriberStore {
  private queue: Promise<void> = Promise.resolve();

  constructor(private readonly filePath: string) {}

  private get resolvedPath(): string {
    return isAbsolute(this.filePath)
      ? this.filePath
      : join(/* turbopackIgnore: true */ process.cwd(), this.filePath);
  }

  private async read(): Promise<StoreFile> {
    try {
      const raw = await readFile(this.resolvedPath, "utf8");
      const parsed = JSON.parse(raw) as StoreFile;
      if (!parsed || parsed.version !== 1 || typeof parsed.subscribers !== "object") {
        return { version: 1, subscribers: {} };
      }
      return parsed;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        return { version: 1, subscribers: {} };
      }
      throw error;
    }
  }

  private async write(data: StoreFile): Promise<void> {
    const target = this.resolvedPath;
    await mkdir(dirname(target), { recursive: true });
    const temporary = `${target}.${process.pid}.tmp`;
    await writeFile(temporary, `${JSON.stringify(data, null, 2)}\n`, "utf8");
    await rename(temporary, target);
  }

  async get(email: string): Promise<SubscriberRecord | null> {
    const data = await this.read();
    return data.subscribers[email.trim().toLowerCase()] ?? null;
  }

  async put(record: SubscriberRecord): Promise<void> {
    // Serialize read-modify-write so two concurrent requests cannot clobber
    // each other inside a single process.
    this.queue = this.queue.then(async () => {
      const data = await this.read();
      data.subscribers[record.email] = record;
      await this.write(data);
    });
    await this.queue;
  }

  async claim(record: SubscriberRecord): Promise<SubscriberRecord | null> {
    let won: SubscriberRecord | null = null;
    this.queue = this.queue.then(async () => {
      const data = await this.read();
      const existing = data.subscribers[record.email];
      if (existing && existing.status !== "pending" && existing.status !== "unsubscribed") {
        return;
      }
      data.subscribers[record.email] = record;
      await this.write(data);
      won = record;
    });
    await this.queue;
    return won;
  }

  async markWelcomeSent(email: string, requestedAt: string, sentAt: string): Promise<void> {
    this.queue = this.queue.then(async () => {
      const data = await this.read();
      const existing = data.subscribers[email];
      if (!existing || existing.requestedAt !== requestedAt) return;
      data.subscribers[email] = { ...existing, welcomeSentAt: sentAt };
      await this.write(data);
    });
    await this.queue;
  }

  async listConfirmed(): Promise<{ email: string }[]> {
    const data = await this.read();
    return Object.values(data.subscribers)
      .filter((record) => record.status === "confirmed")
      .map((record) => ({ email: record.email }))
      .sort((left, right) => left.email.localeCompare(right.email));
  }
}

/**
/** Select durable Supabase first; the JSON file remains development-only. */
export function createSubscriberStore(
  env: NodeJS.ProcessEnv = process.env,
): SubscriberStore {
  // Supabase credentials enable durable storage in every environment.
  const supabase = readSupabaseConfiguration(env);
  if (supabase) return createSupabaseSubscriberStore(supabase);

  const configuredPath = env.SUBSCRIBER_STORE_PATH?.trim();
  // The file adapter is only a local development fallback, never production storage.
  if (env.NODE_ENV !== "production" && configuredPath) {
    return new FileSubscriberStore(configuredPath);
  }

  throw new StoreUnavailableError(
    env.NODE_ENV === "production"
      ? "SUPABASE_URL and SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY) are not set."
      : "SUPABASE_URL and SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY), or development-only SUBSCRIBER_STORE_PATH, are not set.",
  );
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}
