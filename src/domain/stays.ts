import type { IsoDate } from "./dates";
import type { RoomFacts, StayFacts } from "./types";

/** Whether the stay covers `date` (start inclusive, end exclusive). */
export function stayCovers(stay: Pick<StayFacts, "startDate" | "endDate">, date: IsoDate): boolean {
  return stay.startDate <= date && (!stay.endDate || date < stay.endDate);
}

/** Current on `date`: started, and not yet left. */
export const isCurrentStay = stayCovers;

/** The room the stay has on `date`, or null outside the stay. */
export function roomOn(stay: StayFacts, date: IsoDate): string | null {
  if (!stayCovers(stay, date)) return null;
  const segment = stay.rooms.find((s) => s.from <= date && (!s.to || date < s.to));
  return segment?.roomId ?? null;
}

/** Whether a room has beds on `date` (added, and not archived). */
export function roomExists(room: Pick<RoomFacts, "createdOn" | "archivedOn">, date: IsoDate): boolean {
  return room.createdOn <= date && (!room.archivedOn || date < room.archivedOn);
}

/** The tenants in each room on `date`. */
export function occupantsOn(stays: StayFacts[], date: IsoDate): Map<string, string[]> {
  const byRoom = new Map<string, string[]>();
  for (const stay of stays) {
    const roomId = roomOn(stay, date);
    if (roomId) byRoom.set(roomId, [...(byRoom.get(roomId) ?? []), stay.tenantId]);
  }
  return byRoom;
}

export interface BedsSummary {
  capacity: number;
  filled: number;
  vacant: number;
}

/** Beds across the PG on `date` (the old app's Allocation Status, for any day). */
export function bedsOn(rooms: RoomFacts[], stays: StayFacts[], date: IsoDate): BedsSummary {
  const live = rooms.filter((room) => roomExists(room, date));
  const capacity = live.reduce((n, room) => n + room.capacity, 0);
  const occupants = occupantsOn(stays, date);
  const filled = live.reduce((n, room) => n + (occupants.get(room.id)?.length ?? 0), 0);
  return { capacity, filled, vacant: Math.max(capacity - filled, 0) };
}

/**
 * The most occupants `roomId` has on any day in [from, to) (to empty: from then on), leaving out
 * `excludeStayId` (the stay being moved). Occupancy only changes where a stay or room segment starts,
 * so those days are the only ones checked.
 */
export function peakOccupancy(roomId: string, stays: StayFacts[], from: IsoDate, to: IsoDate | null, excludeStayId?: string): number {
  const others = stays.filter((s) => s.id !== excludeStayId);
  const days = new Set<IsoDate>([from]);
  for (const stay of others) {
    for (const segment of stay.rooms) {
      if (segment.roomId !== roomId) continue;
      const start = segment.from > stay.startDate ? segment.from : stay.startDate;
      if (start > from && (!to || start < to)) days.add(start);
    }
  }
  let peak = 0;
  for (const day of days) {
    peak = Math.max(peak, others.filter((s) => roomOn(s, day) === roomId).length);
  }
  return peak;
}

/** Whether one more tenant fits in the room for all of [from, to). */
export function hasFreeBed(room: Pick<RoomFacts, "id" | "capacity">, stays: StayFacts[], from: IsoDate, to: IsoDate | null, excludeStayId?: string): boolean {
  return peakOccupancy(room.id, stays, from, to, excludeStayId) < room.capacity;
}

/** "501 (3/4)" for room pickers, as in the old app; ", full" when no bed is free. */
export function roomLabel(room: Pick<RoomFacts, "roomNo" | "capacity">, occupied: number): string {
  return `${room.roomNo} (${occupied}/${room.capacity})${occupied >= room.capacity ? ", full" : ""}`;
}
