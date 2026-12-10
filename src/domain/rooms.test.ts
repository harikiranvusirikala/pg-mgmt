import { describe, expect, it } from "vitest";
import { compareRoomNos, parseRoomNumbers, roomRange } from "./rooms";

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
