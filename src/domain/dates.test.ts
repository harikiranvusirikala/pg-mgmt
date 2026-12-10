import { describe, expect, it } from "vitest";
import { addDays, daysBetween, formatDate, isIsoDate, today } from "./dates";

describe("isIsoDate", () => {
  it("accepts real calendar dates only", () => {
    expect(isIsoDate("2026-12-10")).toBe(true);
    expect(isIsoDate("2028-02-29")).toBe(true);
    expect(isIsoDate("2026-02-29")).toBe(false);
    expect(isIsoDate("2026-13-01")).toBe(false);
    expect(isIsoDate("10-12-2026")).toBe(false);
    expect(isIsoDate(20261210)).toBe(false);
  });
});

describe("today", () => {
  it("is the date in India, not on the server", () => {
    // 20:00 UTC on 9 Dec is 01:30 on 10 Dec in India.
    expect(today(new Date("2026-12-09T20:00:00Z"))).toBe("2026-12-10");
    expect(today(new Date("2026-12-09T18:00:00Z"))).toBe("2026-12-09");
  });
});

describe("addDays and daysBetween", () => {
  it("cross months, years and leap days", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(daysBetween("2026-12-10", "2027-01-10")).toBe(31);
    expect(daysBetween("2027-01-10", "2026-12-10")).toBe(-31);
  });
});

describe("formatDate", () => {
  it("formats the way people in India write dates", () => {
    expect(formatDate("2026-12-10")).toBe("10 Dec 2026");
    expect(formatDate("2026-12-10", { year: false })).toBe("10 Dec");
    expect(formatDate("2026-12-10", { weekday: true })).toBe("Thu, 10 Dec");
  });
});
