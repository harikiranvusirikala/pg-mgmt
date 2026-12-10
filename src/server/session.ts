import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "./auth";
import { getDatabase } from "./db";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  /** Google's photo address; null without one. */
  image: string | null;
}

/**
 * The signed-in user, or null. Read from the database on every request (no `use cache: private`).
 * Server Components can't write cookies, so this never extends the session; the account menu's
 * useSession() does that through /api/auth/get-session.
 */
export const getUser = cache(async (): Promise<SessionUser | null> => {
  // The request's headers first: a request-time API, so prerendering (at build time, with no
  // environment variables) stops here and never reaches the database.
  const requestHeaders = await headers();
  await getDatabase(); // connects again after a failed connection, which Better Auth's queries never do
  const session = await getAuth().api.getSession({ headers: requestHeaders, query: { disableRefresh: true } });
  if (!session) return null;
  const { id, name, email, image } = session.user;
  return { id, name, email, image: image ?? null };
});

/**
 * The signed-in user, or a redirect to the landing page. For pages and server actions; route handlers
 * use getUser() and answer 401. Signed-out visitors normally never get here: src/proxy.ts sends them
 * to sign in first, keeping the link they opened.
 */
export async function requireUser(): Promise<SessionUser> {
  const user = await getUser();
  if (!user) redirect("/");
  return user;
}
