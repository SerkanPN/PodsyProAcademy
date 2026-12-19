import { ROOT_DOMAIN } from '@/lib/config/domains';

const ALLOWED_SAFE_STORAGE_PATH = /^[a-zA-Z0-9._/-]+$/;

/**
 * Validates that a redirect target is either a safe relative path (e.g. "/account")
 * or an HTTPS URL strictly on ROOT_DOMAIN or its subdomains (*.podsy.pro).
 * Rejects scheme-relative URLs ("//evil.com"), backslashes, credentials, and external origins.
 */
export function sanitizeRedirectUrl(rawUrl: string | null | undefined, fallbackUrl: string): string {
  if (!rawUrl || typeof rawUrl !== 'string') return fallbackUrl;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) return fallbackUrl;

  // Reject control characters or backslashes that browsers may normalize to "/"
  if (/[\x00-\x1f\x7f\\]/.test(trimmed)) return fallbackUrl;

  // Relative path check: must start with single "/" and not "//"
  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//')) return fallbackUrl;
    try {
      const parsed = new URL(trimmed, 'https://podsy-internal.local');
      if (parsed.origin !== 'https://podsy-internal.local') return fallbackUrl;
      return `${parsed.pathname}${parsed.search}${parsed.hash}`;
    } catch {
      return fallbackUrl;
    }
  }

  // Absolute URL check: must be HTTPS on ROOT_DOMAIN or *.ROOT_DOMAIN with no userinfo/non-default port
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return fallbackUrl;
    if (parsed.username || parsed.password) return fallbackUrl;
    if (parsed.port && parsed.port !== '443') return fallbackUrl;

    const hostname = parsed.hostname.toLowerCase();
    const root = ROOT_DOMAIN.toLowerCase();
    const isAllowedHost = hostname === root || hostname.endsWith(`.${root}`);
    if (!isAllowedHost) return fallbackUrl;

    return parsed.toString();
  } catch {
    return fallbackUrl;
  }
}

/**
 * Validates a Supabase Storage object path to prevent traversal (".."),
 * empty segments, null bytes, backslashes, or double slashes.
 */
export function normalizeSafeStoragePath(rawPath: string | null | undefined): string | null {
  if (!rawPath || typeof rawPath !== 'string') return null;

  // Check both raw and decoded forms to block encoded traversal (%2e%2e, %2f, %5c)
  let decoded = rawPath;
  try {
    decoded = decodeURIComponent(rawPath);
  } catch {
    return null;
  }

  for (const candidate of [rawPath, decoded]) {
    const value = candidate.trim();
    if (!value || value.length > 500) return null;
    if (value.startsWith('/') || value.endsWith('/')) return null;
    if (value.includes('\\') || value.includes('\0') || value.includes('//')) return null;
    if (value.includes('..') || !ALLOWED_SAFE_STORAGE_PATH.test(value)) return null;

    const segments = value.split('/');
    if (segments.some((seg) => !seg || seg === '.' || seg === '..')) {
      return null;
    }
  }

  return decoded.trim();
}

/**
 * Validates an upstream external URL (for video proxy or admin tool URLs)
 * to block non-HTTP(S) schemes and loopback / private / link-local hosts.
 */
export function isSafeExternalUrl(rawUrl: string, requireHttps = true): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (requireHttps && parsed.protocol !== 'https:') return false;
    if (!requireHttps && parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    if (parsed.username || parsed.password) return false;

    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (!host) return false;

    // Block loopback and metadata hostnames
    if (
      host === 'localhost' ||
      host.endsWith('.localhost') ||
      host.endsWith('.local') ||
      host === 'metadata.google.internal' ||
      host === '::1' ||
      host === '0.0.0.0'
    ) {
      return false;
    }

    // Block private IPv4 ranges
    const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (ipv4) {
      const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
      if (
        a === 0 ||
        a === 10 ||
        a === 127 ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) ||
        a >= 224
      ) {
        return false;
      }
    }

    // Block IPv6 private / link-local prefixes
    if (host.includes(':') && /^(fc|fd|fe80|::ffff:127\.|::ffff:10\.|::ffff:192\.168\.|::ffff:169\.254\.)/i.test(host)) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

interface RateBucket {
  timestamps: number[];
}

const rateBuckets = new Map<string, RateBucket>();

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
  remaining: number;
}

/**
 * In-memory sliding-window rate limiter for per-instance burst protection.
 * Pair with database checks for multi-instance endpoints like /api/payments/notify.
 */
export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  const windowStart = now - windowMs;

  // Periodic cleanup to avoid unbounded memory growth
  if (rateBuckets.size > 5000) {
    for (const [bucketKey, bucket] of rateBuckets.entries()) {
      const active = bucket.timestamps.filter((ts) => ts > windowStart);
      if (active.length === 0) {
        rateBuckets.delete(bucketKey);
      } else {
        bucket.timestamps = active;
      }
    }
  }

  const existing = rateBuckets.get(key);
  const recent = existing ? existing.timestamps.filter((ts) => ts > windowStart) : [];

  if (recent.length >= maxRequests) {
    const oldest = recent[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    rateBuckets.set(key, { timestamps: recent });
    return {
      allowed: false,
      retryAfterSeconds,
      remaining: 0,
    };
  }

  recent.push(now);
  rateBuckets.set(key, { timestamps: recent });
  return {
    allowed: true,
    retryAfterSeconds: 0,
    remaining: Math.max(0, maxRequests - recent.length),
  };
}
