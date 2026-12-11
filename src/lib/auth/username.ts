import type { createPrismaClient } from "../db-client";
import { uniqueSlug } from "../slug";
import { RESERVED_USERNAMES } from "./reserved";

export function generateUsername(client: ReturnType<typeof createPrismaClient>, name: string) {
  return uniqueSlug(name, {
    fallback: "member",
    maxLength: 30,
    reserved: RESERVED_USERNAMES,
    isTaken: async (username) =>
      (await client.user.findUnique({ where: { username }, select: { id: true } })) !== null,
  });
}
