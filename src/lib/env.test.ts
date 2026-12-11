import { describe, expect, it } from "vitest";
import { requireEnv } from "./env";

describe("requireEnv", () => {
  it("returns a valid value", () => {
    const url = "postgresql://user:pass@localhost:6543/postgres";
    expect(requireEnv("DATABASE_URL", { DATABASE_URL: url })).toBe(url);
  });

  it("rejects a missing, short or non-postgres value", () => {
    expect(() => requireEnv("DATABASE_URL", {})).toThrow(/DATABASE_URL/);
    expect(() => requireEnv("DATABASE_URL", { DATABASE_URL: "https://x.test" })).toThrow();
    expect(() => requireEnv("CRON_SECRET", { CRON_SECRET: "short" })).toThrow(/CRON_SECRET/);
  });

  it("never puts the value in the error", () => {
    expect(() => requireEnv("CRON_SECRET", { CRON_SECRET: "hunter2" })).toThrow(
      expect.objectContaining({ message: expect.not.stringContaining("hunter2") }),
    );
  });
});
