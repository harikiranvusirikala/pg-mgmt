import type { Db } from "mongodb";
import { ObjectId as Oid, type ClientSession } from "mongodb";
import type { IsoDate } from "@/domain/dates";
import type { Paise } from "@/domain/money";
import { assertCanCheckIn, changeRent, checkOut, defaultPlannedEnd, moveRoom, StayError } from "@/domain/stay-ops";
import { hasFreeBed } from "@/domain/stays";
import type { RentRules } from "@/domain/types";
import type { Database } from "../db";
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

// --- Changes to stays (F6, F7) ---------------------------------------------------------------


/** Writes to the room inside the transaction, so two check-ins for its last bed conflict and one retries. */
async function touchRoom(db: Db, roomId: Oid, session: ClientSession) {
  await collections(db).rooms.updateOne({ _id: roomId }, { $set: { touchedAt: new Date() } }, { session });
}

async function liveRoom(db: Db, pg: Oid, roomId: string, session: ClientSession) {
  const room = await collections(db).rooms.findOne({ _id: toObjectId(roomId), pgId: pg, archived: false }, { session });
  if (!room) throw new StayError("That room no longer exists.");
  return room;
}

export interface CheckInInput {
  roomId: string;
  startDate: IsoDate;
  rent: Paise;
  deposit: Paise;
}

/** Check in (F6): a new stay in a room with a free bed from `startDate` on; the deposit becomes a charge. */
export async function checkIn(database: Database, pgId: string, tenantId: string, input: CheckInInput, by: string): Promise<string> {
  const { db, client } = database;
  const c = collections(db);
  const pg = toObjectId(pgId);
  const stayId = new Oid();
  await client.withSession((session) =>
    session.withTransaction(async () => {
      const tenant = await c.tenants.findOne({ _id: toObjectId(tenantId), pgId: pg }, { session });
      if (!tenant) throw new StayError("This tenant no longer exists.");
      const room = await liveRoom(db, pg, input.roomId, session);
      await touchRoom(db, room._id, session);
      const stays = (await c.stays.find({ pgId: pg }, { session }).toArray()).map(toStayFacts);
      assertCanCheckIn(stays.filter((s) => s.tenantId === tenantId), input.startDate);
      if (!hasFreeBed({ id: room._id.toHexString(), capacity: room.capacity }, stays, input.startDate, null)) throw new StayError(`Room ${room.roomNo} has no free bed from that day.`);
      await c.stays.insertOne(
        { _id: stayId, pgId: pg, tenantId: tenant._id, startDate: input.startDate, rooms: [{ roomId: room._id, from: input.startDate }], rent: [{ from: input.startDate, amount: input.rent }], deposit: input.deposit, continuousStay: true, createdAt: new Date() },
        { session },
      );
      if (input.deposit > 0) {
        await c.charges.insertOne(
          { _id: new Oid(), pgId: pg, tenantId: tenant._id, stayId, kind: "deposit", amount: input.deposit, dueDate: input.startDate, description: "Security deposit", by: new Oid(by), createdAt: new Date() },
          { session },
        );
      }
      await c.tenants.updateOne({ _id: tenant._id }, { $unset: { dismissedAt: "" } }, { session });
    }),
  );
  return stayId.toHexString();
}

async function stayOf(db: Db, pgId: string, stayId: string, session?: ClientSession) {
  const stay = await collections(db).stays.findOne({ _id: toObjectId(stayId), pgId: toObjectId(pgId) }, { session });
  if (!stay) throw new StayError("This stay no longer exists.");
  return stay;
}

/** Move room (F7) from `date` on, if the new room has a free bed for the rest of the stay. */
export async function moveStay(database: Database, pgId: string, stayId: string, roomId: string, date: IsoDate): Promise<void> {
  const { db, client } = database;
  const c = collections(db);
  const pg = toObjectId(pgId);
  await client.withSession((session) =>
    session.withTransaction(async () => {
      const doc = await stayOf(db, pgId, stayId, session);
      const room = await liveRoom(db, pg, roomId, session);
      await touchRoom(db, room._id, session);
      const stays = (await c.stays.find({ pgId: pg }, { session }).toArray()).map(toStayFacts);
      const stay = toStayFacts(doc);
      const rooms = moveRoom(stay, roomId, date);
      if (!hasFreeBed({ id: roomId, capacity: room.capacity }, stays, date, stay.endDate ?? null, stayId)) throw new StayError(`Room ${room.roomNo} has no free bed from that day.`);
      await c.stays.updateOne({ _id: doc._id }, { $set: { rooms: rooms.map((r) => ({ roomId: toObjectId(r.roomId), from: r.from, ...(r.to && { to: r.to }) })) } }, { session });
    }),
  );
}

export async function changeStayRent(db: Db, pgId: string, stayId: string, amount: Paise, from: IsoDate): Promise<void> {
  const doc = await stayOf(db, pgId, stayId);
  await collections(db).stays.updateOne({ _id: doc._id }, { $set: { rent: changeRent(toStayFacts(doc), amount, from) } });
}

/** Continuous stay on, or off with a planned leaving day (default: the end of the current rent period). */
export async function setContinuousStay(db: Db, pgId: string, stayId: string, on: boolean, rules: RentRules, today: IsoDate, plannedEndDate?: IsoDate): Promise<IsoDate | null> {
  const doc = await stayOf(db, pgId, stayId);
  if (doc.endDate) throw new StayError("They've already checked out.");
  if (on) {
    await collections(db).stays.updateOne({ _id: doc._id }, { $set: { continuousStay: true }, $unset: { plannedEndDate: "" } });
    return null;
  }
  const planned = plannedEndDate ?? defaultPlannedEnd(toStayFacts(doc), rules, today);
  if (planned <= doc.startDate) throw new StayError("The leaving day must be after the day they arrived.");
  await collections(db).stays.updateOne({ _id: doc._id }, { $set: { continuousStay: false, plannedEndDate: planned } });
  return planned;
}

/** Check out (F7) on the day they leave. The money settlement comes with step 8's ledger. */
export async function checkOutStay(db: Db, pgId: string, stayId: string, endDate: IsoDate): Promise<void> {
  const doc = await stayOf(db, pgId, stayId);
  const result = checkOut(toStayFacts(doc), endDate);
  await collections(db).stays.updateOne(
    { _id: doc._id },
    { $set: { endDate: result.endDate, rooms: result.rooms.map((r) => ({ roomId: toObjectId(r.roomId), from: r.from, ...(r.to && { to: r.to }) })) }, $unset: { plannedEndDate: "" } },
  );
}
