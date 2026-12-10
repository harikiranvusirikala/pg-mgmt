import { test as base, expect } from "@playwright/test";
import { watchPolicyViolations } from "./policy-violations";

export { expect };

interface Fixtures {
  /**
   * Content Security Policy violations on the test's page. Every test fails if there are any,
   * so the tests check that the policy blocks nothing the app uses.
   */
  policyViolations: string[];
}

export const test = base.extend<Fixtures>({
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
});
