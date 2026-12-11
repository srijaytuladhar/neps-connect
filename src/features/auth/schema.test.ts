import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { loginSchema, newPassword, registerSchema, verifyEmailSchema } from "./schema";

describe("sign up and sign in rules", () => {
  it("normalises the email address", () => {
    const parsed = registerSchema.parse({
      name: "  Sita Sharma ",
      email: " Sita@Example.COM ",
      password: "long enough",
    });
    expect(parsed).toMatchObject({ name: "Sita Sharma", email: "sita@example.com" });
  });

  it("requires 8 characters and refuses what bcrypt would cut off", () => {
    expect(newPassword.safeParse("1234567").success).toBe(false);
    expect(newPassword.safeParse("12345678").success).toBe(true);
    expect(newPassword.safeParse("a".repeat(73)).success).toBe(false);
    // 25 Devanagari letters are 75 bytes.
    expect(newPassword.safeParse("क".repeat(25)).success).toBe(false);
  });

  it("does not apply the new-password rules when signing in", () => {
    expect(loginSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
  });

  it("accepts only tokens of the expected shape", () => {
    expect(verifyEmailSchema.safeParse({ token: "a".repeat(64) }).success).toBe(true);
    expect(verifyEmailSchema.safeParse({ token: "' OR 1=1" }).success).toBe(false);
  });
});

describe("passwords", () => {
  it("verifies only the right password, and nothing for a missing account", async () => {
    const hash = await hashPassword("correct horse");

    expect(await verifyPassword("correct horse", hash)).toBe(true);
    expect(await verifyPassword("wrong horse", hash)).toBe(false);
    expect(await verifyPassword("no-account-has-this-password", null)).toBe(false);
  });
});
