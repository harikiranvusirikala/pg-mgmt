import { describe, expect, it } from "vitest";
import { bedsOn, hasFreeBed, occupantsOn, peakOccupancy, roomLabel, roomOn, stayCovers } from "./stays";
import type { RoomFacts, StayFacts } from "./types";

const room = (id: string, capacity = 2, createdOn = "2026-01-01", archivedOn: string | null = null): RoomFacts => ({ id, roomNo: id, floor: "5", capacity, createdOn, archivedOn });
const stay = (id: string, startDate: string, rooms: StayFacts["rooms"], endDate: string | null = null): StayFacts => ({
  id,
  tenantId: `t-${id}`,
  startDate,
  endDate,
  rooms,
  rent: [{ from: startDate, amount: 500000 }],
  deposit: 0,
  continuousStay: true,
});

describe("stays", () => {
  const moved = stay("a", "2026-12-01", [{ roomId: "501", from: "2026-12-01", to: "2026-12-10" }, { roomId: "502", from: "2026-12-10" }], "2026-12-20");

  it("cover their start day but not the day they leave", () => {
    expect(stayCovers(moved, "2026-11-30")).toBe(false);
    expect(stayCovers(moved, "2026-12-01")).toBe(true);
    expect(stayCovers(moved, "2026-12-19")).toBe(true);
    expect(stayCovers(moved, "2026-12-20")).toBe(false);
  });

  it("know the room on each day, across a move", () => {
    expect(roomOn(moved, "2026-12-09")).toBe("501");
    expect(roomOn(moved, "2026-12-10")).toBe("502");
    expect(roomOn(moved, "2026-12-20")).toBeNull();
  });

  it("fill beds, and leave archived rooms out", () => {
    const rooms = [room("501"), room("502"), room("503", 3, "2026-01-01", "2026-12-05")];
    const stays = [moved, stay("b", "2026-11-01", [{ roomId: "501", from: "2026-11-01" }])];
    expect(occupantsOn(stays, "2026-12-05").get("501")).toEqual(["t-a", "t-b"]);
    expect(bedsOn(rooms, stays, "2026-12-04")).toEqual({ capacity: 7, filled: 2, vacant: 5 });
    expect(bedsOn(rooms, stays, "2026-12-12")).toEqual({ capacity: 4, filled: 2, vacant: 2 });
  });
});

describe("free beds", () => {
  const r = room("501", 2);
  const stays = [
    stay("a", "2026-12-01", [{ roomId: "501", from: "2026-12-01" }]),
    stay("b", "2026-12-15", [{ roomId: "501", from: "2026-12-15" }]),
  ];

  it("checks every day of the range, not only its first", () => {
    expect(peakOccupancy("501", stays, "2026-12-05", null)).toBe(2);
    expect(hasFreeBed(r, stays, "2026-12-05", "2026-12-15")).toBe(true); // b arrives on the 15th
    expect(hasFreeBed(r, stays, "2026-12-05", "2026-12-16")).toBe(false);
    expect(hasFreeBed(r, stays, "2026-12-05", null)).toBe(false);
  });

  it("leave out the stay being moved", () => {
    expect(hasFreeBed(r, stays, "2026-12-20", null, "b")).toBe(true);
  });

  it("count a stay that has left as gone", () => {
    const left = [stay("a", "2026-11-01", [{ roomId: "501", from: "2026-11-01" }], "2026-12-01"), stays[1]];
    expect(hasFreeBed(r, left, "2026-12-01", null)).toBe(true);
  });

  it("label rooms the way the old app did", () => {
    expect(roomLabel({ roomNo: "501", capacity: 4 }, 3)).toBe("501 (3/4)");
    expect(roomLabel({ roomNo: "502", capacity: 4 }, 4)).toBe("502 (4/4), full");
  });
});
