import { randomUUID } from "node:crypto";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { rateLimit, rateLimitKey } from "@/lib/ratelimit";
import { presignUpload, storageConfigured } from "@/lib/storage";
import { isAllowedUpload } from "@/lib/storage/files";

const body = z.object({
  purpose: z.enum(["AVATAR", "COVER", "COMPANY_LOGO", "CV"]),
  contentType: z.string().max(100),
  size: z.number().int().positive(),
  companyId: z.string().max(40).optional(),
});

const fail = (code: string, status: number) => Response.json({ ok: false, code }, { status });

export async function POST(request: Request) {
  // Cookie-authenticated, so refuse calls made by other sites.
  const origin = request.headers.get("origin");
  // `Origin: null` (sandboxed frames) does not parse and is refused too.
  if (origin && (!URL.canParse(origin) || new URL(origin).host !== request.headers.get("host"))) {
    return fail("forbidden", 403);
  }

  const user = await getCurrentUser();
  if (!user) return fail("unauthenticated", 401);

  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("validation", 400);
  const { purpose, contentType, size, companyId } = parsed.data;

  if (!isAllowedUpload(purpose, contentType, size)) return fail("invalid_file", 400);
  if (!storageConfigured()) return fail("unavailable", 503);

  if (purpose === "COMPANY_LOGO") {
    const member =
      companyId &&
      (await db().companyMember.findUnique({
        where: { companyId_userId: { companyId, userId: user.id } },
        select: { id: true },
      }));
    if (!member) return fail("forbidden", 403);
  }

  const limit = await rateLimit(rateLimitKey("upload", user.id), 30, 60 * 60);
  if (!limit.ok) return fail("rate_limited", 429);

  const key = `tmp/${user.id}/${randomUUID()}`;
  const upload = await db().pendingUpload.create({
    data: {
      userId: user.id,
      purpose,
      key,
      companyId: purpose === "COMPANY_LOGO" ? companyId : null,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    },
    select: { id: true },
  });

  return Response.json({
    ok: true,
    uploadId: upload.id,
    url: await presignUpload(key, contentType, size),
  });
}
