// Read-only questions about the state.
import { countMutual, isHidden, relationshipOf } from "@/features/connection/rules";
import type { State } from "./types";

export function relationship(s: State, viewerId: string, otherId: string) {
  const connection = s.connections.find(
    (c) =>
      (c.requesterId === viewerId && c.addresseeId === otherId) ||
      (c.requesterId === otherId && c.addresseeId === viewerId),
  );
  return {
    viewerId,
    otherId,
    connection: connection ?? null,
    viewerBlocked: s.blocks.some((b) => b.blockerId === viewerId && b.blockedId === otherId),
    otherBlocked: s.blocks.some((b) => b.blockedId === viewerId && b.blockerId === otherId),
  };
}

export const standing = (s: State, viewerId: string, otherId: string) =>
  relationshipOf(relationship(s, viewerId, otherId));

export const hidden = (s: State, viewerId: string, otherId: string) =>
  isHidden(standing(s, viewerId, otherId));

export const canMessage = (s: State, viewerId: string, otherId: string) =>
  standing(s, viewerId, otherId) === "connected";

export const connectionIds = (s: State, userId: string) =>
  new Set(
    s.connections
      .filter((c) => c.status === "ACCEPTED" && [c.requesterId, c.addresseeId].includes(userId))
      .map((c) => (c.requesterId === userId ? c.addresseeId : c.requesterId)),
  );

export const mutualCount = (s: State, a: string, b: string) =>
  countMutual(connectionIds(s, a), connectionIds(s, b));

export const unreadMessages = (s: State, userId: string) => {
  const mine = new Set(
    s.conversations.filter((c) => c.memberIds.includes(userId)).map((c) => c.id),
  );
  return s.messages.filter((m) => mine.has(m.conversationId) && m.senderId !== userId && !m.read)
    .length;
};

export const unreadNotifications = (s: State, userId: string) =>
  s.notifications.filter((n) => n.userId === userId && !n.read).length;
