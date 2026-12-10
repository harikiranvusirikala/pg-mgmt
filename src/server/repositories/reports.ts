import type { Db } from "mongodb";
import { addDays, type IsoDate } from "@/domain/dates";
import { allocationSeries, collectionsByMonth, mealSeries } from "@/domain/reports";
import { toObjectId } from "../ids";
import { collections } from "./collections";
import { mealFacts } from "./meals";
import { listRooms } from "./rooms";
import { staysForPg } from "./stays";

/** The data behind the Reports page (F10): calculated for any range, so no snapshot is ever missed. */
export async function reportData(db: Db, pgId: string, today: IsoDate, days: number) {
  const from = addDays(today, -(days - 1));
  const [rooms, stays, facts, payments] = await Promise.all([
    listRooms(db, pgId, { includeArchived: true }),
    staysForPg(db, pgId),
    mealFacts(db, pgId, from, today),
    collections(db).payments.find({ pgId: toObjectId(pgId) }).toArray(),
  ]);
  return {
    beds: allocationSeries(rooms, stays, from, today),
    meals: mealSeries(facts, from, today),
    collections: collectionsByMonth(
      payments.map((p) => ({ id: p._id.toHexString(), stayId: p.stayId.toHexString(), direction: p.direction, amount: p.amount, paidOn: p.paidOn, voided: !!p.voidedAt })),
      today,
      12,
    ),
  };
}
