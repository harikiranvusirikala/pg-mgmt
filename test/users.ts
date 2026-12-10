import { ObjectId, type Db } from "mongodb";

/** Inserts a user the way Better Auth stores them, for database tests. */
export async function insertUser(db: Db, name: string, email = `${name.toLowerCase().replace(/\W+/g, ".")}@example.com`) {
  const _id = new ObjectId();
  await db.collection("users").insertOne({ _id, name, email, emailVerified: true, image: null, createdAt: new Date(), updatedAt: new Date() });
  return { id: _id.toHexString(), name, email };
}
