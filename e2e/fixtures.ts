import { test as base, expect, type Page } from "@playwright/test";
import { betterAuth } from "better-auth";
import { testUtils } from "better-auth/plugins";
import { ObjectId } from "mongodb";
import { authOptions } from "@/server/auth-options";
import { openDatabase, type Database } from "@/server/db";
import { watchPolicyViolations } from "./policy-violations";

export { expect };

export interface TestUser {
  id: string;
  name: string;
  email: string;
}

/** Whether this run has a database (MONGODB_URI in .env.local, or the CI secret). */
export const hasDatabase = process.env.E2E_HAS_DATABASE === "1";

interface Fixtures {
  /**
   * Content Security Policy violations on the test's pages. Every test fails if there are any,
   * so the tests check that the policy blocks nothing the app uses.
   */
  policyViolations: string[];
  /**
   * Another person's page (a tenant, a second admin, the cook): a new browser context on the same
   * device as the test's project (a phone run gets a phone), watched for CSP violations, closed at the end.
   */
  openPage: (options?: { userAgent?: string }) => Promise<Page>;
  /** Signs `page` in as a brand-new user, created directly in this run's database. */
  signIn: (page: Page, name: string, options?: { email?: string; image?: string }) => Promise<TestUser>;
}

interface WorkerFixtures {
  database: Database;
  testHelpers: Awaited<ReturnType<typeof createTestAuth>>;
}

/**
 * The app's own Better Auth settings (same base URL and secret, so the same cookie names and
 * signatures), plus testUtils. testUtils lives only here: the app has no test-login route.
 */
async function createTestAuth(database: Database) {
  const options = authOptions(database, {
    BETTER_AUTH_URL: process.env.E2E_BASE_URL,
    BETTER_AUTH_SECRET: process.env.E2E_AUTH_SECRET,
    GOOGLE_CLIENT_ID: "unused",
    GOOGLE_CLIENT_SECRET: "unused",
  });
  const auth = betterAuth({
    ...options,
    user: {}, // validateUserInfo only runs inside a request; testUtils creates users outside one
    plugins: [...options.plugins, testUtils()],
  });
  return (await auth.$context).test;
}

export const test = base.extend<Fixtures, WorkerFixtures>({
  policyViolations: [
    async ({}, provide) => {
      const violations: string[] = [];
      await provide(violations);
      expect(violations, "Content Security Policy violations").toEqual([]);
    },
    { auto: true },
  ],

  page: async ({ page, policyViolations }, provide) => {
    watchPolicyViolations(page, policyViolations);
    await provide(page);
  },

  openPage: async ({ browser, policyViolations }, provide, testInfo) => {
    const contexts: import("@playwright/test").BrowserContext[] = [];
    const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch, baseURL } = testInfo.project.use;
    await provide(async (options = {}) => {
      // `userAgent` stands in for another phone, such as Android on the (iPhone) phone project.
      const context = await browser.newContext({ viewport, userAgent: options.userAgent ?? userAgent, deviceScaleFactor, isMobile, hasTouch, baseURL });
      contexts.push(context);
      const page = await context.newPage();
      watchPolicyViolations(page, policyViolations);
      return page;
    });
    for (const context of contexts) await context.close();
  },

  database: [
    async ({}, provide) => {
      const database = await openDatabase(process.env.E2E_MONGODB_DB!);
      try {
        await provide(database);
      } finally {
        await database.client.close();
      }
    },
    { scope: "worker" },
  ],

  testHelpers: [async ({ database }, provide) => provide(await createTestAuth(database)), { scope: "worker" }],

  signIn: async ({ testHelpers, policyViolations }, provide) => {
    await provide(async (page, name, { email: fixedEmail, image } = {}) => {
      watchPolicyViolations(page, policyViolations);
      // A fresh user per call, so parallel tests never share one. Ids are ObjectIds, like real users'.
      const id = new ObjectId().toHexString();
      const email = fixedEmail ?? `${name.toLowerCase().replace(/\W+/g, ".")}.${id.slice(-6)}@example.com`;
      const user = await testHelpers.saveUser(testHelpers.createUser({ id, name, email, image }));
      await page.context().addCookies(await testHelpers.getCookies({ userId: user.id }));
      return { id: user.id, name: user.name, email: user.email };
    });
  },
});
