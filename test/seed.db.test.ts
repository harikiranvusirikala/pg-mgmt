import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DEFAULT_RENT_RULES } from "@/domain/types";
import { ensureIndexes } from "@/server/repositories/indexes";
import { duesForPg } from "@/server/repositories/money";
import { listTenants } from "@/server/repositories/tenants";
import { createTestDatabase } from "./db";
import { seedDemoPg } from "./seed";
import { insertUser } from "./users";

const today = "2026-12-10";

describe("the demo PG (npm run seed)", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let pgId: string;
  beforeAll(async () => {
    database = await createTestDatabase();
    await ensureIndexes(database.db);
    pgId = await seedDemoPg(database, (await insertUser(database.db, "Seed Owner")).id, today);
  }, 180_000); // a few hundred database calls: about 50 s against Atlas from India
  afterAll(async () => database?.drop());

  it("has current, waiting and past tenants, and two people with dues", async () => {
    const tenants = await listTenants(database.db, pgId, today);
    const by = (status: string) => tenants.filter((t) => t.status === status).map((t) => t.name);
    expect(by("waiting").sort()).toEqual(["Rahul Sharma", "Vamsi Krishna"]);
    expect(by("current")).toContain("Deepak Rao"); // came back
    expect(by("current")).toHaveLength(21);
    const dues = await duesForPg(database.db, pgId, DEFAULT_RENT_RULES, today);
    const owing = dues.filter((d) => d.due > 0);
    expect(owing.map((d) => d.name).sort()).toEqual(["Mohammed Irfan", "Sai Teja Reddy"]);
    expect(owing.find((d) => d.name === "Sai Teja Reddy")?.due).toBe(250000); // ₹6,500 rent, ₹4,000 paid
  });
});
