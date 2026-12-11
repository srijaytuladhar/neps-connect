import { createHash, randomBytes } from "node:crypto";
import type { createPrismaClient } from "../../lib/db-client";
import type { AuthTokenType } from "../../generated/prisma/enums";

type Client = ReturnType<typeof createPrismaClient>;

const LIFETIME_MS: Record<AuthTokenType, number> = {
  EMAIL_VERIFY: 24 * 60 * 60 * 1000,
  PASSWORD_RESET: 60 * 60 * 1000,
};

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Returns the secret to email. Only its hash is stored, and older links stop working. */
export async function issueToken(client: Client, userId: string, type: AuthTokenType) {
  const token = randomBytes(32).toString("hex");
  await client.$transaction([
    client.authToken.deleteMany({ where: { userId, type } }),
    client.authToken.create({
      data: {
        userId,
        type,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + LIFETIME_MS[type]),
      },
    }),
  ]);
  return token;
}

/** Marks the token used and returns its user, or null if unknown, expired or already used. */
export async function consumeToken(client: Client, token: string, type: AuthTokenType) {
  const tokenHash = hashToken(token);
  // A single conditional update, so two requests cannot both use the link.
  const { count } = await client.authToken.updateMany({
    where: { tokenHash, type, usedAt: null, expiresAt: { gt: new Date() } },
    data: { usedAt: new Date() },
  });
  if (count !== 1) return null;

  const row = await client.authToken.findUnique({ where: { tokenHash }, select: { userId: true } });
  return row?.userId ?? null;
}
