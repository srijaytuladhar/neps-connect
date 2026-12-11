import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

/** Builds a client. App code must use `db()` from "./db"; this is for scripts and tests. */
export function createPrismaClient(connectionString: string, maxConnections = 5) {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString, max: maxConnections }),
  });
}
