/**
 * In-memory rate limiter for API routes.
 * Uses a sliding window approach with configurable limits per IP.
 * 
 * Production note: For horizontal scaling, replace with Redis-based rate limiting.
 */

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const rateLimitStore = new Map<string, RateLimitEntry>();

// Cleanup stale entries every 5 minutes
if (typeof setInterval !== "undefined") {
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of rateLimitStore) {
      if (now > entry.resetAt) {
        rateLimitStore.delete(key);
      }
    }
  }, 5 * 60 * 1000);
}

export interface RateLimitConfig {
  maxRequests: number;
  windowSeconds?: number;
  windowMs?: number;
  identifier?: string;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
}

/**
 * Check and consume a rate limit token for the given IP / key + config.
 */
export function checkRateLimit(
  keyOrIp: string,
  config: RateLimitConfig
): RateLimitResult {
  const identifier = config.identifier || "rl";
  const key = keyOrIp.includes(":") ? keyOrIp : `${identifier}:${keyOrIp}`;
  const now = Date.now();
  const windowMs = config.windowMs || (config.windowSeconds ? config.windowSeconds * 1000 : 60 * 1000);

  let entry = rateLimitStore.get(key);

  // If no entry or window expired, create fresh
  if (!entry || now > entry.resetAt) {
    entry = { count: 1, resetAt: now + windowMs };
    rateLimitStore.set(key, entry);
    return {
      allowed: true,
      remaining: config.maxRequests - 1,
      resetAt: entry.resetAt,
      retryAfterSeconds: 0,
    };
  }

  // Within window
  if (entry.count < config.maxRequests) {
    entry.count++;
    return {
      allowed: true,
      remaining: config.maxRequests - entry.count,
      resetAt: entry.resetAt,
      retryAfterSeconds: 0,
    };
  }

  // Rate limit exceeded
  const retryAfterSeconds = Math.ceil((entry.resetAt - now) / 1000);
  return {
    allowed: false,
    remaining: 0,
    resetAt: entry.resetAt,
    retryAfterSeconds,
  };
}

/**
 * Pre-configured rate limit configs for different endpoints.
 */
export const RATE_LIMITS = {
  /** Login: 5 attempts per 15 minutes per IP */
  login: { maxRequests: 5, windowSeconds: 900, identifier: "login" },
  /** Admin API reads: 60 per minute */
  adminRead: { maxRequests: 60, windowSeconds: 60, identifier: "admin-read" },
  /** Admin API writes: 30 per minute */
  adminWrite: { maxRequests: 30, windowSeconds: 60, identifier: "admin-write" },
  /** Public API: 300 per minute */
  publicRead: { maxRequests: 300, windowSeconds: 60, identifier: "public-read" },
  /** Contact form: 3 per 10 minutes */
  contact: { maxRequests: 3, windowSeconds: 600, identifier: "contact" },
  /** Slider CRUD: 20 per minute */
  sliderWrite: { maxRequests: 20, windowSeconds: 60, identifier: "slider-write" },
  /** Staff management: 10 per minute */
  staffWrite: { maxRequests: 10, windowSeconds: 60, identifier: "staff-write" },
  /** Settings update: 15 per minute */
  settingsWrite: { maxRequests: 15, windowSeconds: 60, identifier: "settings-write" },
} as const;

export const rateLimits = RATE_LIMITS;

/**
 * Extract client IP from request headers.
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp;
  return "127.0.0.1";
}

/**
 * Create rate limit headers for the response.
 */
export function rateLimitHeaders(result: RateLimitResult): Record<string, string> {
  return {
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
    ...(result.retryAfterSeconds > 0 ? { "Retry-After": String(result.retryAfterSeconds) } : {}),
  };
}
