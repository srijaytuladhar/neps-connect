/** How the signed-in viewer stands with another person. */
export type Relationship =
  | "self"
  | "none"
  | "outgoing" // the viewer asked, no answer yet
  | "incoming" // the other person asked the viewer
  | "connected"
  | "blocked" // the viewer blocked them
  | "blockedBy"; // they blocked the viewer

interface PairState {
  viewerId: string;
  otherId: string;
  connection: { requesterId: string; status: "PENDING" | "ACCEPTED" } | null;
  viewerBlocked: boolean;
  otherBlocked: boolean;
}

export function relationshipOf(state: PairState): Relationship {
  if (state.viewerId === state.otherId) return "self";
  if (state.viewerBlocked) return "blocked";
  if (state.otherBlocked) return "blockedBy";
  if (!state.connection) return "none";
  if (state.connection.status === "ACCEPTED") return "connected";
  return state.connection.requesterId === state.viewerId ? "outgoing" : "incoming";
}

/** Only strangers can be asked. A pending request in either direction needs an answer first. */
export const canSendRequest = (relationship: Relationship) => relationship === "none";

/** People who blocked you, or whom you blocked, are hidden from you while you are signed in. */
export const isHidden = (relationship: Relationship) =>
  relationship === "blocked" || relationship === "blockedBy";

/** How many people two sets of connections have in common. */
export function countMutual(mine: ReadonlySet<string>, theirs: Iterable<string>) {
  let count = 0;
  for (const id of new Set(theirs)) if (mine.has(id)) count += 1;
  return count;
}
