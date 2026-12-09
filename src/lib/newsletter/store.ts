import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, join } from "node:path";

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
  source: string;
}

export interface SubscriberStore {
  get(email: string): Promise<SubscriberRecord | null>;
  put(record: SubscriberRecord): Promise<void>;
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
}

/**
 * Production storage is an open decision (`docs/handcode-integration.md`,
 * "Operación privada del sitio"). Until it is made, a production build answers
 * "not configured" instead of pretending to store anything.
 */
export function createSubscriberStore(
  env: NodeJS.ProcessEnv = process.env,
): SubscriberStore {
  const configuredPath = env.SUBSCRIBER_STORE_PATH?.trim();

  if (env.NODE_ENV === "production") {
    throw new StoreUnavailableError(
      "Subscriber storage must be a durable service in production; the JSON file adapter is development only.",
    );
  }

  if (!configuredPath) {
    throw new StoreUnavailableError("SUBSCRIBER_STORE_PATH is not set.");
  }

  return new FileSubscriberStore(configuredPath);
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}
