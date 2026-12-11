import { afterAll, describe, expect, it } from "vitest";
import { createPrismaClient } from "../db-client";
import { checkRateLimit } from "./core";
import { prismaRateLimitStore } from "./prisma-store";

// Runs only when a disposable database is provided, e.g.
//   $env:TEST_DATABASE_URL = "<test project URL>"; npm test
const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("rate limiter on PostgreSQL", () => {
  const client = createPrismaClient(url ?? "", 1);
  const key = `vitest:${Date.now()}`;

  afterAll(async () => {
    await client.rateLimit.deleteMany({ where: { key } });
    await client.$disconnect();
  });

  it("counts atomically and stores the window start unchanged", async () => {
    const store = prismaRateLimitStore(client);
    const now = new Date("2026-12-11T10:00:15Z");

    const results = await Promise.all(
      Array.from({ length: 5 }, () => checkRateLimit(store, key, 3, 60, now)),
    );

    expect(results.filter((r) => r.ok)).toHaveLength(3);
    const rows = await client.rateLimit.findMany({ where: { key } });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.count).toBe(5);
    expect(rows[0]?.windowStart.toISOString()).toBe("2026-12-11T10:00:00.000Z");
  });
});
