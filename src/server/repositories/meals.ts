import { ObjectId, type Db } from "mongodb";
import { addDays, type IsoDate } from "@/domain/dates";
import type { MealFacts } from "@/domain/meals";
import { StayError } from "@/domain/stay-ops";
import type { MealName } from "@/domain/types";
import { toObjectId } from "../ids";
import { collections } from "./collections";
import { staysForPg } from "./stays";

/**
 * Everything the meal counts are calculated from (§7), for dates from `from` to `to`: tenants with
 * their food plans, stays, skips in the range, and absences that reach into it.
 */
export async function mealFacts(db: Db, pgId: string, from: IsoDate, to: IsoDate): Promise<MealFacts> {
  const c = collections(db);
  const pg = toObjectId(pgId);
  const [tenants, stays, skips, absences] = await Promise.all([
    c.tenants.find({ pgId: pg }, { projection: { name: 1, foodPlans: 1 } }).toArray(),
    staysForPg(db, pgId),
    c.mealSkips.find({ pgId: pg, date: { $gte: from, $lte: to } }).toArray(),
    c.absences.find({ pgId: pg, from: { $lte: to }, $or: [{ to: { $exists: false } }, { to: { $gte: from } }] }).toArray(),
  ]);
  return {
    tenants: tenants.map((t) => ({ id: t._id.toHexString(), name: t.name, foodPlans: t.foodPlans })),
    stays,
    skips: skips.map((s) => ({ tenantId: s.tenantId.toHexString(), date: s.date, meal: s.meal })),
    absences: absences.map((a) => ({ tenantId: a.tenantId.toHexString(), from: a.from, to: a.to ?? null })),
  };
}

async function tenantOf(db: Db, pgId: string, tenantId: string) {
  const tenant = await collections(db).tenants.findOne({ _id: toObjectId(tenantId), pgId: toObjectId(pgId) }, { projection: { _id: 1 } });
  if (!tenant) throw new StayError("This tenant no longer exists.");
  return tenant._id;
}

/** Skips a meal, or un-skips it. Who may change which meal (cut-offs) is decided by the caller. */
export async function setSkip(db: Db, pgId: string, tenantId: string, date: IsoDate, meal: MealName, skipped: boolean, by: string): Promise<void> {
  const tenant = await tenantOf(db, pgId, tenantId);
  const c = collections(db);
  const key = { pgId: toObjectId(pgId), tenantId: tenant, date, meal };
  if (skipped) await c.mealSkips.updateOne(key, { $setOnInsert: { _id: new ObjectId(), by: new ObjectId(by), createdAt: new Date() } }, { upsert: true });
  else await c.mealSkips.deleteOne(key);
}

export interface AbsenceView {
  id: string;
  from: IsoDate;
  to: IsoDate | null;
}

/** The tenant's absences that haven't ended before `today` (an open-ended one is "meals paused"). */
export async function absencesFor(db: Db, pgId: string, tenantId: string, today: IsoDate): Promise<AbsenceView[]> {
  const docs = await collections(db)
    .absences.find({ pgId: toObjectId(pgId), tenantId: toObjectId(tenantId), $or: [{ to: { $exists: false } }, { to: { $gte: today } }] })
    .sort({ from: 1 })
    .toArray();
  return docs.map((a) => ({ id: a._id.toHexString(), from: a.from, to: a.to ?? null }));
}

/** "Away from X to Y" (both inclusive), or with no `to`, "Pause meals" from `from` on. */
export async function addAbsence(db: Db, pgId: string, tenantId: string, from: IsoDate, to: IsoDate | null, by: string): Promise<void> {
  if (to && to < from) throw new StayError("The last day away can't be before the first.");
  const tenant = await tenantOf(db, pgId, tenantId);
  const c = collections(db);
  if (!to && (await c.absences.countDocuments({ pgId: toObjectId(pgId), tenantId: tenant, to: { $exists: false } }))) throw new StayError("Meals are already paused.");
  await c.absences.insertOne({ _id: new ObjectId(), pgId: toObjectId(pgId), tenantId: tenant, from, ...(to && { to }), by: new ObjectId(by), createdAt: new Date() });
}

/**
 * Resumes paused meals from `resumeOn`: the open-ended absence now ends the day before (or is removed
 * if it hadn't started yet).
 */
export async function resumeMeals(db: Db, pgId: string, tenantId: string, resumeOn: IsoDate): Promise<void> {
  const tenant = await tenantOf(db, pgId, tenantId);
  const c = collections(db);
  const open = await c.absences.findOne({ pgId: toObjectId(pgId), tenantId: tenant, to: { $exists: false } });
  if (!open) return;
  if (open.from >= resumeOn) await c.absences.deleteOne({ _id: open._id });
  else await c.absences.updateOne({ _id: open._id }, { $set: { to: addDays(resumeOn, -1) } });
}

export async function removeAbsence(db: Db, pgId: string, tenantId: string, absenceId: string): Promise<void> {
  await collections(db).absences.deleteOne({ _id: toObjectId(absenceId), pgId: toObjectId(pgId), tenantId: toObjectId(tenantId) });
}
