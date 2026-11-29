import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// Cloud sandboxes ship a preinstalled Chromium; use it when present.
const SANDBOX_CHROMIUM = "/opt/pw-browsers/chromium";
const executablePath = process.env.PW_CHROMIUM_PATH ?? (existsSync(SANDBOX_CHROMIUM) ? SANDBOX_CHROMIUM : undefined);

/**
 * E2E needs: local Supabase (`pnpm db:start`), the Inngest dev server (`pnpm inngest:dev`),
 * and the app. The app is started here unless one is already running on port 3000.
 */
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  fullyParallel: false,
  retries: 0,
  reporter: [["list"]],
  use: { baseURL: "http://localhost:3000", trace: "off" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], launchOptions: { executablePath } } }],
  webServer: {
    command: "pnpm build && pnpm start",
    url: "http://localhost:3000",
    reuseExistingServer: true,
    timeout: 240_000,
  },
});
