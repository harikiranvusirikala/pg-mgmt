import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { StayError } from "@/domain/stay-ops";
import { DEFAULT_RENT_RULES } from "@/domain/types";
import { createTestDatabase } from "@test/db";
import { insertUser } from "@test/users";
import { collections } from "./collections";
import { ensureIndexes } from "./indexes";
import { createPg, roleInPg } from "./pgs";
import { addRooms, listRooms } from "./rooms";
import { changeStayRent, checkIn, checkOutStay, moveStay, setContinuousStay, staysForPg } from "./stays";
import { createTenant, dismissTenant, joinPg, listTenants, tenanciesForEmail, updateTenant } from "./tenants";

describe("tenants and stays", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let pgId: string;
  let ownerId: string;
  let room501: string;
  let room502: string;
  beforeAll(async () => {
    database = await createTestDatabase();
    await ensureIndexes(database.db);
    const owner = await insertUser(database.db, "Stay Owner");
    ownerId = owner.id;
    pgId = await createPg(database, { name: "Stays PG" }, owner.id);
    await addRooms(database.db, pgId, { floor: "5", roomNos: ["501"], capacity: 1 }, "2026-01-01");
    await addRooms(database.db, pgId, { floor: "5", roomNos: ["502"], capacity: 2 }, "2026-01-01");
    const rooms = await listRooms(database.db, pgId);
    room501 = rooms.find((r) => r.roomNo === "501")!.id;
    room502 = rooms.find((r) => r.roomNo === "502")!.id;
  });
  afterAll(async () => database.drop());

  it("adds tenants, refuses a second one with the same email, and changes food plans from a date", async () => {
    const id = await createTenant(database.db, pgId, { name: "Ravi Kumar", phone: "9848012345", email: "ravi.kumar@gmail.com", foodPlan: "veg" }, "2026-12-01");
    await expect(createTenant(database.db, pgId, { name: "Ravi again", email: "RaviKumar@gmail.com", foodPlan: "veg" }, "2026-12-01")).rejects.toBeInstanceOf(StayError);
    await updateTenant(database.db, pgId, id, { foodPlan: "nonVeg", foodPlanFrom: "2026-12-11" });
    const doc = await collections(database.db).tenants.findOne({ name: "Ravi Kumar" });
    expect(doc?.foodPlans).toEqual([{ from: "2026-12-01", plan: "veg" }, { from: "2026-12-11", plan: "nonVeg" }]);
  });

  it("joins by link as waiting, and dismissing takes them off the list until they join again", async () => {
    const { pg } = await roleInPg(database.db, pgId, ownerId);
    const id = await joinPg(database.db, pg, { email: "vamsi.k@gmail.com" }, { name: "Vamsi", phone: "9555567890", foodPlan: "nonVeg" }, "2026-12-10");
    expect((await listTenants(database.db, pgId, "2026-12-10")).find((t) => t.id === id)).toMatchObject({ status: "waiting", joinedVia: "link", foodPlan: "nonVeg" });
    await dismissTenant(database.db, pgId, id);
    expect((await listTenants(database.db, pgId, "2026-12-10")).some((t) => t.id === id)).toBe(false);
    expect(await joinPg(database.db, pg, { email: "Vamsi.K+again@gmail.com" }, { name: "Vamsi K", phone: "9555567890", foodPlan: "nonVeg" }, "2026-12-11")).toBe(id);
    expect(await tenanciesForEmail(database.db, "vamsik@gmail.com")).toEqual([{ pgId, pgName: "Stays PG", tenantId: id }]);
  });

  it("checks in with a deposit, refuses a full room and a second open stay", async () => {
    const asha = await createTenant(database.db, pgId, { name: "Asha", foodPlan: "veg" }, "2026-12-01");
    const bala = await createTenant(database.db, pgId, { name: "Bala", foodPlan: "veg" }, "2026-12-01");
    const stayId = await checkIn(database, pgId, asha, { roomId: room501, startDate: "2026-12-01", rent: 600000, deposit: 1000000 }, ownerId);
    const deposit = await collections(database.db).charges.findOne({ stayId: new (await import("mongodb")).ObjectId(stayId) });
    expect(deposit).toMatchObject({ kind: "deposit", amount: 1000000, dueDate: "2026-12-01" });
    await expect(checkIn(database, pgId, bala, { roomId: room501, startDate: "2026-12-05", rent: 600000, deposit: 0 }, ownerId)).rejects.toThrow("Room 501 has no free bed from that day.");
    await expect(checkIn(database, pgId, asha, { roomId: room502, startDate: "2026-12-05", rent: 600000, deposit: 0 }, ownerId)).rejects.toThrow("already staying");
    expect((await listTenants(database.db, pgId, "2026-12-10")).find((t) => t.id === asha)).toMatchObject({ status: "current", roomNo: "501", since: "2026-12-01", continuousStay: true });
  });

  it("moves rooms, changes rent, plans the leaving day and checks out", async () => {
    const chitra = await createTenant(database.db, pgId, { name: "Chitra", foodPlan: "nonVeg" }, "2026-11-01");
    const stayId = await checkIn(database, pgId, chitra, { roomId: room502, startDate: "2026-11-01", rent: 550000, deposit: 0 }, ownerId);
    await expect(moveStay(database, pgId, stayId, room501, "2026-12-10")).rejects.toThrow("no free bed"); // Asha is in 501
    await moveStay(database, pgId, stayId, room502, "2026-12-10").catch((e) => expect(e).toBeInstanceOf(StayError)); // already there
    await changeStayRent(database.db, pgId, stayId, 600000, "2026-12-01");
    const planned = await setContinuousStay(database.db, pgId, stayId, false, DEFAULT_RENT_RULES, "2026-12-10");
    expect(planned).toBe("2027-01-01"); // joining-date periods from 1 Nov: the current one ends 1 Jan
    expect((await listTenants(database.db, pgId, "2026-12-10")).find((t) => t.id === chitra)).toMatchObject({ continuousStay: false, leavingOn: "2027-01-01" });
    await checkOutStay(database.db, pgId, stayId, "2026-12-31");
    const stay = (await staysForPg(database.db, pgId)).find((s) => s.id === stayId)!;
    expect(stay).toMatchObject({ endDate: "2026-12-31", plannedEndDate: null, rent: [{ from: "2026-11-01", amount: 550000 }, { from: "2026-12-01", amount: 600000 }] });
    expect(stay.rooms).toEqual([{ roomId: room502, from: "2026-11-01", to: "2026-12-31" }]);
    expect((await listTenants(database.db, pgId, "2027-01-05")).find((t) => t.id === chitra)?.status).toBe("past");
    await expect(dismissTenant(database.db, pgId, chitra)).rejects.toThrow("They've stayed here");
  });
});
