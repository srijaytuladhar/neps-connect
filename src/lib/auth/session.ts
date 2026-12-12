import "server-only";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "../db";
import { SESSION_COOKIE, SESSION_MAX_AGE_SEC, useSecureCookies } from "./cookie";
import { auth } from "./index";
import { emailVerificationRequired } from "./verification";

async function loadCurrentUser() {
  // Anonymous visitors cost no database query.
  if (!(await cookies()).has(SESSION_COOKIE)) return null;

  const id = (await auth())?.user?.id;
  if (!id) return null;

  const user = await db().user.findFirst({
    where: { id, deletedAt: null, suspendedAt: null },
    select: {
      id: true,
      name: true,
      username: true,
      email: true,
      emailVerified: true,
      role: true,
      image: true,
      avatarKey: true,
    },
  });

  // With confirmation off everyone counts as confirmed. The stored value is left alone.
  if (user && !emailVerificationRequired()) user.emailVerified ??= new Date();
  return user;
}

/** The signed-in user, looked up once per request. */
export const getCurrentUser = cache(loadCurrentUser);

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof loadCurrentUser>>>;

/** For pages: sends anonymous visitors to the login screen. */
export async function requireUser(returnTo: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  return user;
}

/** Used by password sign-in. Auth.js reads the row and cookie like its own. */
export async function createSession(userId: string) {
  const sessionToken = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_MAX_AGE_SEC * 1000);
  await db().session.create({ data: { sessionToken, userId, expires } });

  (await cookies()).set(SESSION_COOKIE, sessionToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: useSecureCookies,
    path: "/",
    expires,
  });
}
