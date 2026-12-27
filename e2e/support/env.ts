// The environment for end-to-end runs, shared by the test runner and the server.
import { parse } from "dotenv";
import { existsSync, readFileSync } from "node:fs";

export const APP_PORT = 3100;
export const DB_PORT = 54329;
export const MAIL_PORT = 8826;
export const STORAGE_PORT = 9100;

const read = (file: string) => (existsSync(file) ? parse(readFileSync(file)) : {});

export function testEnvironment(): Record<string, string> {
  // Blank every variable the app knows first, so nothing from a developer's .env
  // (database, email or storage keys) can reach a test run.
  const names = Object.keys({ ...read(".env.example"), ...read(".env") });
  const database = `postgresql://postgres:postgres@127.0.0.1:${DB_PORT}/postgres?sslmode=disable`;
  const storage = `http://localhost:${STORAGE_PORT}`;

  return {
    ...Object.fromEntries(names.map((name) => [name, ""])),
    // The tests cover the database-backed app, not the browser demo.
    NEXT_PUBLIC_DATA_SOURCE: "supabase",
    DATABASE_URL: database,
    DIRECT_URL: database,
    NEXT_PUBLIC_APP_URL: `http://localhost:${APP_PORT}`,
    CRON_SECRET: "e2e-cron-secret-not-used-anywhere-else",
    AUTH_SECRET: "e2e-session-secret-not-used-anywhere-else",
    EMAIL_FROM: "NepsConnect <no-reply@localhost>",
    MAILPIT_URL: `http://localhost:${MAIL_PORT}`,
    S3_ENDPOINT: storage,
    S3_REGION: "local",
    S3_ACCESS_KEY_ID: "e2e",
    S3_SECRET_ACCESS_KEY: "e2e-secret",
    NEXT_PUBLIC_STORAGE_PUBLIC_URL: `${storage}/public-media`,
    NEXT_DIST_DIR: ".next-e2e",
    NEXT_TELEMETRY_DISABLED: "1",
    // Off by default in the app; the tests cover the stricter setting.
    REQUIRE_EMAIL_VERIFICATION: "true",
    // Optional: point the run at a real test project instead.
    ...read(".env.test"),
  };
}
