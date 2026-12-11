import type { createPrismaClient } from "../db-client";
import type { RateLimitStore } from "./core";

type Client = ReturnType<typeof createPrismaClient>;

export function prismaRateLimitStore(client: Client): RateLimitStore {
  return {
    async increment(key, windowStart) {
      // A single statement, so concurrent requests cannot both read the old count.
      const rows = await client.$queryRaw<{ count: number }[]>`
        INSERT INTO "RateLimit" ("key", "windowStart", "count")
        VALUES (${key}, ${windowStart}, 1)
        ON CONFLICT ("key", "windowStart")
        DO UPDATE SET "count" = "RateLimit"."count" + 1, "updatedAt" = CURRENT_TIMESTAMP
        RETURNING "count"
      `;
      const row = rows[0];
      if (!row) throw new Error("Rate limit upsert returned no row");
      return row.count;
    },
  };
}
