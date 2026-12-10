import { describe, expect, it } from "vitest";
import { formatMoney, parseRupees, toRupeesInput } from "./money";

describe("formatMoney", () => {
  it("uses Indian digit grouping and hides zero paise", () => {
    expect(formatMoney(450000)).toBe("₹4,500");
    expect(formatMoney(12500000)).toBe("₹1,25,000");
    expect(formatMoney(0)).toBe("₹0");
  });

  it("shows paise when there are some", () => {
    expect(formatMoney(450050)).toBe("₹4,500.50");
    expect(formatMoney(5)).toBe("₹0.05");
  });

  it("shows negative amounts (a refund, a credit)", () => {
    expect(formatMoney(-150000)).toBe("-₹1,500");
  });

  it("refuses fractions of a paisa", () => {
    expect(() => formatMoney(1.5)).toThrow();
  });
});

describe("parseRupees", () => {
  it("reads what people type", () => {
    expect(parseRupees("4500")).toBe(450000);
    expect(parseRupees("4,500")).toBe(450000);
    expect(parseRupees("₹ 1,25,000")).toBe(12500000);
    expect(parseRupees("4500.5")).toBe(450050);
    expect(parseRupees("4500.05")).toBe(450005);
  });

  it("rejects anything else", () => {
    for (const bad of ["", "abc", "-100", "4500.555", "4.5.0", "1e5"]) expect(parseRupees(bad)).toBeNull();
  });

  it("round-trips through toRupeesInput", () => {
    for (const paise of [0, 5, 450000, 450050]) expect(parseRupees(toRupeesInput(paise))).toBe(paise);
  });
});
