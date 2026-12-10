import { describe, expect, it } from "vitest";
import { initials } from "./initials";

describe("initials", () => {
  it("takes the first and last words", () => {
    expect(initials("Ravi Kumar")).toBe("RK");
    expect(initials("  Sai Teja Reddy ")).toBe("SR");
    expect(initials("priya")).toBe("P");
  });

  it("copes with no name", () => {
    expect(initials("")).toBe("?");
    expect(initials(null)).toBe("?");
  });
});
