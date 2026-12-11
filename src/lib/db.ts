import "server-only";
import { createPrismaClient } from "./db-client";
import { requireEnv } from "./env";

const globalForPrisma = globalThis as unknown as {
  prisma?: ReturnType<typeof createPrismaClient>;
};

/**
 * One client per server instance. Kept on globalThis so that hot reload in
 * development does not open a new connection pool on every change.
 */
export function db() {
  globalForPrisma.prisma ??= createPrismaClient(requireEnv("DATABASE_URL"));
  return globalForPrisma.prisma;
}
