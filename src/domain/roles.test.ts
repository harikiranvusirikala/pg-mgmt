import { describe, expect, it } from "vitest";
import { can, canLeave, canRemoveMember, MIN_ROLE, type StaffAction } from "./roles";

describe("MIN_ROLE (ARCHITECTURE.md §8)", () => {
  const ownerOnly: StaffAction[] = ["transferOwnership", "deletePg"];
  it.each(Object.keys(MIN_ROLE) as StaffAction[])("%s", (action) => {
    expect(can("owner", action)).toBe(true);
    expect(can("admin", action)).toBe(!ownerOnly.includes(action));
  });
});

describe("member rules", () => {
  const owner = { userId: "o", role: "owner" as const };
  const admin = { userId: "a", role: "admin" as const };
  const other = { userId: "b", role: "admin" as const };

  it("let admins and the owner remove admins, never the owner or themselves", () => {
    expect(canRemoveMember(owner, admin)).toBe(true);
    expect(canRemoveMember(admin, other)).toBe(true);
    expect(canRemoveMember(admin, owner)).toBe(false);
    expect(canRemoveMember(admin, admin)).toBe(false);
  });

  it("let everyone but the owner leave", () => {
    expect(canLeave("admin")).toBe(true);
    expect(canLeave("owner")).toBe(false);
  });
});
