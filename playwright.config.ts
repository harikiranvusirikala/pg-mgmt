import { defineConfig, devices } from "@playwright/test";

const PORT = 3100; // separate from `npm run dev` on 3000
const isCI = !!process.env.CI;
process.env.E2E_BASE_URL ??= `http://localhost:${PORT}`;
// Locally, use the installed Google Chrome (Playwright's own browser download is blocked on the
// owner's network). CI installs Playwright's Chromium.
const channel = isCI ? undefined : "chrome";

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : "list",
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
    reuseExistingServer: false,
    timeout: 300_000,
  },
});
