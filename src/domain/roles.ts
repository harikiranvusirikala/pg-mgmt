/**
 * Who can do what in a PG (ARCHITECTURE.md §8). Tenants are not members: their access to their own
 * data comes from a `tenants` record with their email (requireTenantSelf).
 */
export type StaffRole = "owner" | "admin";

const RANK: Record<StaffRole, number> = { admin: 1, owner: 2 };

export type StaffAction =
  | "viewPg"
  | "manageRooms"
  | "manageTenants"
  | "manageMeals"
  | "manageMoney"
  | "viewReports"
  | "manageSettings"
  | "manageLinks"
  | "manageAdmins"
  | "transferOwnership"
  | "deletePg";

/** The lowest role for each action. A unit test checks every cell. */
export const MIN_ROLE: Record<StaffAction, StaffRole> = {
  viewPg: "admin",
  manageRooms: "admin",
  manageTenants: "admin",
  manageMeals: "admin",
  manageMoney: "admin",
  viewReports: "admin",
  manageSettings: "admin",
  manageLinks: "admin",
  manageAdmins: "admin",
  transferOwnership: "owner",
  deletePg: "owner",
};

export function roleAtLeast(role: StaffRole, min: StaffRole): boolean {
  return RANK[role] >= RANK[min];
}

export function can(role: StaffRole, action: StaffAction): boolean {
  return roleAtLeast(role, MIN_ROLE[action]);
}

/** Thrown when someone has no access; the same whether or not the PG exists. */
export class NoAccessError extends Error {
  constructor() {
    super("You don't have access to this PG");
    this.name = "NoAccessError";
  }
}

/** Admins can remove other admins; nobody can remove the owner; you leave rather than remove yourself. */
export function canRemoveMember(actor: { userId: string; role: StaffRole }, target: { userId: string; role: StaffRole }): boolean {
  return target.role !== "owner" && actor.userId !== target.userId && roleAtLeast(actor.role, "admin");
}

/** Everyone but the owner can leave (the owner transfers ownership first, or deletes the PG). */
export function canLeave(role: StaffRole): boolean {
  return role !== "owner";
}
