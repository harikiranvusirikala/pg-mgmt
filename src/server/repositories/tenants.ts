import { MongoServerError, ObjectId, type Db } from "mongodb";
import type { IsoDate } from "@/domain/dates";
import { foodPlanOn, nextFoodPlan, withFoodPlanChange } from "@/domain/meals";
import { StayError } from "@/domain/stay-ops";
import { roomOn, stayCovers } from "@/domain/stays";
import type { FoodPlan, FoodPlanChange, MealName } from "@/domain/types";
import { emailKey } from "../email";
import { toObjectId } from "../ids";
import type { Database } from "@/server/db";
import { collections, type PgDoc, type TenantDoc } from "./collections";
import { staysForPg } from "./stays";

export type TenantStatus = "current" | "waiting" | "past";

export interface TenantRow {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  foodPlan: FoodPlan;
  /** A saved change that hasn't started yet (it starts at the next open breakfast). */
  nextFoodPlan?: FoodPlanChange;
  joinedVia: "link" | "admin";
  status: TenantStatus;
  stayId?: string;
  roomId?: string;
  roomNo?: string;
  since?: IsoDate;
  continuousStay?: boolean;
  leavingOn?: IsoDate;
}

/** Everyone in the PG: staying, waiting for a room (joined by link, not dismissed) or past. */
export async function listTenants(db: Db, pgId: string, today: IsoDate): Promise<TenantRow[]> {
  const c = collections(db);
  const pg = toObjectId(pgId);
  const [tenants, stays, rooms] = await Promise.all([c.tenants.find({ pgId: pg }).toArray(), staysForPg(db, pgId), c.rooms.find({ pgId: pg }, { projection: { roomNo: 1 } }).toArray()]);
  const roomNo = new Map(rooms.map((r) => [r._id.toHexString(), r.roomNo]));
  const rows: TenantRow[] = [];
  for (const t of tenants) {
    const id = t._id.toHexString();
    const theirs = stays.filter((s) => s.tenantId === id).sort((a, b) => b.startDate.localeCompare(a.startDate));
    // Current: covering today, or starting later (booked ahead).
    const active = theirs.find((s) => stayCovers(s, today) || s.startDate > today);
    const base = { id, name: t.name, ...(t.email && { email: t.email }), ...(t.phone && { phone: t.phone }), foodPlan: foodPlanOn(t, today), ...(nextFoodPlan(t, today) && { nextFoodPlan: nextFoodPlan(t, today)! }), joinedVia: t.joinedVia };
    if (active) {
      const room = roomOn(active, active.startDate > today ? active.startDate : today);
      rows.push({
        ...base,
        status: "current",
        stayId: active.id,
        ...(room && { roomId: room, roomNo: roomNo.get(room) }),
        since: active.startDate,
        continuousStay: active.continuousStay,
        ...(!active.continuousStay && active.plannedEndDate && { leavingOn: active.plannedEndDate }),
      });
    } else if (theirs.length > 0) rows.push({ ...base, status: "past" });
    else if (!t.dismissedAt) rows.push({ ...base, status: "waiting" });
  }
  return rows.sort((a, b) => a.name.localeCompare(b.name));
}

export async function getTenant(db: Db, pgId: string, tenantId: string): Promise<TenantDoc> {
  const tenant = await collections(db).tenants.findOne({ _id: toObjectId(tenantId), pgId: toObjectId(pgId) });
  if (!tenant) throw new StayError("This tenant no longer exists.");
  return tenant;
}

function duplicateEmail(error: unknown): boolean {
  return error instanceof MongoServerError && error.code === 11000;
}

export interface TenantInput {
  name: string;
  phone?: string;
  email?: string;
  foodPlan: FoodPlan;
}

/** "Add tenant" (F6): someone who may never use the app; a Gmail lets them sign in later. */
export async function createTenant(db: Db, pgId: string, input: TenantInput, today: IsoDate): Promise<string> {
  const _id = new ObjectId();
  try {
    await collections(db).tenants.insertOne({
      _id,
      pgId: toObjectId(pgId),
      name: input.name,
      ...(input.phone && { phone: input.phone }),
      ...(input.email && { email: input.email, emailKey: emailKey(input.email) }),
      foodPlans: [{ from: today, plan: input.foodPlan }],
      joinedVia: "admin",
      createdAt: new Date(),
    });
  } catch (error) {
    if (duplicateEmail(error)) throw new StayError("A tenant with this email is already in this PG.");
    throw error;
  }
  return _id.toHexString();
}

/**
 * Edits a tenant's details. A food-plan change applies from `foodPlanFrom` (§15 question 5: the first
 * day whose breakfast is still open), so past meal counts stay as they were.
 */
