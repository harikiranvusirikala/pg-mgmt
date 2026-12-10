import "server-only";
import { MIN_ROLE, NoAccessError, type StaffAction } from "@/domain/roles";
import { getDatabase } from "./db";
import { roleInPg } from "./repositories/pgs";
import { requireUser } from "./session";

export { NoAccessError };

/**
 * The check at the start of every server action, route handler and data load for a PG (§8): signed
 * in (else a redirect to sign in) and an admin or owner allowed `action`. Otherwise NoAccessError,
 * the same whether or not the PG exists.
 */
export async function requireRole(pgId: string, action: StaffAction = "viewPg") {
  const user = await requireUser();
  const { db } = await getDatabase();
  const { role, pg } = await roleInPg(db, pgId, user.id);
  if (MIN_ROLE[action] === "owner" && role !== "owner") throw new NoAccessError();
  return { user, role, pg, db, pgId: pg._id.toHexString() };
}

/** For `.catch()` after a require: turns "no access" into null, and lets anything else (redirects too) through. */
export function noAccessToNull(error: unknown): null {
  if (error instanceof NoAccessError) return null;
  throw error;
}
