import { openDatabase } from "@/server/db";
import { ensureIndexes } from "@/server/repositories/indexes";
import { dropStaleTestDatabases } from "@test/db";

/** Prepares this run's throwaway database (named in playwright.config.ts). Skipped without MONGODB_URI. */
export default async function globalSetup() {
  if (process.env.E2E_HAS_DATABASE !== "1") return;
  const database = await openDatabase(process.env.E2E_MONGODB_DB!);
  try {
    await dropStaleTestDatabases(database.client);
    await ensureIndexes(database.db);
  } finally {
    await database.client.close();
  }
}
