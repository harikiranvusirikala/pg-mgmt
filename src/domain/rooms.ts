/**
 * Room numbers, as the old app's Setup page took them: letters, digits and hyphens, several at once
 * separated by commas (F4). The from–to helper fills in a numeric range.
 */
const ROOM_NO = /^[A-Za-z0-9-]{1,12}$/;
export const MAX_ROOMS_AT_ONCE = 100;

export type RoomNumbers = { ok: true; roomNos: string[] } | { ok: false; error: string };

export function parseRoomNumbers(input: string): RoomNumbers {
  const parts = input
    .split(/[,\n]/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return { ok: false, error: "Enter at least one room number." };
  const invalid = parts.filter((p) => !ROOM_NO.test(p));
  if (invalid.length) return { ok: false, error: `Invalid room number: ${invalid.join(", ")}. Use letters, digits and hyphens.` };
  const unique = [...new Set(parts.map((p) => p.toUpperCase()))].map((upper) => parts.find((p) => p.toUpperCase() === upper)!);
  if (unique.length > MAX_ROOMS_AT_ONCE) return { ok: false, error: `Add at most ${MAX_ROOMS_AT_ONCE} rooms at once.` };
  return { ok: true, roomNos: unique };
}

/** "501" to "512" → "501, 502, …, 512"; null unless both are whole numbers, in order, within the limit. */
export function roomRange(from: string, to: string): string | null {
  if (!/^\d{1,6}$/.test(from.trim()) || !/^\d{1,6}$/.test(to.trim())) return null;
  const a = Number(from);
  const b = Number(to);
  if (b < a || b - a + 1 > MAX_ROOMS_AT_ONCE) return null;
  const width = from.trim().length === to.trim().length ? from.trim().length : 0;
  return Array.from({ length: b - a + 1 }, (_, i) => String(a + i).padStart(width, "0")).join(", ");
}

/** Room numbers compared the way people read them: 501 before 1001, "A-2" before "A-10". */
export function compareRoomNos(a: string, b: string): number {
  return a.localeCompare(b, "en", { numeric: true, sensitivity: "base" });
}