export async function updateTenant(db: Db, pgId: string, tenantId: string, input: Partial<TenantInput> & { foodPlanFrom?: { date: IsoDate; meal: MealName } }): Promise<{ foodPlanChange: FoodPlanChange | null }> {
  const tenant = await getTenant(db, pgId, tenantId);
  const set: Partial<TenantDoc> = {};
  const unset: Record<string, ""> = {};
  if (input.name !== undefined) set.name = input.name;
  if (input.phone !== undefined) {
    if (input.phone) set.phone = input.phone;
    else unset.phone = "";
  }
  if (input.email !== undefined) {
    if (input.email) Object.assign(set, { email: input.email, emailKey: emailKey(input.email) });
    else Object.assign(unset, { email: "", emailKey: "" });
  }
  let foodPlanChange: FoodPlanChange | null = null;
  // The plan from the next meal still open replaces any change from there on; changing it back before
  // a pending change starts just drops that change.
  if (input.foodPlan && input.foodPlanFrom) {
    const change: FoodPlanChange = { from: input.foodPlanFrom.date, meal: input.foodPlanFrom.meal, plan: input.foodPlan };
    const next = withFoodPlanChange(tenant.foodPlans, change);
    if (JSON.stringify(next) !== JSON.stringify(tenant.foodPlans)) {
      set.foodPlans = next;
      if (next.at(-1) === change) foodPlanChange = change;
    }
  }
  if (!Object.keys(set).length && !Object.keys(unset).length) return { foodPlanChange };
  try {
    await collections(db).tenants.updateOne({ _id: tenant._id }, { ...(Object.keys(set).length && { $set: set }), ...(Object.keys(unset).length && { $unset: unset }) });
  } catch (error) {
    if (duplicateEmail(error)) throw new StayError("A tenant with this email is already in this PG.");
    throw error;
  }
  return { foodPlanChange };
}

/**
 * The Join link (F5): the signed-in person becomes a tenant waiting for a room, matched by their
 * Google email. Joining again (or after being dismissed) brings back the same record.
 */
export async function joinPg(db: Db, pg: PgDoc, user: { email: string }, input: { name: string; phone: string; foodPlan: FoodPlan }, today: IsoDate): Promise<string> {
  const c = collections(db);
  const key = emailKey(user.email);
  const existing = await c.tenants.findOne({ pgId: pg._id, emailKey: key });
  if (existing) {
    await c.tenants.updateOne({ _id: existing._id }, { $set: { name: input.name, phone: input.phone }, $unset: { dismissedAt: "" } });
    return existing._id.toHexString();
  }
  const _id = new ObjectId();
  await c.tenants.insertOne({ _id, pgId: pg._id, name: input.name, email: user.email, emailKey: key, phone: input.phone, foodPlans: [{ from: today, plan: input.foodPlan }], joinedVia: "link", createdAt: new Date() });
  return _id.toHexString();
}

/**
 * Deletes a tenant and everything about them in this PG: stays, meal skips, time away, charges and
 * payments (owner request, 2026-12-10). One transaction, so nothing is half-deleted. Totals are
 * calculated from records, so beds, dues, meal counts and reports change as if they were never here.
 * Receipt numbers aren't reused: the PG's counter stays where it is.
 */
export async function deleteTenant(database: Database, pgId: string, tenantId: string): Promise<{ name: string }> {
  const tenant = await getTenant(database.db, pgId, tenantId);
  const c = collections(database.db);
  const mine = { pgId: tenant.pgId, tenantId: tenant._id };
  await database.client.withSession((session) =>
    session.withTransaction(async () => {
      await c.stays.deleteMany(mine, { session });
      await c.mealSkips.deleteMany(mine, { session });
      await c.absences.deleteMany(mine, { session });
      await c.charges.deleteMany(mine, { session });
      await c.payments.deleteMany(mine, { session });
      await c.tenants.deleteOne({ _id: tenant._id, pgId: tenant.pgId }, { session });
    }),
  );
  return { name: tenant.name };
}

/** The tenant record for this email in this PG (a tenant's own access, §8). */
export async function tenantForEmail(db: Db, pgId: string, email: string): Promise<TenantDoc | null> {
  return collections(db).tenants.findOne({ pgId: toObjectId(pgId), emailKey: emailKey(email) });
}

/** The PGs where this email is a tenant, for the dashboard's "Where I stay". */
export async function tenanciesForEmail(db: Db, email: string): Promise<{ pgId: string; pgName: string; tenantId: string }[]> {
  const c = collections(db);
  const tenants = await c.tenants.find({ emailKey: emailKey(email) }).toArray();
  if (tenants.length === 0) return [];
  const pgs = await c.pgs.find({ _id: { $in: tenants.map((t) => t.pgId) }, deletedAt: { $exists: false } }).toArray();
  const name = new Map(pgs.map((p) => [p._id.toHexString(), p.name]));
  return tenants.filter((t) => name.has(t.pgId.toHexString())).map((t) => ({ pgId: t.pgId.toHexString(), pgName: name.get(t.pgId.toHexString())!, tenantId: t._id.toHexString() }));
}
