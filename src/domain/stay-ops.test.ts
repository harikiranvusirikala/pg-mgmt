import { describe, expect, it } from "vitest";
import { assertCanCheckIn, changeRent, checkOut, currentStay, defaultPlannedEnd, moveRoom, StayError } from "./stay-ops";
import type { StayFacts } from "./types";

const stay = (more: Partial<StayFacts> = {}): StayFacts => ({
  id: "s1",
  tenantId: "t1",
  startDate: "2026-10-15",
  rooms: [{ roomId: "501", from: "2026-10-15" }],
  rent: [{ from: "2026-10-15", amount: 600000 }],
  deposit: 1000000,
  continuousStay: true,
  ...more,
});

describe("check-in", () => {
  it("is refused while another stay is open or overlaps", () => {
    expect(() => assertCanCheckIn([stay()], "2026-12-10")).toThrow(StayError);
    expect(() => assertCanCheckIn([stay({ endDate: "2026-12-20" })], "2026-12-10")).toThrow("staying until 2026-12-20");
    expect(() => assertCanCheckIn([stay({ endDate: "2026-12-10" })], "2026-12-10")).not.toThrow(); // came back the day they left
  });

  it("finds the current stay", () => {
    expect(currentStay([stay({ endDate: "2026-11-01" }), stay({ id: "s2", startDate: "2026-12-01" })], "t1", "2026-12-10")?.id).toBe("s2");
  });
});

describe("moving rooms", () => {
  it("closes the old room on the move date and opens the new one", () => {
    expect(moveRoom(stay(), "502", "2026-12-10")).toEqual([
      { roomId: "501", from: "2026-10-15", to: "2026-12-10" },
      { roomId: "502", from: "2026-12-10" },
    ]);
  });

  it("replaces the room when moving on the day they moved in", () => {
    expect(moveRoom(stay(), "502", "2026-10-15")).toEqual([{ roomId: "502", from: "2026-10-15" }]);
  });

  it("refuses the same room, dates outside the stay, and dates before the current room", () => {
    expect(() => moveRoom(stay(), "501", "2026-12-10")).toThrow("already in this room");
    expect(() => moveRoom(stay({ endDate: "2026-12-01" }), "502", "2026-12-10")).toThrow("during the stay");
    const moved = stay({ rooms: [{ roomId: "501", from: "2026-10-15", to: "2026-11-01" }, { roomId: "502", from: "2026-11-01" }] });
    expect(() => moveRoom(moved, "503", "2026-10-20")).toThrow("before they moved into their current room");
  });
});

describe("rent changes", () => {
  it("add a dated change, replacing one on the same date", () => {
    const rent = changeRent(stay(), 650000, "2026-12-15");
    expect(rent).toEqual([{ from: "2026-10-15", amount: 600000 }, { from: "2026-12-15", amount: 650000 }]);
    expect(changeRent({ ...stay(), rent }, 700000, "2026-12-15")).toEqual([{ from: "2026-10-15", amount: 600000 }, { from: "2026-12-15", amount: 700000 }]);
    expect(() => changeRent(stay(), 650000, "2026-10-01")).toThrow(StayError);
    expect(() => changeRent(stay(), 0, "2026-12-15")).toThrow(StayError);
  });
});

describe("planned leaving day", () => {
  it("defaults to the end of the current rent period", () => {
    expect(defaultPlannedEnd(stay(), { mode: "joiningDate", dueDay: 1, graceDays: 5 }, "2026-12-10")).toBe("2026-12-15");
    expect(defaultPlannedEnd(stay(), { mode: "fixedDay", dueDay: 1, graceDays: 5 }, "2026-12-10")).toBe("2027-01-01");
  });
});

describe("check-out", () => {
  it("sets the leaving day and closes the current room", () => {
    expect(checkOut(stay(), "2026-12-31")).toEqual({ endDate: "2026-12-31", rooms: [{ roomId: "501", from: "2026-10-15", to: "2026-12-31" }] });
  });

  it("refuses a second check-out and a day not after arrival", () => {
    expect(() => checkOut(stay({ endDate: "2026-12-01" }), "2026-12-31")).toThrow("already checked out");
    expect(() => checkOut(stay(), "2026-10-15")).toThrow("after the day they arrived");
  });
});
