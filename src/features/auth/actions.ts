"use server";

import { after } from "next/server";
import { getLocale } from "next-intl/server";
import { publicAction, userAction, enforceRateLimit, ActionFailure } from "@/lib/action";
import { googleEnabled, signIn, signOut } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { emailVerificationRequired } from "@/lib/auth/verification";
import { generateUsername } from "@/lib/auth/username";
import { db } from "@/lib/db";
import { appUrl, clientIp } from "@/lib/request";
import { safeNextPath } from "@/lib/safe-path";
import { sendAuthEmail } from "./emails";
import {
  emptySchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from "./schema";
import { consumeToken, issueToken } from "./tokens";

const HOUR = 60 * 60;

/**
 * Answers the same way whether or not the email is taken. Emails are sent after
 * the response, so timing does not give it away either.
 */
export async function register(input: unknown) {
  return publicAction(registerSchema, input, async ({ name, email, password }) => {
    await enforceRateLimit("register", await clientIp(), 10, HOUR);

    const passwordHash = await hashPassword(password);
    const existing = await db().user.findUnique({ where: { email }, select: { id: true } });
    const [base, locale] = await Promise.all([appUrl(), getLocale()]);

    if (existing) {
      await enforceRateLimit("register-exists", email, 3, HOUR);
      after(() =>
        sendAuthEmail({ kind: "exists", to: email, url: `${base}/forgot-password`, locale }),
      );
      return { confirmEmail: emailVerificationRequired() };
    }

    const user = await db().user.create({
      data: { name, email, passwordHash, username: await generateUsername(db(), name), locale },
      select: { id: true },
    });
    if (!emailVerificationRequired()) return { confirmEmail: false };
    const token = await issueToken(db(), user.id, "EMAIL_VERIFY");
    after(() =>
      sendAuthEmail({
        kind: "verify",
        to: email,
        url: `${base}/verify-email?token=${token}`,
        locale,
      }),
    );
    return { confirmEmail: emailVerificationRequired() };
  });
}

export async function login(input: unknown) {
  return publicAction(loginSchema, input, async ({ email, password, next }) => {
    await enforceRateLimit("login-ip", await clientIp(), 30, 15 * 60);
    await enforceRateLimit("login-email", email, 10, 15 * 60);

    const user = await db().user.findUnique({
      where: { email },
      select: { id: true, passwordHash: true, deletedAt: true, suspendedAt: true },
    });
    const valid = await verifyPassword(password, user?.passwordHash);
    if (!user || !valid || user.deletedAt) throw new ActionFailure("invalid_credentials");
    // Only revealed to someone who knows the password.
    if (user.suspendedAt) throw new ActionFailure("suspended");

    await createSession(user.id);
    return { next: safeNextPath(next) };
  });
}

export async function logout() {
  await signOut({ redirectTo: "/" });
}

export async function signInWithGoogle(formData: FormData) {
  if (!googleEnabled) return;
  await signIn("google", { redirectTo: safeNextPath(formData.get("next")) });
}

export async function verifyEmail(input: unknown) {
  return publicAction(verifyEmailSchema, input, async ({ token }) => {
    await enforceRateLimit("verify", await clientIp(), 20, HOUR);

    const userId = await consumeToken(db(), token, "EMAIL_VERIFY");
    if (!userId) throw new ActionFailure("invalid_token");
    await db().user.update({ where: { id: userId }, data: { emailVerified: new Date() } });
    return undefined;
  });
}

export async function resendVerification() {
  return userAction(emptySchema, {}, async (_data, user) => {
    if (user.emailVerified) return undefined;
    await enforceRateLimit("resend-verification", user.id, 3, HOUR);

    const [base, locale] = await Promise.all([appUrl(), getLocale()]);
    const token = await issueToken(db(), user.id, "EMAIL_VERIFY");
    after(() =>
      sendAuthEmail({
        kind: "verify",
        to: user.email,
        url: `${base}/verify-email?token=${token}`,
        locale,
      }),
    );
    return undefined;
  });
}

export async function requestPasswordReset(input: unknown) {
  return publicAction(forgotPasswordSchema, input, async ({ email }) => {
    await enforceRateLimit("reset-ip", await clientIp(), 10, HOUR);
    await enforceRateLimit("reset-email", email, 3, HOUR);

    const [base, locale] = await Promise.all([appUrl(), getLocale()]);
    after(async () => {
      const user = await db().user.findFirst({
        where: { email, deletedAt: null },
        select: { id: true },
      });
      if (!user) return;
      const token = await issueToken(db(), user.id, "PASSWORD_RESET");
      await sendAuthEmail({
        kind: "reset",
        to: email,
        url: `${base}/reset-password?token=${token}`,
        locale,
      });
    });
    return undefined;
  });
}

export async function resetPassword(input: unknown) {
  return publicAction(resetPasswordSchema, input, async ({ token, password }) => {
    await enforceRateLimit("reset-submit", await clientIp(), 10, HOUR);

    const userId = await consumeToken(db(), token, "PASSWORD_RESET");
    if (!userId) throw new ActionFailure("invalid_token");

    const user = await db().user.findUniqueOrThrow({
      where: { id: userId },
      select: { emailVerified: true },
    });
    await db().$transaction([
      db().user.update({
        where: { id: userId },
        // Following an emailed link also proves the address belongs to them.
        data: {
          passwordHash: await hashPassword(password),
          emailVerified: user.emailVerified ?? new Date(),
        },
      }),
      // Sign out everywhere, including anyone who knew the old password.
      db().session.deleteMany({ where: { userId } }),
    ]);
    return undefined;
  });
}
