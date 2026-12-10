import { describe, expect, it } from "vitest";
import { allocationSeries, collectionsByMonth, datesBetween } from "./reports";
import type { PaymentFacts, RoomFacts, StayFacts } from "./types";

describe("reports", () => {
  it("list every day of a range", () => {
    expect(datesBetween("2026-12-30", "2027-01-02")).toEqual(["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"]);
  });

  it("chart beds day by day", () => {
    const rooms: RoomFacts[] = [{ id: "r", roomNo: "501", floor: "5", capacity: 2, createdOn: "2026-01-01" }];
    const stays: StayFacts[] = [{ id: "s", tenantId: "t", startDate: "2026-12-02", endDate: "2026-12-03", rooms: [{ roomId: "r", from: "2026-12-02" }], rent: [], deposit: 0, continuousStay: false }];
    expect(allocationSeries(rooms, stays, "2026-12-01", "2026-12-03").map((d) => d.filled)).toEqual([0, 1, 0]);
  });

  it("total collections per month, less refunds and voided payments", () => {
    const p = (paidOn: string, amount: number, more: Partial<PaymentFacts> = {}): PaymentFacts => ({ id: paidOn, stayId: "s", direction: "in", amount, paidOn, ...more });
    const payments = [p("2026-10-31", 100), p("2026-12-01", 500), p("2026-12-05", 200, { direction: "out" }), p("2026-12-06", 999, { voided: true }), p("2025-01-01", 7)];
    expect(collectionsByMonth(payments, "2026-12-10", 3)).toEqual([
      { month: "2026-10", amount: 100 },
      { month: "2026-11", amount: 0 },
      { month: "2026-12", amount: 300 },
    ]);
  });
});
