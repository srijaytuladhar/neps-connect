// Makes the dummy users answer, so chat and requests can be tried with one login.
import { newId, notify } from "./actions";
import type { State } from "./types";

const REPLIES = [
  "Thanks for the message!",
  "Sounds good. Let me check and get back to you.",
  "Sure, that works for me.",
  "Great, talk soon.",
];

export const hasDue = (s: State, at = Date.now()) => s.pending.some((p) => p.dueAt <= at);

export function runDue(s: State, at = Date.now()) {
  const due = s.pending.filter((p) => p.dueAt <= at);
  s.pending = s.pending.filter((p) => p.dueAt > at);

  for (const event of due) {
    if (event.kind === "accept") {
      const c = s.connections.find((x) => x.id === event.connectionId);
      const other = s.users.find((u) => u.id === c?.addresseeId);
      if (!c || !other || c.status !== "PENDING") continue;
      c.status = "ACCEPTED";
      notify(
        s,
        c.requesterId,
        other.id,
        "accepted your connection request",
        `/in/${other.username}`,
      );
    } else {
      const conversation = s.conversations.find((c) => c.id === event.conversationId);
      const recipient = conversation?.memberIds.find((id) => id !== event.senderId);
      if (!conversation || !recipient) continue;
      // Nothing arrives if the two are no longer connected.
      const connected = s.connections.some(
        (c) =>
          c.status === "ACCEPTED" &&
          [c.requesterId, c.addresseeId].includes(recipient) &&
          [c.requesterId, c.addresseeId].includes(event.senderId),
      );
      if (!connected) continue;
      // The dummy user has seen everything sent to them.
      for (const m of s.messages)
        if (m.conversationId === conversation.id && m.senderId === recipient) m.read = true;
      const count = s.messages.filter((m) => m.conversationId === conversation.id).length;
      s.messages.push({
        id: newId(),
        conversationId: conversation.id,
        senderId: event.senderId,
        text: REPLIES[count % REPLIES.length]!,
        createdAt: new Date(at).toISOString(),
        read: false,
      });
    }
  }
}
