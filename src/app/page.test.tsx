import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import Home from "./page";

describe("landing page", () => {
  afterEach(cleanup);

  it("shows the app's name", () => {
    render(<Home />);
    expect(screen.getByRole("heading", { level: 1, name: "PG Manager" })).toBeTruthy();
  });

  it("answers the common questions and offers sign-in twice, with different names", () => {
    render(<Home />);
    expect(screen.getByRole("heading", { level: 2, name: "Questions" })).toBeTruthy();
    expect(screen.getByText("Do tenants need to sign in?")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Sign in with Google" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Continue with Google" })).toBeTruthy();
  });

  it("loads no Tag Manager without GTM_ID", () => {
    const { container } = render(<Home />);
    expect(container.innerHTML).not.toContain("googletagmanager");
  });
});
