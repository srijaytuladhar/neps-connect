"use server";

import { revalidatePath } from "next/cache";
import { ActionFailure, enforceRateLimit, userAction } from "@/lib/action";
import { db } from "@/lib/db";
import { getRelationship } from "./queries";
import { canSendRequest } from "./rules";
import { companyTargetSchema, connectionSchema, userTargetSchema } from "./schema";

const refresh = () => revalidatePath("/", "layout");

/** The other person must exist, be active and not be the actor. */
async function assertTarget(userId: string, actorId: string) {
  if (userId === actorId) throw new ActionFailure("validation");
  const target = await db().user.findFirst({
    where: { id: userId, deletedAt: null, suspendedAt: null },
    select: { id: true },
  });
  if (!target) throw new ActionFailure("not_found");
}

const isUniqueViolation = (error: unknown) =>
  typeof error === "object" && error !== null && "code" in error && error.code === "P2002";

export async function sendRequest(input: unknown) {
  return userAction(
    userTargetSchema,
    input,
    async ({ userId }, user) => {
      await enforceRateLimit("connect-request", user.id, 50, 24 * 60 * 60);
      await assertTarget(userId, user.id);
      // A blocked pair looks like a missing person, so a block is not revealed.
      const relationship = await getRelationship(user.id, userId);
      if (relationship === "blocked" || relationship === "blockedBy") {
        throw new ActionFailure("not_found");
      }
      if (!canSendRequest(relationship)) throw new ActionFailure("conflict");
      try {
        await db().connection.create({ data: { requesterId: user.id, addresseeId: userId } });
      } catch (error) {
        // Two requests at once: the unique index on the pair lets only one through.
        if (isUniqueViolation(error)) throw new ActionFailure("conflict");
        throw error;
      }
      refresh();
      return undefined;
    },
    { verified: true },
  );
}

export async function acceptRequest(input: unknown) {
  return userAction(
    connectionSchema,
    input,
    async ({ connectionId }, user) => {
      const { count } = await db().connection.updateMany({
        where: { id: connectionId, addresseeId: user.id, status: "PENDING" },
        data: { status: "ACCEPTED" },
      });
      if (count === 0) throw new ActionFailure("not_found");
      refresh();
      return undefined;
    },
    { verified: true },
  );
}

/** Deleting the row lets either person ask again later. */
export async function rejectRequest(input: unknown) {
  return userAction(connectionSchema, input, async ({ connectionId }, user) => {
    const { count } = await db().connection.deleteMany({
      where: { id: connectionId, addresseeId: user.id, status: "PENDING" },
    });
    if (count === 0) throw new ActionFailure("not_found");
    refresh();
    return undefined;
  });
}

export async function withdrawRequest(input: unknown) {
  return userAction(userTargetSchema, input, async ({ userId }, user) => {
    const { count } = await db().connection.deleteMany({
      where: { requesterId: user.id, addresseeId: userId, status: "PENDING" },
    });
    if (count === 0) throw new ActionFailure("not_found");
    refresh();
    return undefined;
  });
}

export async function removeConnection(input: unknown) {
  return userAction(userTargetSchema, input, async ({ userId }, user) => {
    const { count } = await db().connection.deleteMany({
      where: {
        status: "ACCEPTED",
        OR: [
          { requesterId: user.id, addresseeId: userId },
          { requesterId: userId, addresseeId: user.id },
        ],
      },
    });
    if (count === 0) throw new ActionFailure("not_found");
    refresh();
    return undefined;
  });
}

/** Blocking also removes any connection or pending request between the two. */
export async function blockUser(input: unknown) {
  return userAction(userTargetSchema, input, async ({ userId }, user) => {
    await enforceRateLimit("block", user.id, 60, 60 * 60);
    await assertTarget(userId, user.id);
    await db().$transaction([
      db().connection.deleteMany({
        where: {
          OR: [
            { requesterId: user.id, addresseeId: userId },
            { requesterId: userId, addresseeId: user.id },
          ],
        },
      }),
      db().block.upsert({
        where: { blockerId_blockedId: { blockerId: user.id, blockedId: userId } },
        create: { blockerId: user.id, blockedId: userId },
        update: {},
      }),
    ]);
    refresh();
    return undefined;
  });
}

export async function unblockUser(input: unknown) {
  return userAction(userTargetSchema, input, async ({ userId }, user) => {
    await db().block.deleteMany({ where: { blockerId: user.id, blockedId: userId } });
    refresh();
    return undefined;
  });
}

export async function followCompany(input: unknown) {
  return userAction(companyTargetSchema, input, async ({ companyId }, user) => {
    await enforceRateLimit("company-follow", user.id, 100, 60 * 60);
    const company = await db().company.findUnique({
      where: { id: companyId },
      select: { id: true },
    });
    if (!company) throw new ActionFailure("not_found");
    await db().companyFollow.upsert({
      where: { userId_companyId: { userId: user.id, companyId } },
      create: { userId: user.id, companyId },
      update: {},
    });
    refresh();
    return undefined;
  });
}

export async function unfollowCompany(input: unknown) {
  return userAction(companyTargetSchema, input, async ({ companyId }, user) => {
    await db().companyFollow.deleteMany({ where: { userId: user.id, companyId } });
    refresh();
    return undefined;
  });
}
