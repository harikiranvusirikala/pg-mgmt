import { describe, expect, it } from "vitest";
import { addMonths, firstRentDue, rentOn, rentPeriods } from "./rent";
import type { RentRules } from "./types";

const joining: RentRules = { mode: "joiningDate", dueDay: 1, graceDays: 5 };
const fixed = (dueDay: number): RentRules => ({ mode: "fixedDay", dueDay, graceDays: 5 });
const stay = (startDate: string, endDate: string | null = null, rent = [{ from: startDate, amount: 600000 }]) => ({ startDate, endDate, rent });

describe("addMonths", () => {
  it("keeps the anchor day, clamped to short months", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2026-01-31", 2)).toBe("2026-03-31");
    expect(addMonths("2028-01-31", 1)).toBe("2028-02-29");
    expect(addMonths("2026-11-15", 2)).toBe("2027-01-15");
    expect(addMonths("2026-03-31", -1)).toBe("2026-02-28");
  });
});

describe("rent on a date", () => {
  it("follows changes, and before any uses the first", () => {
    const rent = [{ from: "2026-01-01", amount: 500000 }, { from: "2026-06-01", amount: 550000 }];
    expect(rentOn(rent, "2026-05-31")).toBe(500000);
    expect(rentOn(rent, "2026-06-01")).toBe(550000);
    expect(rentOn(rent, "2025-12-01")).toBe(500000);
  });
});

describe("joining-date periods (the old app's renewal date)", () => {
  it("start on the joining day each month, due on their first day", () => {
    const periods = rentPeriods(stay("2026-10-15"), joining, "2026-12-15");
    expect(periods.map((p) => [p.from, p.to, p.dueDate, p.amount])).toEqual([
      ["2026-10-15", "2026-11-15", "2026-10-15", 600000],
      ["2026-11-15", "2026-12-15", "2026-11-15", 600000],
      ["2026-12-15", "2027-01-15", "2026-12-15", 600000],
    ]);
  });

  it("joining on the 31st falls back to month ends and returns to the 31st", () => {
    expect(rentPeriods(stay("2026-01-31"), joining, "2026-04-30").map((p) => p.from)).toEqual(["2026-01-31", "2026-02-28", "2026-03-31", "2026-04-30"]);
  });

  it("stop at the leaving day, charging the period they leave in", () => {
    const periods = rentPeriods(stay("2026-10-15", "2026-12-01"), joining, "2027-06-01");
    expect(periods.map((p) => p.from)).toEqual(["2026-10-15", "2026-11-15"]);
    expect(rentPeriods(stay("2026-10-15", "2026-11-15"), joining, "2027-06-01").map((p) => p.from)).toEqual(["2026-10-15"]);
  });

  it("use the rent in force when each period starts", () => {
    const s = stay("2026-10-15", null, [{ from: "2026-10-15", amount: 600000 }, { from: "2026-11-20", amount: 650000 }]);
    expect(rentPeriods(s, joining, "2026-12-15").map((p) => p.amount)).toEqual([600000, 600000, 650000]);
  });
});

describe("fixed-day periods", () => {
  it("prorate the first partial month by days, to the rupee", () => {
    // Joins 10 Dec, due on the 1st: 22 of December's 31 days.
    const [first, second] = rentPeriods(stay("2026-12-10"), fixed(1), "2027-01-01");
    expect(first).toEqual({ from: "2026-12-10", to: "2027-01-01", dueDate: "2026-12-10", amount: 425800, prorated: true });
    expect(second).toMatchObject({ from: "2027-01-01", to: "2027-02-01", amount: 600000, prorated: false });
  });

  it("need no proration when joining on the due day", () => {
    const periods = rentPeriods(stay("2026-12-05"), fixed(5), "2027-01-05");
    expect(periods.map((p) => [p.from, p.prorated])).toEqual([["2026-12-05", false], ["2027-01-05", false]]);
  });

  it("prorate against the period they join in when joining before the due day", () => {
    // Joins 3 Dec, due on the 5th: 2 of the 30 days from 5 Nov to 5 Dec.
    const [first] = rentPeriods(stay("2026-12-03"), fixed(5), "2026-12-31");
    expect(first).toMatchObject({ from: "2026-12-03", to: "2026-12-05", amount: 40000, prorated: true });
  });

  it("handle February and leap years", () => {
    // Joins 15 Feb 2028 (leap), due on the 1st: 15 of February's 29 days.
    const [first] = rentPeriods(stay("2028-02-15"), fixed(1), "2028-03-01");
    expect(first.amount).toBe(310300);
  });
});

describe("the rent due on arrival", () => {
  it("is a full month on joining-date rent, and the days to the due day on fixed-day rent", () => {
    expect(firstRentDue("2026-12-10", 650000, { mode: "joiningDate", dueDay: 1, graceDays: 5 })).toBe(650000);
    // 10 Dec to 1 Jan: 22 of December's 31 days of ₹6,200 = ₹4,400.
    expect(firstRentDue("2026-12-10", 620000, { mode: "fixedDay", dueDay: 1, graceDays: 5 })).toBe(440000);
    // Arriving on the due day: a full month.
    expect(firstRentDue("2027-01-01", 620000, { mode: "fixedDay", dueDay: 1, graceDays: 5 })).toBe(620000);
  });
});
