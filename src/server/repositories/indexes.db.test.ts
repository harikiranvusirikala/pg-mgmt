import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDatabase } from "@test/db";
import { ensureIndexes } from "./indexes";

describe("ensureIndexes", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  beforeAll(async () => {
    database = await createTestDatabase();
  });
  afterAll(async () => database.drop());

  it("removes expired sessions and verifications, and can run twice", async () => {
    await ensureIndexes(database.db);
    await ensureIndexes(database.db);
    for (const name of ["sessions", "verifications"]) {
      const ttl = (await database.db.collection(name).indexes()).find((i) => i.name === "ttl_expiresAt");
      expect(ttl).toMatchObject({ key: { expiresAt: 1 }, expireAfterSeconds: 0 });
    }
  });
});
