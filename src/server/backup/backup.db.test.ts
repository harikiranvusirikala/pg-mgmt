import { BSON, type Db } from "mongodb";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { ensureIndexes } from "@/server/repositories/indexes";
import { recordPayment } from "@/server/repositories/money";
import { createPg } from "@/server/repositories/pgs";
import { addRooms, listRooms } from "@/server/repositories/rooms";
import { checkIn } from "@/server/repositories/stays";
import { createTenant } from "@/server/repositories/tenants";
import { createTestDatabase } from "@test/db";
import { insertUser } from "@test/users";
import { backupDatabase, restoreDatabase } from "./archive";
import { decrypt, encrypt } from "./crypt";

let source: Awaited<ReturnType<typeof createTestDatabase>>;
let target: Awaited<ReturnType<typeof createTestDatabase>>;
beforeAll(async () => {
  [source, target] = await Promise.all([createTestDatabase(), createTestDatabase()]);
  await ensureIndexes(source.db);
});
afterAll(async () => {
  await Promise.all([source?.drop(), target?.drop()]);
});

const key = Buffer.alloc(32, 3);
const canonical = (value: unknown) => BSON.EJSON.stringify(value, { relaxed: false });
const everything = async (db: Db, name: string) => canonical(await db.collection(name).find({}, { sort: { _id: 1 } }).toArray());
const indexes = async (db: Db, name: string) => (await db.collection(name).listIndexes().toArray()).sort((a, b) => a.name.localeCompare(b.name));

describe("nightly backup and restore against MongoDB (F12)", () => {
  test("a PG with rooms, a tenant, a stay and a payment comes back exactly, with its indexes, without sign-in leftovers", async () => {
    const by = (await insertUser(source.db, "Backup Owner")).id;
    const pgId = await createPg(source, { name: "Sri Sai Residency" }, by);
    await addRooms(source.db, pgId, { floor: "5", roomNos: ["501", "502"], capacity: 2 }, "2026-01-01");
    const room = (await listRooms(source.db, pgId))[0].id;
    const tenantId = await createTenant(source.db, pgId, { name: "Ravi", phone: "9848012345", foodPlan: "veg" }, "2026-10-01");
    await checkIn(source, pgId, tenantId, { roomId: room, startDate: "2026-10-15", rent: 600000, deposit: 1000000 }, by);
    await recordPayment(source, pgId, { tenantId, direction: "in", amount: 600000, method: "upi", paidOn: "2026-10-15" }, by, "2026-12-10");
    await source.db.collection("sessions").insertOne({ token: "secret", userId: by, expiresAt: new Date(Date.now() + 86_400_000) });
    await source.db.collection("verifications").insertOne({ identifier: "state", value: "x", expiresAt: new Date(Date.now() + 600_000) });

    const file = encrypt((await backupDatabase(source.db)).data, key);
    const header = await restoreDatabase(target.db, decrypt(file, key));

    const restored = Object.keys(header.collections);
    for (const name of ["pgs", "memberships", "rooms", "tenants", "stays", "payments", "users"]) expect(restored, name).toContain(name);
    expect(header.collections.rooms.count).toBe(2);
    for (const name of restored) {
      expect(await everything(target.db, name), name).toBe(await everything(source.db, name));
      expect(await indexes(target.db, name), name).toEqual(await indexes(source.db, name));
    }
    const targetNames = (await target.db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name);
    expect(targetNames).not.toContain("sessions");
    expect(targetNames).not.toContain("verifications");
  });

  test("restoring over existing records is refused unless replacing", async () => {
    const { data } = await backupDatabase(source.db);
    await expect(restoreDatabase(target.db, data)).rejects.toThrow(/already has records in .*rooms.*add --replace to replace them/);

    await target.db.collection("rooms").deleteMany({ roomNo: "502" }); // a change the restore must undo
    await restoreDatabase(target.db, data, { replace: true });
    expect(await everything(target.db, "rooms")).toBe(await everything(source.db, "rooms"));
  });
});
