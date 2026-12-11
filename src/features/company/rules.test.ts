import { describe, expect, it } from "vitest";
import { canEditCompany, canManageAdmins, canRemoveMember } from "./rules";

describe("company page permissions", () => {
  it("lets members edit and only owners manage admins", () => {
    expect(canEditCompany("ADMIN")).toBe(true);
    expect(canEditCompany(null)).toBe(false);
    expect(canManageAdmins("OWNER")).toBe(true);
    expect(canManageAdmins("ADMIN")).toBe(false);
  });

  it("never leaves a page without an owner", () => {
    expect(canRemoveMember("OWNER", "ADMIN", 1)).toBe(true);
    expect(canRemoveMember("OWNER", "OWNER", 1)).toBe(false);
    expect(canRemoveMember("OWNER", "OWNER", 2)).toBe(true);
    expect(canRemoveMember("ADMIN", "ADMIN", 2)).toBe(false);
  });
});
