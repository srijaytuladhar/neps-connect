import { defineConfig, devices } from "@playwright/test";
import { APP_PORT, testEnvironment } from "./e2e/support/env";

// The tests see the same values as the server (database and cron secret).
Object.assign(process.env, testEnvironment());

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  // One small in-process database serves the whole run.
  workers: 2,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [["list"]],
  timeout: 60_000,
  use: {
    baseURL: `http://localhost:${APP_PORT}`,
    trace: "retain-on-failure",
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
  },
  projects: [
    { name: "mobile", use: { ...devices["Pixel 7"], viewport: { width: 375, height: 812 } } },
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    command: "npx tsx e2e/support/stack.ts",
    url: `http://localhost:${APP_PORT}`,
    reuseExistingServer: false,
    timeout: 600_000,
    stdout: "pipe",
  },
});
