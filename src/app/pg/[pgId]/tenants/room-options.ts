import type { Db } from "mongodb";
import type { IsoDate } from "@/domain/dates";
import { occupantsOn } from "@/domain/stays";
import type { StayFacts } from "@/domain/types";
import { listRooms } from "@/server/repositories/rooms";
import type { RoomOption } from "./forms";

/** Rooms for the check-in and move pickers, with today's occupancy ("501 (3/4)"). */
export async function roomOptions(db: Db, pgId: string, stays: StayFacts[], today: IsoDate): Promise<RoomOption[]> {
  const occupants = occupantsOn(stays, today);
  return (await listRooms(db, pgId)).map((r) => ({ id: r.id, roomNo: r.roomNo, capacity: r.capacity, occupied: occupants.get(r.id)?.length ?? 0, defaultRent: r.defaultRent }));
}
