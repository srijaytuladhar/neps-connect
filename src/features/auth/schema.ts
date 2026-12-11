import { z } from "zod";
import { requiredText } from "@/lib/validation";

export const emailAddress = z
  .string("required")
  .trim()
  .toLowerCase()
  .max(254, "too_long")
  .pipe(z.email("invalid_email"));

// bcrypt ignores everything after 72 bytes, so longer passwords are refused.
export const newPassword = z
  .string("required")
  .min(8, "password_short")
  .refine((value) => new TextEncoder().encode(value).length <= 72, "password_long");

const token = z.string("required").regex(/^[a-f0-9]{64}$/, "invalid");

export const registerSchema = z.object({
  name: requiredText(100),
  email: emailAddress,
  password: newPassword,
});

export const loginSchema = z.object({
  email: emailAddress,
  password: z.string("required").min(1, "required").max(200, "too_long"),
  next: z.string().max(500).optional(),
});

export const forgotPasswordSchema = z.object({ email: emailAddress });
export const resetPasswordSchema = z.object({ token, password: newPassword });
export const verifyEmailSchema = z.object({ token });
export const emptySchema = z.object({});
