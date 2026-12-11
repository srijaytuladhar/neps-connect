import { describe, expect, it } from "vitest";
import { checkRateLimit, rateLimitKey, windowStartFor, type RateLimitStore } from "./core";

function memoryStore(): RateLimitStore {
  const counts = new Map<string, number>();
  return {
    async increment(key, windowStart) {
      const id = `${key}@${windowStart.getTime()}`;
      const next = (counts.get(id) ?? 0) + 1;
      counts.set(id, next);
      return next;
    },
  };
}

const at = (iso: string) => new Date(iso);

describe("windowStartFor", () => {
  it("rounds down to the start of the window", () => {
    expect(windowStartFor(at("2026-12-11T10:00:59.999Z"), 60)).toEqual(at("2026-12-11T10:00:00Z"));
    expect(windowStartFor(at("2026-12-11T10:01:00.000Z"), 60)).toEqual(at("2026-12-11T10:01:00Z"));
  });
});

describe("checkRateLimit", () => {
  it("allows up to the limit and then refuses", async () => {
    const store = memoryStore();
    const now = at("2026-12-11T10:00:15Z");
    const results = [];
    for (let i = 0; i < 4; i++) results.push(await checkRateLimit(store, "k", 3, 60, now));

    expect(results.map((r) => r.ok)).toEqual([true, true, true, false]);
    expect(results.map((r) => r.remaining)).toEqual([2, 1, 0, 0]);
    expect(results[3]?.retryAfterSec).toBe(45);
  });

  it("starts again in the next window", async () => {
    const store = memoryStore();
    await checkRateLimit(store, "k", 1, 60, at("2026-12-11T10:00:00Z"));
    const blocked = await checkRateLimit(store, "k", 1, 60, at("2026-12-11T10:00:30Z"));
    const allowed = await checkRateLimit(store, "k", 1, 60, at("2026-12-11T10:01:00Z"));

    expect(blocked.ok).toBe(false);
    expect(allowed.ok).toBe(true);
  });

  it("counts each key separately", async () => {
    const store = memoryStore();
    await checkRateLimit(store, "a", 1, 60);
    expect((await checkRateLimit(store, "b", 1, 60)).ok).toBe(true);
  });

  it("rejects nonsense settings", async () => {
    await expect(checkRateLimit(memoryStore(), "k", 0, 60)).rejects.toThrow(RangeError);
    await expect(checkRateLimit(memoryStore(), "k", 1, 0)).rejects.toThrow(RangeError);
  });
});

describe("rateLimitKey", () => {
  it("does not contain the identifier", () => {
    const key = rateLimitKey("login", "someone@example.com");
    expect(key).toMatch(/^login:[0-9a-f]{32}$/);
    expect(key).not.toContain("example");
  });

  it("is stable and scoped", () => {
    expect(rateLimitKey("login", "x")).toBe(rateLimitKey("login", "x"));
    expect(rateLimitKey("login", "x")).not.toBe(rateLimitKey("signup", "x"));
  });
});
