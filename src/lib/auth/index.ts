import "server-only";
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { db } from "../db";
import { authAdapter } from "./adapter";
import { SESSION_MAX_AGE_SEC, useSecureCookies } from "./cookie";

export const googleEnabled = Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);

// There is no Credentials provider: Auth.js cannot combine it with database
// sessions. Password sign-in is our own action (features/auth/actions.ts),
// which creates the same kind of session row and cookie.
export const { handlers, auth, signIn, signOut } = NextAuth(() => ({
  adapter: authAdapter(db()),
  session: { strategy: "database", maxAge: SESSION_MAX_AGE_SEC },
  providers: googleEnabled ? [Google] : [],
  trustHost: true,
  useSecureCookies,
  pages: { signIn: "/login", error: "/login" },
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider !== "google") return false;
      if (!profile?.email || !profile.email_verified) return false;

      const user = await db().user.findUnique({
        where: { email: profile.email.toLowerCase() },
        select: { deletedAt: true, suspendedAt: true },
      });
      return !user?.deletedAt && !user?.suspendedAt;
    },
    session({ session, user }) {
      session.user.id = user.id;
      return session;
    },
  },
}));
