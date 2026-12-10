import type { Db } from "mongodb";
import type { StayFacts } from "@/domain/types";
import { toObjectId } from "../ids";
import { collections, type StayDoc } from "./collections";

export function toStayFacts(doc: StayDoc): StayFacts {
  return {
    id: doc._id.toHexString(),
    tenantId: doc.tenantId.toHexString(),
    startDate: doc.startDate,
    endDate: doc.endDate ?? null,
    rooms: doc.rooms.map((r) => ({ roomId: r.roomId.toHexString(), from: r.from, to: r.to ?? null })),
    rent: doc.rent,
    deposit: doc.deposit,
    continuousStay: doc.continuousStay,
    plannedEndDate: doc.plannedEndDate ?? null,
  };
}

/** Every stay in the PG, current and past (a PG has at most a few hundred). */
export async function staysForPg(db: Db, pgId: string): Promise<StayFacts[]> {
  const docs = await collections(db).stays.find({ pgId: toObjectId(pgId) }).toArray();
  return docs.map(toStayFacts);
}
