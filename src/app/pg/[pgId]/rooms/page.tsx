import type { Metadata } from "next";
import { today } from "@/domain/dates";
import { bedsOn, occupantsOn } from "@/domain/stays";
import { collections } from "@/server/repositories/collections";
import { listRooms } from "@/server/repositories/rooms";
import { staysForPg } from "@/server/repositories/stays";
import { staffPage } from "../staff-page";
import { RoomsBoard, type RoomCard } from "./rooms-board";

export const metadata: Metadata = { title: "Rooms" };

/** Rooms by floor, who is in each bed, and adding, editing and removing rooms (F4). */
export default staffPage(async ({ db, pgId, pg }) => {
  const [rooms, stays, tenants] = await Promise.all([
    listRooms(db, pgId),
    staysForPg(db, pgId),
    collections(db).tenants.find({ pgId: pg._id }, { projection: { name: 1 } }).toArray(),
  ]);
  const day = today();
  const occupants = occupantsOn(stays, day);
  const nameOf = new Map(tenants.map((t) => [t._id.toHexString(), t.name]));
  const cards: RoomCard[] = rooms.map((r) => ({
    id: r.id,
    roomNo: r.roomNo,
    floor: r.floor,
    capacity: r.capacity,
    defaultRent: r.defaultRent,
    comments: r.comments,
    occupants: (occupants.get(r.id) ?? []).map((id) => nameOf.get(id) ?? "Tenant").sort(),
  }));
  return <RoomsBoard pgId={pgId} rooms={cards} beds={bedsOn(rooms, stays, day)} />;
});
