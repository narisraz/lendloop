import { existsSync } from "node:fs";
import { defineConfig } from "@playwright/test";

const env = "apps/web/.env.local";
if (existsSync(env)) process.loadEnvFile(env);
const url = "http://localhost:3100";

export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/setup.ts",
  // The stories follow one another on one board.
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [["list"], ["json", { outputFile: "e2e/results.json" }]],
  use: {
    baseURL: url,
    channel: process.env.CI ? undefined : "chrome",
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: "npx convex dev",
      cwd: "apps/api",
      env: { CONVEX_AGENT_MODE: "anonymous" },
      url: "http://127.0.0.1:3210/version",
      reuseExistingServer: true,
      gracefulShutdown: { signal: "SIGINT", timeout: 5_000 },
    },
    {
      command: process.env.CI
        ? "npx next start -p 3100"
        : "npx next dev -p 3100",
      cwd: "apps/web",
      url,
      timeout: 90_000,
      reuseExistingServer: false,
    },
  ],
});
