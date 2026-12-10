import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mealCounts } from "@/domain/meals";
import { createTestDatabase } from "@test/db";
import { insertUser } from "@test/users";
import { ensureIndexes } from "./indexes";
import { absencesFor, addAbsence, mealFacts, removeAbsence, resumeMeals, setSkip } from "./meals";
import { createPg } from "./pgs";
import { addRooms, listRooms } from "./rooms";
import { checkIn } from "./stays";
import { createTenant } from "./tenants";

describe("meals", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let pgId: string;
  let by: string;
  let veg: string;
  let nonVeg: string;
  const counts = async (date: string) => mealCounts(await mealFacts(database.db, pgId, date, date), date).map((m) => [m.meal, m.veg, m.nonVeg]);

  beforeAll(async () => {
    database = await createTestDatabase();
    await ensureIndexes(database.db);
    by = (await insertUser(database.db, "Meal Owner")).id;
    pgId = await createPg(database, { name: "Meals PG" }, by);
    await addRooms(database.db, pgId, { floor: "1", roomNos: ["101"], capacity: 3 }, "2026-01-01");
    const room = (await listRooms(database.db, pgId))[0].id;
    veg = await createTenant(database.db, pgId, { name: "Veg One", foodPlan: "veg" }, "2026-12-01");
    nonVeg = await createTenant(database.db, pgId, { name: "Nonveg One", foodPlan: "nonVeg" }, "2026-12-01");
    await createTenant(database.db, pgId, { name: "Not staying", foodPlan: "veg" }, "2026-12-01");
    for (const t of [veg, nonVeg]) await checkIn(database, pgId, t, { roomId: room, startDate: "2026-12-01", rent: 500000, deposit: 0 }, by);
  });
  afterAll(async () => database.drop());

  it("counts everyone staying, and a skip (set twice) once", async () => {
    expect(await counts("2026-12-10")).toEqual([["breakfast", 1, 1], ["lunch", 1, 1], ["dinner", 1, 1]]);
    await setSkip(database.db, pgId, veg, "2026-12-10", "lunch", true, by);
    await setSkip(database.db, pgId, veg, "2026-12-10", "lunch", true, by);
    expect(await counts("2026-12-10")).toEqual([["breakfast", 1, 1], ["lunch", 0, 1], ["dinner", 1, 1]]);
    await setSkip(database.db, pgId, veg, "2026-12-10", "lunch", false, by);
    expect((await counts("2026-12-10"))[1]).toEqual(["lunch", 1, 1]);
  });

  it("skips every meal while away, and pausing then resuming", async () => {
    await addAbsence(database.db, pgId, nonVeg, "2026-12-12", "2026-12-13", by);
    expect((await counts("2026-12-13"))[0]).toEqual(["breakfast", 1, 0]);
    expect((await counts("2026-12-14"))[0]).toEqual(["breakfast", 1, 1]);

    await addAbsence(database.db, pgId, veg, "2026-12-15", null, by);
    await expect(addAbsence(database.db, pgId, veg, "2026-12-16", null, by)).rejects.toThrow("already paused");
    expect((await counts("2027-01-10"))[0]).toEqual(["breakfast", 0, 1]);
    await resumeMeals(database.db, pgId, veg, "2026-12-20");
    expect((await counts("2026-12-19"))[0]).toEqual(["breakfast", 0, 1]);
    expect((await counts("2026-12-20"))[0]).toEqual(["breakfast", 1, 1]);

    const away = await absencesFor(database.db, pgId, nonVeg, "2026-12-11");
    expect(away.map((a) => [a.from, a.to])).toEqual([["2026-12-12", "2026-12-13"]]);
    await removeAbsence(database.db, pgId, nonVeg, away[0].id);
    expect((await counts("2026-12-13"))[0]).toEqual(["breakfast", 1, 1]);
  });
});
