"use server";

import { z } from "zod";
import type { FormState } from "@/components/ui/form-message";
import { today } from "@/domain/dates";
import { parseRupees } from "@/domain/money";
import { parseRoomNumbers } from "@/domain/rooms";
import { InvalidIdError } from "@/server/ids";
import { noAccessToNull, requireRole } from "@/server/permissions";
import { pgChanged } from "@/server/pg-changed";
import { addRooms, removeRoom, RoomError, updateRoom } from "@/server/repositories/rooms";
import { field, firstError } from "@/server/validation";

const NO_ACCESS: FormState = { error: "You don't have permission to change rooms." };

const capacitySchema = z.coerce.number({ message: "Enter the number of beds." }).int("Beds must be a whole number.").min(1, "A room needs at least 1 bed.").max(30, "At most 30 beds in a room.");
const floorSchema = z.string().trim().min(1, "Enter the floor (for example 5, or G).").max(20, "The floor is too long.");

/** "" → undefined; otherwise rupees → paise, or an error. */
function rent(formData: FormData): { ok: true; paise?: number } | { ok: false; error: string } {
  const raw = field(formData, "defaultRent").trim();
  if (!raw) return { ok: true };
  const paise = parseRupees(raw);
  return paise === null ? { ok: false, error: "Enter the rent in rupees, like 6500." } : { ok: true, paise };
}

async function attempt(run: () => Promise<FormState>): Promise<FormState> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof RoomError) return { error: error.message };
    if (error instanceof InvalidIdError) return { error: "This room no longer exists." };
    throw error;
  }
}

export async function addRoomsAction(pgId: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const access = await requireRole(String(pgId), "manageRooms").catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  const numbers = parseRoomNumbers(field(formData, "roomNos"));
  if (!numbers.ok) return { error: numbers.error };
  const parsed = z.object({ floor: floorSchema, capacity: capacitySchema }).safeParse({ floor: field(formData, "floor"), capacity: field(formData, "capacity") });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const defaultRent = rent(formData);
  if (!defaultRent.ok) return { error: defaultRent.error };
  return attempt(async () => {
    const count = await addRooms(access.db, access.pgId, { ...parsed.data, roomNos: numbers.roomNos, defaultRent: defaultRent.paise }, today());
    pgChanged(access.pgId);
    return { message: `Added ${count} room${count === 1 ? "" : "s"}.` };
  });
}

export async function updateRoomAction(pgId: string, roomId: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const access = await requireRole(String(pgId), "manageRooms").catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  const capacity = capacitySchema.safeParse(field(formData, "capacity"));
  if (!capacity.success) return { error: firstError(capacity.error) };
  const comments = field(formData, "comments").trim();
  if (comments.length > 300) return { error: "Comments are too long (at most 300 characters)." };
  const defaultRent = rent(formData);
  if (!defaultRent.ok) return { error: defaultRent.error };
  return attempt(async () => {
    await updateRoom(access.db, access.pgId, String(roomId), { capacity: capacity.data, defaultRent: defaultRent.paise, comments: comments || undefined }, today());
    pgChanged(access.pgId);
    return { message: "Room saved." };
  });
}

export async function removeRoomAction(pgId: string, roomId: string): Promise<FormState> {
  const access = await requireRole(String(pgId), "manageRooms").catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  return attempt(async () => {
    const result = await removeRoom(access.db, access.pgId, String(roomId), today());
    pgChanged(access.pgId);
    return { message: result === "archived" ? "Room removed. Its history stays in reports." : "Room removed." };
  });
}
