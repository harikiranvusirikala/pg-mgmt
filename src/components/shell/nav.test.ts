import { describe, expect, it } from "vitest";
import { DEFAULT_PHONE_TABS, isActive, navHref, parsePhoneTabs, splitNav } from "./nav";

describe("staff navigation", () => {
  it("puts Today, Tenants, Rooms and Money in the phone's tab bar by default, the rest under More", () => {
    const { bar, more } = splitNav(DEFAULT_PHONE_TABS);
    expect(bar.map((i) => i.label)).toEqual(["Today", "Tenants", "Rooms", "Money"]);
    expect(more.map((i) => i.label)).toEqual(["Meals", "Reports", "Settings"]);
  });

  it("keeps Today first, then the user's three tabs in their order", () => {
    const { bar, more } = splitNav(["meals", "money", "settings"]);
    expect(bar.map((i) => i.label)).toEqual(["Today", "Meals", "Money", "Settings"]);
    expect(more.map((i) => i.label)).toEqual(["Rooms", "Tenants", "Reports"]);
  });

  it("accepts only three different pages other than Today", () => {
    expect(parsePhoneTabs(["rooms", "meals", "money"])).toEqual(["rooms", "meals", "money"]);
    expect(parsePhoneTabs(["", "meals", "money"])).toBeNull(); // Today is fixed, not a choice
    expect(parsePhoneTabs(["rooms", "rooms", "money"])).toBeNull();
    expect(parsePhoneTabs(["rooms", "money"])).toBeNull();
    expect(parsePhoneTabs(["rooms", "meals", "money", "reports"])).toBeNull();
    expect(parsePhoneTabs(["rooms", "meals", "admin"])).toBeNull();
    expect(parsePhoneTabs(undefined)).toBeNull();
    // Something unreadable saved falls back to the default.
    expect(splitNav(["nope"]).bar.map((i) => i.label)).toEqual(["Today", "Tenants", "Rooms", "Money"]);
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
