import { describe, expect, it } from "vitest";
import { isActive, navHref, STAFF_NAV } from "./nav";

describe("staff navigation", () => {
  it("keeps four pages in the phone's tab bar, the rest under More", () => {
    expect(STAFF_NAV.filter((i) => i.primary).map((i) => i.label)).toEqual(["Today", "Tenants", "Meals", "Money"]);
  });

  it("marks the current page", () => {
    const base = "/pg/abc";
    expect(navHref(base, "")).toBe("/pg/abc");
    expect(isActive("/pg/abc", base, "")).toBe(true);
    expect(isActive("/pg/abc/tenants", base, "")).toBe(false);
    expect(isActive("/pg/abc/tenants/t1", base, "tenants")).toBe(true);
    expect(isActive("/pg/abc/tenantsx", base, "tenants")).toBe(false);
  });
});
