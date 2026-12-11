import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { ActionFailure, assertActor, runAction } from "./action-core";
import { safeNextPath } from "./safe-path";
import { slugify, uniqueSlug } from "./slug";

const schema = z.object({ name: z.string().min(1, "required") });

describe("server action wrapper", () => {
  it("never runs the handler for invalid input", async () => {
    const handler = vi.fn();
    const result = await runAction(schema, { name: "" }, handler);

    expect(result).toEqual({
      ok: false,
      error: { code: "validation", fields: { name: "required" } },
    });
    expect(handler).not.toHaveBeenCalled();
  });

  it("hides unexpected errors and keeps their message out of the log", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const result = await runAction(schema, { name: "x" }, async () => {
      throw new Error("duplicate key for ram@example.com");
    });

    expect(result).toEqual({ ok: false, error: { code: "unknown" } });
    expect(log.mock.calls.flat().join(" ")).not.toContain("ram@example.com");
    log.mockRestore();
  });

  it("requires a session, and a confirmed email where asked", () => {
    const unverified = { id: "u1", emailVerified: null };

    expect(() => assertActor(null, {})).toThrow(new ActionFailure("unauthenticated"));
    expect(assertActor(unverified, {})).toBe(unverified);
    expect(() => assertActor(unverified, { verified: true })).toThrow("unverified");
  });
});

describe("redirect targets", () => {
  it("stays on this site", () => {
    expect(safeNextPath("/settings?tab=1")).toBe("/settings?tab=1");
    for (const value of ["https://evil.com", "//evil.com", "/\\evil.com", "/a\nb", null]) {
      expect(safeNextPath(value), String(value)).toBe("/profile/edit");
    }
  });
});

describe("slugs", () => {
  it("keeps Latin letters and digits", () => {
    expect(slugify("Café Himāl & Sons!")).toBe("cafe-himal-sons");
    expect(slugify("नेपाल")).toBe("");
  });

  it("skips taken and reserved names, and falls back for non-Latin text", async () => {
    const options = { fallback: "company", maxLength: 40, reserved: new Set(["new"]) };

    const taken = await uniqueSlug("Acme", { ...options, isTaken: async (s) => s === "acme" });
    expect(taken).toMatch(/^acme-[a-z0-9]{4}$/);
    expect(await uniqueSlug("New", { ...options, isTaken: async () => false })).not.toBe("new");
    expect(await uniqueSlug("नेपाल", { ...options, isTaken: async () => false })).toBe("company");
  });
});
