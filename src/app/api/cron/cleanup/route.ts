import { isAuthorizedCron } from "@/lib/cron";
import { db } from "@/lib/db";
import { requireEnv } from "@/lib/env";
import { cleanupRateLimits } from "@/lib/ratelimit";
import { deleteObject, storageConfigured } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!isAuthorizedCron(request.headers.get("authorization"), process.env.CRON_SECRET ?? "")) {
    return Response.json({ ok: false }, { status: 401 });
  }
  requireEnv("CRON_SECRET"); // rejects a secret that is too short

  const now = new Date();
  const rateLimits = await cleanupRateLimits(now);
  const sessions = await db().session.deleteMany({ where: { expires: { lt: now } } });
  const tokens = await db().authToken.deleteMany({ where: { expiresAt: { lt: now } } });

  // Uploads that were signed but never finished. Kept until storage is reachable.
  let uploads = 0;
  if (storageConfigured()) {
    const stale = await db().pendingUpload.findMany({
      where: { expiresAt: { lt: now } },
      take: 200,
      select: { id: true, key: true },
    });
    for (const upload of stale) await deleteObject("private", upload.key);
    ({ count: uploads } = await db().pendingUpload.deleteMany({
      where: { id: { in: stale.map((u) => u.id) } },
    }));
  }

  return Response.json({
    ok: true,
    deleted: { rateLimits, sessions: sessions.count, tokens: tokens.count, uploads },
  });
}
