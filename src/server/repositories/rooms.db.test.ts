import { ObjectId } from "mongodb";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDatabase } from "@test/db";
import { insertUser } from "@test/users";
import { collections } from "./collections";
import { ensureIndexes } from "./indexes";
import { createPg } from "./pgs";
import { addRooms, listRooms, removeRoom, RoomError, updateRoom } from "./rooms";

describe("rooms", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let pgId: string;
  beforeAll(async () => {
    database = await createTestDatabase();
    await ensureIndexes(database.db);
    const owner = await insertUser(database.db, "Room Owner");
    pgId = await createPg(database, { name: "Rooms PG" }, owner.id);
  });
  afterAll(async () => database.drop());

  /** A tenant staying in `roomId` from `from` (to `to`, exclusive). */
  async function stayIn(roomId: string, from: string, to?: string) {
    await collections(database.db).stays.insertOne({
      _id: new ObjectId(),
      pgId: new ObjectId(pgId),
      tenantId: new ObjectId(),
      startDate: from,
      ...(to && { endDate: to }),
      rooms: [{ roomId: new ObjectId(roomId), from }],
      rent: [{ from, amount: 500000 }],
      deposit: 0,
      continuousStay: true,
      createdAt: new Date(),
    });
  }

  it("adds rooms on a floor, in reading order, and refuses numbers already used", async () => {
    expect(await addRooms(database.db, pgId, { floor: "5", roomNos: ["510", "501", "502"], capacity: 4, defaultRent: 600000 }, "2026-12-10")).toBe(3);
    await addRooms(database.db, pgId, { floor: "G", roomNos: ["G-1"], capacity: 2 }, "2026-12-10");
    expect((await listRooms(database.db, pgId)).map((r) => r.roomNo)).toEqual(["G-1", "501", "502", "510"]); // ground floor first
    await expect(addRooms(database.db, pgId, { floor: "5", roomNos: ["503", "501"], capacity: 4 }, "2026-12-10")).rejects.toThrow("Already added: 501.");
  });

  it("keeps capacity at or above the tenants staying, today or later", async () => {
    const room = (await listRooms(database.db, pgId)).find((r) => r.roomNo === "502")!;
    await stayIn(room.id, "2026-12-01");
    await stayIn(room.id, "2026-12-20"); // arrives later
    await expect(updateRoom(database.db, pgId, room.id, { capacity: 1 }, "2026-12-10")).rejects.toThrow("Room 502 has 2 tenants, so its capacity can't be less than 2.");
    await updateRoom(database.db, pgId, room.id, { capacity: 2, comments: "Corner room", defaultRent: 650000 }, "2026-12-10");
    expect((await listRooms(database.db, pgId)).find((r) => r.id === room.id)).toMatchObject({ capacity: 2, comments: "Corner room", defaultRent: 650000 });
  });

  it("removes an empty room; archives one with history, freeing its number", async () => {
    const rooms = await listRooms(database.db, pgId);
    const occupied = rooms.find((r) => r.roomNo === "502")!;
    await expect(removeRoom(database.db, pgId, occupied.id, "2026-12-10")).rejects.toBeInstanceOf(RoomError);

    const never = rooms.find((r) => r.roomNo === "G-1")!;
    expect(await removeRoom(database.db, pgId, never.id, "2026-12-10")).toBe("deleted");

    const used = rooms.find((r) => r.roomNo === "510")!;
    await stayIn(used.id, "2026-10-01", "2026-12-01"); // left before today
    expect(await removeRoom(database.db, pgId, used.id, "2026-12-10")).toBe("archived");
    expect((await listRooms(database.db, pgId)).map((r) => r.roomNo)).toEqual(["501", "502"]);
    expect((await listRooms(database.db, pgId, { includeArchived: true })).map((r) => r.roomNo)).toContain("510");
    await addRooms(database.db, pgId, { floor: "5", roomNos: ["510"], capacity: 3 }, "2026-12-10"); // the number is free again
  });

  it("keeps PGs apart", async () => {
    const other = await insertUser(database.db, "Other Owner");
    const otherPg = await createPg(database, { name: "Other PG" }, other.id);
    await addRooms(database.db, otherPg, { floor: "5", roomNos: ["501"], capacity: 4 }, "2026-12-10"); // same number, another PG
    const theirs = (await listRooms(database.db, otherPg))[0];
    await expect(updateRoom(database.db, pgId, theirs.id, { capacity: 9 }, "2026-12-10")).rejects.toThrow("This room no longer exists.");
  });
});
