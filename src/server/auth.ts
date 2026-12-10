import "server-only";
import { betterAuth } from "better-auth";
import { authOptions, type AuthEnv } from "./auth-options";
import { lazyDatabase } from "./db";

const create = () => betterAuth(authOptions(lazyDatabase(), process.env as AuthEnv));
let instance: ReturnType<typeof create> | undefined;

/**
 * Better Auth (F1): Google sign-in, with users and sessions in MongoDB. Created on first use, not at
 * import, so building the app needs no secrets or database (the first Vercel deploy has none).
 * Routes: app/api/auth/[...all].
 */
export function getAuth() {
  return (instance ??= create());
}
