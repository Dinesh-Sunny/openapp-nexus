// In-memory sliding-window limiter shared by public endpoints (read-link, playbook search).
// Single-process only; swap for a shared store when the app scales out.
export const RATE_LIMIT_MAX = 10;
export const RATE_LIMIT_WINDOW_MS = 60_000;

const hits = new Map<string, number[]>();

/** Returns null when allowed, or seconds to wait when limited. */
export function checkRateLimit(
  key: string,
  now = Date.now(),
  max = RATE_LIMIT_MAX,
  windowMs = RATE_LIMIT_WINDOW_MS,
): number | null {
  const cutoff = now - windowMs;
  const recent = (hits.get(key) ?? []).filter((time) => time > cutoff);
  if (recent.length >= max) {
    hits.set(key, recent);
    const oldest = recent[0] ?? now;
    return Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
  }
  recent.push(now);
  hits.set(key, recent);
  return null;
}

export function resetRateLimit(): void {
  hits.clear();
}

/** Best-effort client key for rate limiting. */
export function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || "local";
}
