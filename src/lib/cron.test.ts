import { describe, expect, it } from "vitest";
import { isAuthorizedCron } from "./cron";

describe("isAuthorizedCron", () => {
  const secret = "a-long-enough-test-secret";

  it("accepts the matching bearer token", () => {
    expect(isAuthorizedCron(`Bearer ${secret}`, secret)).toBe(true);
  });

  it.each([null, "", secret, "Bearer wrong", `Bearer ${secret} `])("rejects %j", (header) => {
    expect(isAuthorizedCron(header, secret)).toBe(false);
  });

  it("rejects everything when no secret is configured", () => {
    expect(isAuthorizedCron("Bearer ", "")).toBe(false);
  });
});
