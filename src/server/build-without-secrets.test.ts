// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

// The first Vercel deploy (and any build) has no MONGODB_URI, BETTER_AUTH_SECRET or Google keys:
// importing the auth module and its route must not need them.
const KEYS = ["MONGODB_URI", "MONGODB_DB", "BETTER_AUTH_SECRET", "BETTER_AUTH_URL", "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"] as const;
const saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
afterEach(() => {
  for (const k of KEYS) if (saved[k] === undefined) delete process.env[k];
  else process.env[k] = saved[k];
});

it("imports the auth module and route without any secrets", async () => {
  for (const k of KEYS) delete process.env[k];
  vi.resetModules();
  await expect(import("./auth")).resolves.toHaveProperty("getAuth");
  await expect(import("@/app/api/auth/[...all]/route")).resolves.toHaveProperty("GET");
});
