import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { StayError } from "@/domain/stay-ops";
import type { RentRules } from "@/domain/types";
import { createTestDatabase } from "@test/db";
import { insertUser } from "@test/users";
import { ensureIndexes } from "./indexes";
import { addCharge, duesForPg, listPayments, moneyForTenant, recordPayment, releaseDeposit, voidEntry } from "./money";
import { createPg } from "./pgs";
import { addRooms, listRooms } from "./rooms";
import { checkIn, checkOutStay } from "./stays";
import { createTenant } from "./tenants";

const rules: RentRules = { mode: "joiningDate", dueDay: 1, graceDays: 5 };

describe("money", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  let pgId: string;
  let by: string;
  let tenantId: string;
  let stayId: string;

  beforeAll(async () => {
    database = await createTestDatabase();
    await ensureIndexes(database.db);
    by = (await insertUser(database.db, "Money Owner")).id;
    pgId = await createPg(database, { name: "Sri Sai Residency" }, by);
    await addRooms(database.db, pgId, { floor: "5", roomNos: ["501"], capacity: 2 }, "2026-01-01");
    const room = (await listRooms(database.db, pgId))[0].id;
    tenantId = await createTenant(database.db, pgId, { name: "Ravi", phone: "9848012345", foodPlan: "veg" }, "2026-10-01");
    stayId = await checkIn(database, pgId, tenantId, { roomId: room, startDate: "2026-10-15", rent: 600000, deposit: 1000000 }, by);
  });
  afterAll(async () => database.drop());

  it("owes rent and deposit, and payments with receipt numbers bring it down", async () => {
    // By 10 Dec: deposit 10,000 + rent for Oct and Nov = 22,000.
    expect((await moneyForTenant(database.db, pgId, tenantId, rules, "2026-12-10")).ledger.due).toBe(2200000);
    const first = await recordPayment(database, pgId, { tenantId, direction: "in", amount: 1600000, method: "upi", paidOn: "2026-10-15", reference: "412345678901" }, by, "2026-12-10");
    expect(first.receiptNo).toBe("SSR-0001");
    const dues = await duesForPg(database.db, pgId, rules, "2026-12-10");
    expect(dues).toEqual([expect.objectContaining({ tenantId, name: "Ravi", roomNo: "501", due: 600000, overdueSince: "2026-11-15", overdue: true, staying: true })]);
    await expect(recordPayment(database, pgId, { tenantId, direction: "in", amount: 100, method: "cash", paidOn: "2027-01-01" }, by, "2026-12-10")).rejects.toBeInstanceOf(StayError);
  });

  it("issues unique, consecutive receipt numbers even for payments at the same moment", async () => {
    const results = await Promise.all(Array.from({ length: 5 }, () => recordPayment(database, pgId, { tenantId, direction: "in", amount: 100, method: "cash", paidOn: "2026-12-10" }, by, "2026-12-10")));
    expect(results.map((r) => r.receiptNo).sort()).toEqual(["SSR-0002", "SSR-0003", "SSR-0004", "SSR-0005", "SSR-0006"]);
    for (const r of results) await voidEntry(database.db, pgId, "payment", r.id, "test");
    await expect(voidEntry(database.db, pgId, "payment", results[0].id, "again")).rejects.toBeInstanceOf(StayError);
    expect((await listPayments(database.db, pgId, { month: "2026-12" })).every((p) => p.voided)).toBe(true);
  });

  it("adds extra charges and discounts", async () => {
    await addCharge(database.db, pgId, { tenantId, kind: "extra", amount: 85000, dueDate: "2026-12-01", description: "Electricity, November" }, by, "2026-12-10");
    await addCharge(database.db, pgId, { tenantId, kind: "discount", amount: 85000, dueDate: "2026-12-05", description: "Goodwill" }, by, "2026-12-10");
    expect((await moneyForTenant(database.db, pgId, tenantId, rules, "2026-12-10")).ledger.due).toBe(600000);
  });

  it("settles at check-out: releases the deposit, then a refund brings it to zero", async () => {
    await checkOutStay(database.db, pgId, stayId, "2026-12-15");
    // Owes Nov rent (6,000); rent from 15 Dec isn't charged as they left that day. Deposit 10,000 held.
    const before = await moneyForTenant(database.db, pgId, tenantId, rules, "2026-12-20");
    expect(before.settlement).toEqual({ release: 1000000, refund: 400000, owed: 0 });
    expect(await releaseDeposit(database.db, pgId, tenantId, rules, "2026-12-20", by)).toEqual({ refund: 400000, owed: 0 });
    await recordPayment(database, pgId, { tenantId, direction: "out", amount: 400000, method: "upi", paidOn: "2026-12-20" }, by, "2026-12-20");
    const after = await moneyForTenant(database.db, pgId, tenantId, rules, "2026-12-20");
    expect(after.ledger).toMatchObject({ balance: 0, depositOutstanding: 0 });
    expect(after.settlement).toBeNull();
    await expect(releaseDeposit(database.db, pgId, tenantId, rules, "2026-12-20", by)).rejects.toThrow("no deposit left");
  });
});
