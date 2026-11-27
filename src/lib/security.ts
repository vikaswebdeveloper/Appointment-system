/**
 * Small, dependency-free security helpers shared by API routes, auth and email.
 */

// ── Rate limiting ────────────────────────────────────────────────────────────
// Fixed-window counter kept in memory. Good for a single server instance.
// For multiple instances / serverless, back this with Redis (e.g. Upstash) using the same interface.

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();
let lastSweep = Date.now();

export type RateLimitResult = { ok: boolean; remaining: number; retryAfterSec: number };

export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): RateLimitResult {
  // Occasionally drop expired buckets so memory stays bounded.
  if (now - lastSweep > 60_000) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
    lastSweep = now;
  }
  let b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    b = { count: 0, resetAt: now + windowMs };
    buckets.set(key, b);
  }
  b.count++;
  return {
    ok: b.count <= limit,
    remaining: Math.max(0, limit - b.count),
    retryAfterSec: Math.max(1, Math.ceil((b.resetAt - now) / 1000)),
  };
}

/** Clears limiter state (used by tests). */
export function resetRateLimits() {
  buckets.clear();
}

/** Named limits used across the app (limit per window). */
export const LIMITS = {
  loginPerIp: { limit: 30, windowMs: 15 * 60_000 },
  loginPerEmail: { limit: 8, windowMs: 15 * 60_000 },
  register: { limit: 5, windowMs: 60 * 60_000 },
  forgotPerIp: { limit: 5, windowMs: 60 * 60_000 },
  forgotPerEmail: { limit: 3, windowMs: 60 * 60_000 },
  resetPassword: { limit: 10, windowMs: 60 * 60_000 },
  contact: { limit: 5, windowMs: 60 * 60_000 },
  createBooking: { limit: 15, windowMs: 10 * 60_000 },
  /** Per IP across all accounts, so many throwaway accounts cannot hold every slot. */
  createBookingPerIp: { limit: 40, windowMs: 10 * 60_000 },
  cancelBooking: { limit: 10, windowMs: 60 * 60_000 },
  verifyPayment: { limit: 30, windowMs: 10 * 60_000 },
  slots: { limit: 120, windowMs: 60_000 },
  profile: { limit: 10, windowMs: 15 * 60_000 },
} as const;

/**
 * Client IP for rate limiting.
 * X-Forwarded-For entries on the left can be forged by the client, so we read from the right:
 * TRUSTED_PROXY_COUNT = number of reverse proxies you run in front of the app (e.g. 1 for nginx/Vercel/Cloudflare).
 * The default 0 uses the right-most entry, i.e. the address that connected to this server.
 */
export function clientIp(
  headers: Headers | Record<string, string | string[] | undefined> | undefined,
  trustedProxies = Number(process.env.TRUSTED_PROXY_COUNT || 0),
): string {
  if (!headers) return "unknown";
  const get = (name: string) => {
    if (headers instanceof Headers) return headers.get(name) ?? undefined;
    const v = headers[name];
    return Array.isArray(v) ? v.join(",") : v;
  };
  const hops = (get("x-forwarded-for") || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (hops.length) {
    const idx = Math.max(0, hops.length - 1 - Math.max(0, trustedProxies));
    return hops[idx];
  }
  return get("x-real-ip")?.trim() || "unknown";
}

// ── Redirect safety ──────────────────────────────────────────────────────────

/**
 * Only allow same-site relative paths as post-login redirects.
 * Blocks absolute URLs, protocol-relative `//evil.com`, backslash tricks and `javascript:`.
 */
export function safeRedirectPath(input: string | null | undefined, fallback = "/"): string {
  if (!input || typeof input !== "string") return fallback;
  let value = input.trim();
  try {
    value = decodeURIComponent(value);
  } catch {
    return fallback;
  }
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\") || value.includes("\\")) return fallback;
  if (/[\u0000-\u001f\u007f]/.test(value)) return fallback;
  try {
    const u = new URL(value, "http://local.invalid");
    if (u.origin !== "http://local.invalid") return fallback;
    return u.pathname + u.search + u.hash;
  } catch {
    return fallback;
  }
}

// ── Output encoding ──────────────────────────────────────────────────────────

/** Escape user-controlled text before putting it into HTML (emails). */
export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// ── CSRF defence-in-depth ────────────────────────────────────────────────────

/**
 * For state-changing requests, require the Origin (or Referer) header to match the host.
 * Session cookies are SameSite=Lax already; this blocks any cross-site form/fetch that slips through.
 */
export function isSameOriginRequest(method: string, headers: Headers, requestUrl: string): boolean {
  if (["GET", "HEAD", "OPTIONS"].includes(method.toUpperCase())) return true;
  const host = headers.get("x-forwarded-host") || headers.get("host") || new URL(requestUrl).host;
  const origin = headers.get("origin");
  const referer = headers.get("referer");
  const source = origin && origin !== "null" ? origin : referer;
  if (!source) return false;
  try {
    return new URL(source).host === host;
  } catch {
    return false;
  }
}

// ── Passwords ────────────────────────────────────────────────────────────────

/** bcrypt only uses the first 72 bytes, so cap length; require a letter and a digit. */
export const PASSWORD_RULES = {
  min: 8,
  maxBytes: 72,
  message: "Password must be 8+ characters and include a letter and a number",
};

export function isStrongPassword(pw: string) {
  return (
    pw.length >= PASSWORD_RULES.min &&
    new TextEncoder().encode(pw).length <= PASSWORD_RULES.maxBytes &&
    /[A-Za-z]/.test(pw) &&
    /\d/.test(pw)
  );
}
