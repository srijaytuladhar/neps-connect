import { createHash } from "node:crypto";

export interface RateLimitStore {
  /** Atomically adds one hit to the window and returns the new total. */
  increment(key: string, windowStart: Date): Promise<number>;
}

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  retryAfterSec: number;
}

/** Fixed windows aligned to the Unix epoch. */
export function windowStartFor(now: Date, windowSec: number): Date {
  const windowMs = windowSec * 1000;
  return new Date(Math.floor(now.getTime() / windowMs) * windowMs);
}

/** Builds a key without storing emails or IP addresses in the database. */
export function rateLimitKey(scope: string, identifier: string): string {
  const digest = createHash("sha256").update(identifier).digest("hex").slice(0, 32);
  return `${scope}:${digest}`;
}

export async function checkRateLimit(
  store: RateLimitStore,
  key: string,
  limit: number,
  windowSec: number,
  now: Date = new Date(),
): Promise<RateLimitResult> {
  if (!Number.isInteger(limit) || limit < 1) throw new RangeError("limit must be >= 1");
  if (!Number.isInteger(windowSec) || windowSec < 1) {
    throw new RangeError("windowSec must be >= 1");
  }

  const windowStart = windowStartFor(now, windowSec);
  const count = await store.increment(key, windowStart);
  const windowEndMs = windowStart.getTime() + windowSec * 1000;

  return {
    ok: count <= limit,
    remaining: Math.max(0, limit - count),
    retryAfterSec: count <= limit ? 0 : Math.ceil((windowEndMs - now.getTime()) / 1000),
  };
}
