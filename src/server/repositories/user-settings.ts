import type { Db } from "mongodb";
import { DEFAULT_PHONE_TABS, parsePhoneTabs } from "@/components/shell/nav";
import { toObjectId } from "@/server/ids";
import { collections } from "./collections";

/** The user's phone tab bar after Today; the default until they choose. */
export async function phoneTabsFor(db: Db, userId: string): Promise<string[]> {
  const doc = await collections(db).userSettings.findOne({ _id: toObjectId(userId) }, { projection: { phoneTabs: 1 } });
  return parsePhoneTabs(doc?.phoneTabs) ?? DEFAULT_PHONE_TABS;
}

/** Saves the user's tabs (already checked with parsePhoneTabs). */
export async function setPhoneTabs(db: Db, userId: string, tabs: string[]): Promise<void> {
  await collections(db).userSettings.updateOne({ _id: toObjectId(userId) }, { $set: { phoneTabs: tabs, updatedAt: new Date() } }, { upsert: true });
}
