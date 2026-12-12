import { describe, expect, it } from "vitest";
import { canSendRequest, countMutual, isHidden, relationshipOf } from "./rules";

const base = {
  viewerId: "a",
  otherId: "b",
  connection: null,
  viewerBlocked: false,
  otherBlocked: false,
};

describe("relationshipOf", () => {
  it("knows yourself", () => {
    expect(relationshipOf({ ...base, otherId: "a" })).toBe("self");
  });
  it("starts as strangers", () => {
    expect(relationshipOf(base)).toBe("none");
  });
  it("tells the two directions of a pending request apart", () => {
    const sent = { requesterId: "a", status: "PENDING" as const };
    expect(relationshipOf({ ...base, connection: sent })).toBe("outgoing");
    expect(relationshipOf({ ...base, connection: { ...sent, requesterId: "b" } })).toBe("incoming");
  });
  it("accepts either side as connected", () => {
    const accepted = { requesterId: "b", status: "ACCEPTED" as const };
    expect(relationshipOf({ ...base, connection: accepted })).toBe("connected");
  });
  it("lets a block win over a connection", () => {
    const accepted = { requesterId: "a", status: "ACCEPTED" as const };
    expect(relationshipOf({ ...base, connection: accepted, viewerBlocked: true })).toBe("blocked");
    expect(relationshipOf({ ...base, connection: accepted, otherBlocked: true })).toBe("blockedBy");
  });
});

describe("rules", () => {
  it("allows requests only between strangers", () => {
    expect(canSendRequest("none")).toBe(true);
    for (const r of [
      "self",
      "outgoing",
      "incoming",
      "connected",
      "blocked",
      "blockedBy",
    ] as const) {
      expect(canSendRequest(r)).toBe(false);
    }
  });
  it("hides blocks in both directions", () => {
    expect(isHidden("blocked")).toBe(true);
    expect(isHidden("blockedBy")).toBe(true);
    expect(isHidden("connected")).toBe(false);
  });
  it("counts mutual connections once", () => {
    expect(countMutual(new Set(["x", "y", "z"]), ["y", "z", "z", "w"])).toBe(2);
    expect(countMutual(new Set(), ["y"])).toBe(0);
  });
});
