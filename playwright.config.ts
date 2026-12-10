import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

const PORT = 3100; // separate from `npm run dev` on 3000
const isCI = !!process.env.CI;

if (existsSync(".env.local")) process.loadEnvFile(".env.local"); // MONGODB_URI; never overrides existing values
// Tests that need the database skip themselves without one (e2e/fixtures.ts: hasDatabase).
process.env.E2E_HAS_DATABASE ??= process.env.MONGODB_URI ? "1" : "0";
// One throwaway database per run: prepared by e2e/global-setup.ts, removed by e2e/global-teardown.ts.
process.env.E2E_MONGODB_DB ??= `pg_mgmt_test_${Date.now().toString(36)}_e2e`; // format: test/db.ts
// Sign-in settings shared by the web server and the signIn fixture, whose cookies the server must
// accept. A fresh secret per run: `next start` refuses Better Auth's default, and CI has none.
process.env.E2E_BASE_URL ??= `http://localhost:${PORT}`;
process.env.E2E_AUTH_SECRET ??= randomBytes(32).toString("base64");
// Locally, use the installed Google Chrome (Playwright's own browser download is blocked on the
// owner's network). CI installs Playwright's Chromium.
const channel = isCI ? undefined : "chrome";

export default defineConfig({
  testDir: "./e2e",
  // Every save is a round trip to the Atlas cluster in Mumbai, with four workers sharing it.
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : "list",
  globalSetup: "./e2e/global-setup.ts",
  globalTeardown: "./e2e/global-teardown.ts",
  use: {
    baseURL: process.env.E2E_BASE_URL,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel } },
    // Phones in Chrome's device emulation: screen size, touch and a mobile viewport.
    { name: "phone", use: { ...devices["iPhone 13"], defaultBrowserType: "chromium", channel } },
  ],
  webServer: {
    // Test against a production build, as the Next.js testing guide recommends.
    command: `npm run build && npm run start -- --port ${PORT}`,
    url: process.env.E2E_BASE_URL,
    reuseExistingServer: false, // a running server would point at another database
    timeout: 300_000,
    env: {
      // Without a database the app still builds and serves public pages: the driver connects on first use.
      MONGODB_URI: process.env.MONGODB_URI || "mongodb://127.0.0.1:1/unused",
      MONGODB_DB: process.env.E2E_MONGODB_DB,
      // Otherwise .env.local's port 3000 leaks in, and Better Auth rejects requests from port 3100.
      BETTER_AUTH_URL: process.env.E2E_BASE_URL,
      BETTER_AUTH_SECRET: process.env.E2E_AUTH_SECRET,
      // Placeholders: the tests stop at the redirect to Google and never contact it.
      GOOGLE_CLIENT_ID: "e2e-placeholder.apps.googleusercontent.com",
      GOOGLE_CLIENT_SECRET: "e2e-google-placeholder-secret",
      // Never Tag Manager in tests, even if .env.local sets GTM_ID.
      GTM_ID: "",
    },
  },
});
