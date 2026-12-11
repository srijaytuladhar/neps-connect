import "server-only";
import { PrismaAdapter } from "@auth/prisma-adapter";
import type { Adapter } from "next-auth/adapters";
import type { createPrismaClient } from "../db-client";
import { generateUsername } from "./username";

type Client = ReturnType<typeof createPrismaClient>;

export function authAdapter(client: Client): Adapter {
  // The adapter is typed against @prisma/client; our generated client has the same API.
  const base = PrismaAdapter(client as unknown as Parameters<typeof PrismaAdapter>[0]);

  return {
    ...base,
    // Only OAuth reaches this, and only after the provider confirmed the email.
    async createUser(data) {
      const email = data.email.toLowerCase();
      const name = (data.name || email.split("@")[0] || "User").slice(0, 100);
      const user = await client.user.create({
        data: {
          name,
          email,
          username: await generateUsername(client, name),
          image: data.image && data.image.length <= 500 ? data.image : null,
          emailVerified: new Date(),
        },
      });
      return user;
    },
    // Provider access and refresh tokens are not needed, so they are not stored.
    async linkAccount(account) {
      const { userId, type, provider, providerAccountId } = account;
      await client.account.create({ data: { userId, type, provider, providerAccountId } });
    },
  };
}
