interface Entry { timestamps: number[] }
const windows = new Map<string, Entry>();
const LIMIT = 3;
const WINDOW_MS = 15 * 60 * 1000;

/** Best-effort sliding-window rate limit, scoped to this Node process only. */
export function checkContactRateLimit(clientKey: string, now: number): { limited: boolean; retryAfterSeconds?: number } {
  const recent = (windows.get(clientKey)?.timestamps ?? []).filter((stamp) => now - stamp < WINDOW_MS);
  if (recent.length >= LIMIT) {
    windows.set(clientKey, { timestamps: recent });
    return { limited: true, retryAfterSeconds: Math.max(1, Math.ceil(((recent[0] ?? now) + WINDOW_MS - now) / 1000)) };
  }
  recent.push(now);
  windows.set(clientKey, { timestamps: recent });
  return { limited: false };
}
