import { describe, expect, it } from "vitest";
import { compareFloors, compareRoomNos, nextFloor, nextRoomNo, parseRoomNumbers, roomRange } from "./rooms";

describe("room numbers", () => {
  it("take a comma-separated list, trimmed, without repeats", () => {
    expect(parseRoomNumbers(" 501, 502 ,a-1, A-1,503")).toEqual({ ok: true, roomNos: ["501", "502", "a-1", "503"] });
  });

  it("refuse anything but letters, digits and hyphens (the old app's rule)", () => {
    expect(parseRoomNumbers("501, 5 02, 503#")).toEqual({ ok: false, error: "Invalid room number: 5 02, 503#. Use letters, digits and hyphens." });
    expect(parseRoomNumbers(" , ")).toEqual({ ok: false, error: "Enter at least one room number." });
  });

  it("fill in a range", () => {
    expect(roomRange("501", "504")).toBe("501, 502, 503, 504");
    expect(roomRange("08", "11")).toBe("08, 09, 10, 11");
    expect(roomRange("9", "11")).toBe("9, 10, 11");
    expect(roomRange("512", "501")).toBeNull();
    expect(roomRange("A1", "A5")).toBeNull();
    expect(roomRange("1", "500")).toBeNull();
  });

  it("sort the way people read them", () => {
    expect(["1001", "502", "501", "A-10", "A-2"].sort(compareRoomNos)).toEqual(["501", "502", "1001", "A-2", "A-10"]);
  });
});

describe("suggestions when adding by floor", () => {
  it("suggests the floor above the highest numbered one", () => {
    expect(nextFloor([])).toBe("1");
    expect(nextFloor(["G"])).toBe("1");
    expect(nextFloor(["G", "1", "2"])).toBe("3");
    expect(nextFloor(["5", "10", "Terrace"])).toBe("11");
  });

  it("suggests the next room number on a floor", () => {
    expect(nextRoomNo("5", [])).toBe("501");
    expect(nextRoomNo("12", [])).toBe("1201");
    expect(nextRoomNo("5", ["501", "502", "510"])).toBe("511");
    expect(nextRoomNo("G", ["G-1", "G-2"])).toBe("");
    expect(nextRoomNo("G", [])).toBe("");
  });
});

describe("floor order", () => {
  it("goes basements, ground, then upwards, then named floors", () => {
    expect(["Terrace", "10", "2", "G", "B1", "1", "B2", "Annexe"].sort(compareFloors)).toEqual(["B2", "B1", "G", "1", "2", "10", "Annexe", "Terrace"]);
    expect(["1", "Ground", "0"].sort(compareFloors)).toEqual(["0", "Ground", "1"]);
  });
});
