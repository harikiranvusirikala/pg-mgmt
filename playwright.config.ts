import { randomBytes } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { defineConfig, devices, type Project } from "@playwright/test";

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
// Playwright's own Chromium, locally as on CI. The owner's installed Google Chrome is centrally
// managed and crashed mid-test under parallel runs; Playwright's build (revision 1255) is already in
// ~/Library/Caches/ms-playwright. Set E2E_CHROME=1 to use the installed Chrome instead.
const channel = process.env.E2E_CHROME === "1" ? "chrome" : undefined;

/**
 * Focused runs (`npm run test:e2e:focus`): only the specs listed in the git-ignored `.e2e-focus`
 * (one name per line, e.g. `meals` or `meals:phone`; `#` comments), and no rebuild when nothing in
 * src/ changed since the last build. The full suite (`npm run test:e2e`) runs before every commit.
 */
const focus = process.env.E2E_FOCUS === "1";
const focusEntries = focus && existsSync(".e2e-focus")
  ? readFileSync(".e2e-focus", "utf8").split("\n").map((l) => l.replace(/#.*/, "").trim()).filter(Boolean)
  : [];
const focusSpecs = focusEntries.map((e) => e.split(":")[0]);
const focusProjects = new Set(focusEntries.map((e) => e.split(":")[1]).filter(Boolean));

/** The newest change under these folders, in ms. */
function newest(dirs: string[]): number {
  let latest = 0;
  for (const dir of dirs) {
    if (!existsSync(dir)) continue;
    for (const entry of readdirSync(dir, { recursive: true, encoding: "utf8" })) {
      latest = Math.max(latest, statSync(path.join(dir, entry)).mtimeMs);
    }
  }
  return latest;
}
const buildIsFresh = focus && existsSync(".next/BUILD_ID") && statSync(".next/BUILD_ID").mtimeMs > newest(["src", "public"]);

const allProjects: Project[] = [
  { name: "desktop", use: { ...devices["Desktop Chrome"], channel } },
  // Phones in Chrome's device emulation: screen size, touch and a mobile viewport.
  { name: "phone", use: { ...devices["iPhone 13"], defaultBrowserType: "chromium", channel } },
];

export default defineConfig({
  testDir: "./e2e",
  ...(focusSpecs.length > 0 && { testMatch: focusSpecs.map((name) => `**/${name}.spec.ts`) }),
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
  projects: allProjects.filter((project) => focusProjects.size === 0 || focusProjects.has(project.name!)),
  webServer: {
    // Test against a production build, as the Next.js testing guide recommends.
    // The server's output also goes to e2e-server.log (git-ignored), for reading after a failed run.
    command: `${buildIsFresh ? "" : "npm run build && "}npm run start -- --port ${PORT} 2>&1 | tee e2e-server.log`,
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
