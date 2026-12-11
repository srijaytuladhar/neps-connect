import { expect, test } from "@playwright/test";

test("responses carry security headers", async ({ request }) => {
  const headers = (await request.get("/")).headers();

  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["strict-transport-security"]).toContain("max-age=");
  expect(headers["x-powered-by"]).toBeUndefined();
});

test("cron route refuses requests without the secret", async ({ request }) => {
  expect((await request.get("/api/cron/cleanup")).status()).toBe(401);
  const wrong = await request.get("/api/cron/cleanup", {
    headers: { authorization: "Bearer wrong" },
  });
  expect(wrong.status()).toBe(401);
});

test("health check reaches the database", async ({ request }) => {
  test.skip(!process.env.DATABASE_URL, "needs .env.test");

  const response = await request.get("/api/health");
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ ok: true });
});

test("cron cleanup runs with the secret", async ({ request }) => {
  test.skip(!process.env.DATABASE_URL || !process.env.CRON_SECRET, "needs .env.test");

  const response = await request.get("/api/cron/cleanup", {
    headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
  });
  expect(response.status()).toBe(200);
});
