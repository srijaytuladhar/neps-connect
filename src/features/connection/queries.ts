import "server-only";
import { db } from "@/lib/db";
import { countMutual, relationshipOf, type Relationship } from "./rules";

const LIST_LIMIT = 100;
const active = { deletedAt: null, suspendedAt: null };

export async function getRelationship(viewerId: string, otherId: string): Promise<Relationship> {
  if (viewerId === otherId) return "self";
  const [connection, blocks] = await Promise.all([
    db().connection.findFirst({
      where: {
        OR: [
          { requesterId: viewerId, addresseeId: otherId },
          { requesterId: otherId, addresseeId: viewerId },
        ],
      },
      select: { requesterId: true, status: true },
    }),
    db().block.findMany({
      where: {
        OR: [
          { blockerId: viewerId, blockedId: otherId },
          { blockerId: otherId, blockedId: viewerId },
        ],
      },
      select: { blockerId: true },
    }),
  ]);
  return relationshipOf({
    viewerId,
    otherId,
    connection,
    viewerBlocked: blocks.some((b) => b.blockerId === viewerId),
    otherBlocked: blocks.some((b) => b.blockerId === otherId),
  });
}

/** Everyone the user is connected to. */
async function connectedIds(userId: string) {
  const rows = await db().connection.findMany({
    where: { status: "ACCEPTED", OR: [{ requesterId: userId }, { addresseeId: userId }] },
    select: { requesterId: true, addresseeId: true },
  });
  return rows.map((r) => (r.requesterId === userId ? r.addresseeId : r.requesterId));
}

/** Mutual connections between the viewer and each of the given people, in two queries. */
export async function getMutualCounts(viewerId: string, otherIds: string[]) {
  const result = new Map<string, number>();
  if (otherIds.length === 0) return result;
  const mine = new Set(await connectedIds(viewerId));
  const rows = await db().connection.findMany({
    where: {
      status: "ACCEPTED",
      OR: [{ requesterId: { in: otherIds } }, { addresseeId: { in: otherIds } }],
    },
    select: { requesterId: true, addresseeId: true },
  });
  const theirs = new Map<string, string[]>(otherIds.map((id) => [id, []]));
  for (const { requesterId, addresseeId } of rows) {
    theirs.get(requesterId)?.push(addresseeId);
    theirs.get(addresseeId)?.push(requesterId);
  }
  for (const id of otherIds) result.set(id, countMutual(mine, theirs.get(id) ?? []));
  return result;
}

export async function countConnections(userId: string) {
  return db().connection.count({
    where: {
      status: "ACCEPTED",
      OR: [
        { requesterId: userId, addressee: active },
        { addresseeId: userId, requester: active },
      ],
    },
  });
}

const person = {
  select: { id: true, name: true, username: true, headline: true, avatarKey: true, image: true },
} as const;

export async function getNetwork(userId: string) {
  const [incoming, outgoing, accepted, blocks] = await Promise.all([
    db().connection.findMany({
      where: { addresseeId: userId, status: "PENDING", requester: active },
      orderBy: { createdAt: "desc" },
      take: LIST_LIMIT,
      select: { id: true, requester: person },
    }),
    db().connection.findMany({
      where: { requesterId: userId, status: "PENDING", addressee: active },
      orderBy: { createdAt: "desc" },
      take: LIST_LIMIT,
      select: { id: true, addressee: person },
    }),
    db().connection.findMany({
      where: {
        status: "ACCEPTED",
        OR: [
          { requesterId: userId, addressee: active },
          { addresseeId: userId, requester: active },
        ],
      },
      orderBy: { updatedAt: "desc" },
      take: LIST_LIMIT,
      select: { id: true, requesterId: true, requester: person, addressee: person },
    }),
    db().block.findMany({
      where: { blockerId: userId },
      orderBy: { createdAt: "desc" },
      take: LIST_LIMIT,
      select: { id: true, blocked: person },
    }),
  ]);

  const connections = accepted.map((c) => ({
    id: c.id,
    user: c.requesterId === userId ? c.addressee : c.requester,
  }));
  const mutual = await getMutualCounts(
    userId,
    connections.map((c) => c.user.id),
  );

  return {
    incoming: incoming.map((c) => ({ id: c.id, user: c.requester })),
    outgoing: outgoing.map((c) => ({ id: c.id, user: c.addressee })),
    connections: connections.map((c) => ({ ...c, mutual: mutual.get(c.user.id) ?? 0 })),
    blocked: blocks.map((b) => ({ id: b.id, user: b.blocked })),
  };
}

export async function isFollowingCompany(userId: string, companyId: string) {
  const found = await db().companyFollow.findUnique({
    where: { userId_companyId: { userId, companyId } },
    select: { id: true },
  });
  return found !== null;
}

export const countFollowers = (companyId: string) =>
  db().companyFollow.count({ where: { companyId } });

/** The id of a request the other person sent to the viewer, for the accept and reject buttons. */
export async function getIncomingRequestId(viewerId: string, otherId: string) {
  const found = await db().connection.findFirst({
    where: { requesterId: otherId, addresseeId: viewerId, status: "PENDING" },
    select: { id: true },
  });
  return found?.id;
}
