import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DateText, FoodMark, Money } from "./blocks";

describe("building blocks", () => {
  it("Money shows rupees with Indian grouping", () => {
    render(<Money paise={12500000} />);
    expect(screen.getByText("₹1,25,000")).toBeTruthy();
  });

  it("DateText is a <time> with the machine-readable date", () => {
    render(<DateText date="2026-12-10" />);
    expect(screen.getByText("10 Dec 2026").getAttribute("datetime")).toBe("2026-12-10");
  });

  it("FoodMark has a name for screen readers, or shows the words", () => {
    const { rerender } = render(<FoodMark plan="nonVeg" />);
    expect(screen.getByRole("img", { name: "Non-Veg" })).toBeTruthy();
    rerender(<FoodMark plan="veg" label />);
    expect(screen.getByText("Veg")).toBeTruthy();
    expect(screen.queryByRole("img")).toBeNull();
  });
});
