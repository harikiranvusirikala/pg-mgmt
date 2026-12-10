import { addDays, type IsoDate } from "./dates";
import type { Paise } from "./money";
import { rentPeriods } from "./rent";
import { stayCovers } from "./stays";
import type { RentRules, RoomSegment, StayFacts } from "./types";

/**
 * Changes to a stay (F6, F7), as pure functions: each returns the new fields or throws a StayError
 * with a sentence for the admin. Ranges are half-open (types.ts).
 */
export class StayError extends Error {}

/** The tenant's stay covering `date`, if any. */
export function currentStay<T extends StayFacts>(stays: T[], tenantId: string, date: IsoDate): T | undefined {
  return stays.find((s) => s.tenantId === tenantId && stayCovers(s, date));
}

/** A new stay can start on `startDate` only if every earlier stay of theirs has ended by then. */
export function assertCanCheckIn(tenantStays: Pick<StayFacts, "startDate" | "endDate">[], startDate: IsoDate): void {
  const clash = tenantStays.find((s) => !s.endDate || s.endDate > startDate);
  if (clash) throw new StayError(clash.endDate ? `They're staying until ${clash.endDate}; the new stay must start on or after it.` : "They're already staying. Check them out first, or move their room.");
}

/** Moves to another room from `date` on (the old room is free that night). */
export function moveRoom(stay: StayFacts, roomId: string, date: IsoDate): RoomSegment[] {
  if (!stayCovers(stay, date)) throw new StayError("The move date must be during the stay.");
  const open = stay.rooms.find((r) => !r.to);
  if (!open) throw new StayError("This stay has no current room.");
  if (open.roomId === roomId) throw new StayError("They're already in this room.");
  if (date < open.from) throw new StayError("The move date can't be before they moved into their current room.");
  const others = stay.rooms.filter((r) => r !== open);
  // Moving on the day they moved in replaces that room rather than leaving a zero-day segment.
  const closed = date === open.from ? [] : [{ ...open, to: date }];
  return [...others, ...closed, { roomId, from: date }];
}

/** The rent from `from` on; a change on the same date as an earlier one replaces it. */
export function changeRent(stay: Pick<StayFacts, "startDate" | "rent">, amount: Paise, from: IsoDate): StayFacts["rent"] {
  if (amount <= 0) throw new StayError("Enter the monthly rent.");
  if (from < stay.startDate) throw new StayError("The new rent can't start before the stay.");
  return [...stay.rent.filter((r) => r.from !== from), { from, amount }].sort((a, b) => a.from.localeCompare(b.from));
}

/**
 * The planned leaving day when continuous stay is turned off: the end of the current rent period
 * (the old app's "vacate date" was the renewal date), or the start date's next period if not begun.
 */
export function defaultPlannedEnd(stay: StayFacts, rules: RentRules, today: IsoDate): IsoDate {
  const periods = rentPeriods(stay, rules, today < stay.startDate ? stay.startDate : today);
  const current = periods.find((p) => p.from <= today && today < p.to) ?? periods[periods.length - 1];
  return current?.to ?? addDays(stay.startDate, 30);
}

/** Checks out on `endDate` (the day they leave): closes the current room. */
export function checkOut(stay: StayFacts, endDate: IsoDate): { endDate: IsoDate; rooms: RoomSegment[] } {
  if (stay.endDate) throw new StayError("They've already checked out.");
  if (endDate <= stay.startDate) throw new StayError("The leaving day must be after the day they arrived.");
  const rooms = stay.rooms.map((r) => (r.to ? r : { ...r, to: endDate }));
  if (rooms.some((r) => r.from >= endDate && r.to === endDate)) throw new StayError("They moved rooms on or after that day; choose a later leaving day.");
  return { endDate, rooms };
}
