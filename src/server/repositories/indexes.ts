import type { Db } from "mongodb";

/**
 * Every index the app relies on (`npm run db:setup`, and each test database). Safe to run repeatedly.
 * Better Auth creates its own indexes on first write, except TTL ones: expired sessions and
 * verifications are removed by MongoDB, so they don't fill the 512 MB cluster.
 */
export async function ensureIndexes(db: Db): Promise<void> {
  await db.collection("sessions").createIndex({ expiresAt: 1 }, { name: "ttl_expiresAt", expireAfterSeconds: 0 });
  await db.collection("verifications").createIndex({ expiresAt: 1 }, { name: "ttl_expiresAt", expireAfterSeconds: 0 });
}
