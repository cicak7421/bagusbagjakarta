/**
 * Small in-memory limiter for failed logins (one Node process on the host, so memory is shared by all requests).
 * Not a substitute for Supabase Auth's own limits; it covers the username login route, where every attempt
 * reaches Supabase from the server's IP and Supabase cannot tell attackers apart.
 */
type Entry = { count: number; until: number };
const buckets = new Map<string, Entry>();
const WINDOW_MS = 15 * 60 * 1000;

function prune(now: number) {
  if (buckets.size < 5000) return;
  for (const [k, v] of buckets) if (v.until <= now) buckets.delete(k);
}

/** True when `key` already has `max` failures inside the window. */
export function isLimited(key: string, max: number): boolean {
  const e = buckets.get(key);
  return !!e && e.until > Date.now() && e.count >= max;
}

/** Record one failure for each key. */
export function addFailure(...keys: string[]) {
  const now = Date.now();
  prune(now);
  for (const k of keys) {
    const e = buckets.get(k);
    if (!e || e.until <= now) buckets.set(k, { count: 1, until: now + WINDOW_MS });
    else e.count += 1;
  }
}

/** Clear failures after a successful login. */
export function clearFailures(...keys: string[]) { for (const k of keys) buckets.delete(k); }

/** Best-effort client IP behind the host's proxy. */
export function clientIp(request: Request): string {
  const fwd = request.headers.get('x-forwarded-for');
  return (fwd ? fwd.split(',')[0] : request.headers.get('x-real-ip') || 'unknown').trim();
}
