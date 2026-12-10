import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Home from "./page";

describe("landing page", () => {
  it("shows the app's name", () => {
    render(<Home />);
    expect(screen.getByRole("heading", { level: 1, name: "PG Manager" })).toBeTruthy();
  });
});
