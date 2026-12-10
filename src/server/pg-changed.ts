import "server-only";
import { revalidatePath } from "next/cache";

/**
 * Call from a server action after it changes a PG (created, renamed, members, rooms, tenants, money…),
 * so this page and the others the browser keeps (Back/Forward, prefetched) show the change. As in
 * Family Tree: `refresh()` from next/cache made the action's response hang under Cache Components.
 */
export function pgChanged(pgId?: string): void {
  revalidatePath("/dashboard");
  if (pgId) revalidatePath(`/pg/${pgId}`, "layout");
}
