import { createHash, timingSafeEqual } from "node:crypto";

const sha256 = (value: string) => createHash("sha256").update(value).digest();

/** Vercel Cron sends `Authorization: Bearer <CRON_SECRET>`. */
export function isAuthorizedCron(authorization: string | null, secret: string): boolean {
  if (!authorization || !secret) return false;
  // Hashing first gives equal lengths, as timingSafeEqual requires.
  return timingSafeEqual(sha256(authorization), sha256(`Bearer ${secret}`));
}
