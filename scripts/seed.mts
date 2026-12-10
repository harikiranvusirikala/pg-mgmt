// Loads the demo PG (test/seed.ts) into the development database: `npm run seed`. Its owner is
// SEED_OWNER_EMAIL if set, otherwise the most recent user who signed in locally (sign in once first).
// Refuses any database but a _dev one, and replaces the demo PG from an earlier run.
import { today } from "@/domain/dates";
import { closeDatabase, getDatabase } from "@/server/db";
import { ensureIndexes } from "@/server/repositories/indexes";
import { deletePg } from "@/server/repositories/pgs";
import { SEED_PG_NAME, seedDemoPg } from "@test/seed";

try {
  const database = await getDatabase();
  const { db } = database;
  if (!db.databaseName.endsWith("_dev")) throw new Error(`npm run seed only writes to a development database (…_dev); MONGODB_DB is ${db.databaseName}.`);
  await ensureIndexes(db);
  const email = process.env.SEED_OWNER_EMAIL?.trim().toLowerCase();
  const owner = email ? await db.collection("users").findOne({ email }) : await db.collection("users").findOne({}, { sort: { createdAt: -1 } });
  if (!owner) throw new Error(email ? `No user with the email ${email} in ${db.databaseName}: sign in locally first.` : `No users in ${db.databaseName}: sign in locally (npm run dev) first.`);
  for (const old of await db.collection("pgs").find({ name: SEED_PG_NAME }).toArray()) await deletePg(database, old._id.toHexString());
  const pgId = await seedDemoPg(database, owner._id.toHexString(), today());
  console.log(`Created "${SEED_PG_NAME}" for ${owner.email} in ${db.databaseName}: http://localhost:3000/pg/${pgId}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await closeDatabase();
}
