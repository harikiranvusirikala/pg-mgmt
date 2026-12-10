import { MongoServerError, ObjectId, type Db } from "mongodb";
import type { IsoDate } from "@/domain/dates";
import type { Paise } from "@/domain/money";
import { compareFloors, compareRoomNos } from "@/domain/rooms";
import { peakOccupancy } from "@/domain/stays";
import type { RoomFacts } from "@/domain/types";
import { toObjectId } from "../ids";
import { collections, type RoomDoc } from "./collections";
import { staysForPg } from "./stays";

export class RoomError extends Error {}

export interface RoomView extends RoomFacts {
  defaultRent?: Paise;
  comments?: string;
}

function toRoom(doc: RoomDoc): RoomView {
  return {
    id: doc._id.toHexString(),
    roomNo: doc.roomNo,
    floor: doc.floor,
    capacity: doc.capacity,
    createdOn: doc.createdOn,
    archivedOn: doc.archivedOn ?? null,
    ...(doc.defaultRent !== undefined && { defaultRent: doc.defaultRent }),
    ...(doc.comments && { comments: doc.comments }),
  };
}

/** Floors in building order (B1, G, 1, 2 … 10), and rooms in order within each. */
export function sortRooms<T extends Pick<RoomFacts, "floor" | "roomNo">>(rooms: T[]): T[] {
  return [...rooms].sort((a, b) => compareFloors(a.floor, b.floor) || compareRoomNos(a.roomNo, b.roomNo));
}

export async function listRooms(db: Db, pgId: string, { includeArchived = false } = {}): Promise<RoomView[]> {
  const docs = await collections(db)
    .rooms.find({ pgId: toObjectId(pgId), ...(includeArchived ? {} : { archived: false }) })
    .toArray();
  return sortRooms(docs.map(toRoom));
}

/** Adds rooms on one floor with one capacity (the old Setup page's form). Refuses numbers in use. */
export async function addRooms(db: Db, pgId: string, input: { floor: string; roomNos: string[]; capacity: number; defaultRent?: Paise }, today: IsoDate): Promise<number> {
  const c = collections(db);
  const pg = toObjectId(pgId);
  const existing = await c.rooms.find({ pgId: pg, archived: false }, { projection: { roomNo: 1 } }).toArray();
  const taken = new Set(existing.map((r) => r.roomNo.toUpperCase()));
  const clash = input.roomNos.filter((n) => taken.has(n.toUpperCase()));
  if (clash.length) throw new RoomError(`Already added: ${clash.join(", ")}.`);
  const now = new Date();
  try {
    await c.rooms.insertMany(
      input.roomNos.map((roomNo) => ({
        _id: new ObjectId(),
        pgId: pg,
        roomNo,
        floor: input.floor,
        capacity: input.capacity,
        ...(input.defaultRent !== undefined && { defaultRent: input.defaultRent }),
        createdOn: today,
        archived: false,
        createdAt: now,
      })),
    );
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) throw new RoomError("One of these room numbers was just added by someone else.");
    throw error;
  }
  return input.roomNos.length;
}

async function roomOf(db: Db, pgId: string, roomId: string): Promise<RoomDoc> {
  const room = await collections(db).rooms.findOne({ _id: toObjectId(roomId), pgId: toObjectId(pgId), archived: false });
  if (!room) throw new RoomError("This room no longer exists.");
  return room;
}

/** Capacity can't go below the most tenants the room has from today on (the old app's rule). */
export async function updateRoom(db: Db, pgId: string, roomId: string, input: { capacity: number; defaultRent?: Paise; comments?: string }, today: IsoDate): Promise<void> {
  const room = await roomOf(db, pgId, roomId);
  const peak = peakOccupancy(roomId, await staysForPg(db, pgId), today, null);
  if (input.capacity < peak) throw new RoomError(`Room ${room.roomNo} has ${peak} tenant${peak === 1 ? "" : "s"}, so its capacity can't be less than ${peak}.`);
  const unset: Record<string, ""> = {};
  if (input.defaultRent === undefined) unset.defaultRent = "";
  if (!input.comments) unset.comments = "";
  await collections(db).rooms.updateOne(
    { _id: room._id },
    {
      $set: { capacity: input.capacity, ...(input.defaultRent !== undefined && { defaultRent: input.defaultRent }), ...(input.comments && { comments: input.comments }) },
      ...(Object.keys(unset).length && { $unset: unset }),
    },
  );
}

/**
 * Removes a room nobody stays in now or later. A room that has had tenants is archived (its history
 * stays in reports); one that never had any is deleted.
 */
export async function removeRoom(db: Db, pgId: string, roomId: string, today: IsoDate): Promise<"archived" | "deleted"> {
  const room = await roomOf(db, pgId, roomId);
  const stays = await staysForPg(db, pgId);
  const peak = peakOccupancy(roomId, stays, today, null);
  if (peak > 0) throw new RoomError(`Room ${room.roomNo} has ${peak} tenant${peak === 1 ? "" : "s"}. Move them before removing it.`);
  const everUsed = stays.some((s) => s.rooms.some((r) => r.roomId === roomId));
  const c = collections(db);
  if (everUsed) {
    await c.rooms.updateOne({ _id: room._id }, { $set: { archived: true, archivedOn: today } });
    return "archived";
  }
  await c.rooms.deleteOne({ _id: room._id });
  return "deleted";
}
