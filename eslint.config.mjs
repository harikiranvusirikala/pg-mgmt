import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Playwright output:
    "playwright-report/**",
    "test-results/**",
    // Parallel sessions' worktrees: each holds a whole checkout.
    ".claude/worktrees/**",
    // The old Angular + Spring Boot app, removed in build step 12:
    "pg-mgmt-frontend/**",
    "pg-mgmt-backend/**",
  ]),
]);

export default eslintConfig;
