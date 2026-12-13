"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/ui/form-message";
import { getDatabase } from "@/server/db";
import { setPhoneTabs } from "@/server/repositories/user-settings";
import { getUser } from "@/server/session";
import { PHONE_TAB_CHOICES, parsePhoneTabs } from "./nav";

/** Saves the signed-in user's phone tab bar (after Today). Theirs alone: no PG role needed. */
export async function savePhoneTabsAction(tabs: string[]): Promise<FormState> {
  const user = await getUser();
  if (!user) return { error: "Sign in again to save your tabs." };
  const parsed = parsePhoneTabs(tabs);
  if (!parsed) return { error: `Choose ${PHONE_TAB_CHOICES} pages besides Today.` };
  const { db } = await getDatabase();
  await setPhoneTabs(db, user.id, parsed);
  revalidatePath("/pg/[pgId]", "layout"); // every PG's pages, including ones the browser kept
  return { saved: true };
}
