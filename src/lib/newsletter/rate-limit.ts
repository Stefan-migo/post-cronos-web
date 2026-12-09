type Entry = { times: number[] };
const windows = new Map<string, Entry>();
const LIMIT = 5;
const WINDOW_MS = 10 * 60 * 1000;
/** Best-effort per process only; not a substitute for an edge/WAF limit in production. */
export function checkRateLimit(key: string, now = Date.now()): { allowed: true } | { allowed: false; retryAfterSeconds: number } {
  const entry = windows.get(key) ?? { times: [] };
  entry.times = entry.times.filter((time) => time > now - WINDOW_MS);
  if (entry.times.length >= LIMIT) {
    windows.set(key, entry);
    return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((entry.times[0]! + WINDOW_MS - now) / 1000)) };
  }
  entry.times.push(now); windows.set(key, entry); return { allowed: true };
}
export function clientRateLimitKey(request: Request): string { return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown"; }
