import { ObjectId, type Db } from "mongodb";
import { receiptCode } from "@/domain/receipts";
import { NoAccessError, type StaffRole } from "@/domain/roles";
import { DEFAULT_CUTOFFS, DEFAULT_RENT_RULES, type MealCutoffs, type RentRules } from "@/domain/types";
import type { Database } from "../db";
import { InvalidIdError, toObjectId } from "../ids";
import { collections, type PgDoc } from "./collections";

export interface PgSummary {
  id: string;
  name: string;
  role: StaffRole;
}

/** Creates a PG with its creator as Owner (F2), in one transaction. */
export async function createPg(database: Database, input: { name: string; address?: string }, userId: string): Promise<string> {
  const c = collections(database.db);
  const pgId = new ObjectId();
  const now = new Date();
  await database.client.withSession((session) =>
    session.withTransaction(async () => {
      await c.pgs.insertOne(
        {
          _id: pgId,
          name: input.name,
          ...(input.address && { address: input.address }),
          timeZone: "Asia/Kolkata",
          rentRules: DEFAULT_RENT_RULES,
          mealCutoffs: DEFAULT_CUTOFFS,
          receiptCode: receiptCode(input.name),
          receiptCounter: 0,
          createdAt: now,
          createdBy: new ObjectId(userId),
        },
        { session },
      );
      await c.memberships.insertOne({ _id: new ObjectId(), pgId, userId: new ObjectId(userId), role: "owner", addedBy: new ObjectId(userId), createdAt: now }, { session });
    }),
  );
  return pgId.toHexString();
}

/** The PGs a user runs, Owner's first, then by name. */
export async function pgsForUser(db: Db, userId: string): Promise<PgSummary[]> {
  const c = collections(db);
  const memberships = await c.memberships.find({ userId: new ObjectId(userId) }).toArray();
  if (memberships.length === 0) return [];
  const pgs = await c.pgs.find({ _id: { $in: memberships.map((m) => m.pgId) }, deletedAt: { $exists: false } }).toArray();
  const roleOf = new Map(memberships.map((m) => [m.pgId.toHexString(), m.role]));
  return pgs
    .map((pg) => ({ id: pg._id.toHexString(), name: pg.name, role: roleOf.get(pg._id.toHexString())! }))
    .sort((a, b) => Number(b.role === "owner") - Number(a.role === "owner") || a.name.localeCompare(b.name));
}

/**
 * The user's role in a PG, read fresh every time (§8). Malformed id, no such PG, deleted, not a member:
 * all the same NoAccessError, so URLs can't be used to probe for PGs.
 */
export async function roleInPg(db: Db, pgId: string, userId: string): Promise<{ role: StaffRole; pg: PgDoc }> {
  let id: ObjectId;
  try {
    id = toObjectId(pgId);
  } catch (error) {
    if (error instanceof InvalidIdError) throw new NoAccessError();
    throw error;
  }
  const c = collections(db);
  const [pg, membership] = await Promise.all([c.pgs.findOne({ _id: id, deletedAt: { $exists: false } }), c.memberships.findOne({ pgId: id, userId: new ObjectId(userId) })]);
  if (!pg || !membership) throw new NoAccessError();
  return { role: membership.role, pg };
}

export async function updatePgGeneral(db: Db, pgId: string, input: { name: string; address?: string; upi?: { id: string; payeeName: string } }): Promise<void> {
  const unset: Record<string, ""> = {};
  if (!input.address) unset.address = "";
  if (!input.upi) unset.upi = "";
  await collections(db).pgs.updateOne(
    { _id: toObjectId(pgId) },
    { $set: { name: input.name, ...(input.address && { address: input.address }), ...(input.upi && { upi: input.upi }) }, ...(Object.keys(unset).length && { $unset: unset }) },
  );
}

export async function updateRentRules(db: Db, pgId: string, rules: RentRules): Promise<void> {
  await collections(db).pgs.updateOne({ _id: toObjectId(pgId) }, { $set: { rentRules: rules } });
}

export async function updateMealCutoffs(db: Db, pgId: string, cutoffs: MealCutoffs): Promise<void> {
  await collections(db).pgs.updateOne({ _id: toObjectId(pgId) }, { $set: { mealCutoffs: cutoffs } });
}

/** Sets (or replaces) a link's token hash: the old link stops working at once. */
export async function setLinkToken(db: Db, pgId: string, link: "join" | "kitchen", tokenHash: string): Promise<void> {
  await collections(db).pgs.updateOne({ _id: toObjectId(pgId) }, { $set: { [link === "join" ? "joinTokenHash" : "kitchenTokenHash"]: tokenHash } });
}

export async function pgByLinkToken(db: Db, link: "join" | "kitchen", tokenHash: string): Promise<PgDoc | null> {
  return collections(db).pgs.findOne({ [link === "join" ? "joinTokenHash" : "kitchenTokenHash"]: tokenHash, deletedAt: { $exists: false } });
}

/** The Owner hands the PG to an admin and becomes an admin themselves, in one transaction. */
export async function transferOwnership(database: Database, pgId: string, fromUserId: string, toUserId: string): Promise<void> {
  const c = collections(database.db);
  const id = toObjectId(pgId);
  await database.client.withSession((session) =>
    session.withTransaction(async () => {
      const target = await c.memberships.findOneAndUpdate({ pgId: id, userId: toObjectId(toUserId), role: "admin" }, { $set: { role: "owner" } }, { session });
      if (!target) throw new Error("The new owner must be an admin of this PG");
      const from = await c.memberships.updateOne({ pgId: id, userId: toObjectId(fromUserId), role: "owner" }, { $set: { role: "admin" } }, { session });
      if (from.modifiedCount !== 1) throw new Error("Only the owner can transfer ownership");
    }),
  );
}

/** Deletes a PG and everything in it, for everyone (Owner only, after typing its name). */
export async function deletePg(database: Database, pgId: string): Promise<void> {
  const id = toObjectId(pgId);
  const c = collections(database.db);
  await database.client.withSession((session) =>
    session.withTransaction(async () => {
      for (const col of [c.memberships, c.invites, c.rooms, c.tenants, c.stays, c.mealSkips, c.absences, c.charges, c.payments] as const) {
        await (col as typeof c.rooms).deleteMany({ pgId: id }, { session });
      }
      await c.pgs.deleteOne({ _id: id }, { session });
    }),
  );
}
