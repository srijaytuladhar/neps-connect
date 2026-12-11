import "server-only";
import { db } from "../db";
import { checkRateLimit } from "./core";
import { prismaRateLimitStore } from "./prisma-store";

export { rateLimitKey, type RateLimitResult } from "./core";

export function rateLimit(key: string, limit: number, windowSec: number) {
  return checkRateLimit(prismaRateLimitStore(db()), key, limit, windowSec);
}

/** Removes windows older than a day. Called by /api/cron/cleanup. */
export async function cleanupRateLimits(now: Date = new Date()) {
  const cutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const { count } = await db().rateLimit.deleteMany({
    where: { windowStart: { lt: cutoff } },
  });
  return count;
}
