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

/** The floor to suggest for "Add a floor": one above the highest numbered floor, or 1. */
export function nextFloor(floors: string[]): string {
  const numbers = floors.filter((f) => /^\d{1,3}$/.test(f)).map(Number);
  return String(numbers.length ? Math.max(...numbers) + 1 : 1);
}

/**
 * The first room number to suggest on `floor`: one after its highest numbered room, or the floor's
 * first ("5" → "501"); nothing when the numbering can't be guessed (floor "G" with no rooms).
 */
export function nextRoomNo(floor: string, roomNos: string[]): string {
  const numbers = roomNos.filter((r) => /^\d{1,6}$/.test(r)).map(Number);
  if (numbers.length) return String(Math.max(...numbers) + 1);
  return /^\d{1,3}$/.test(floor) ? `${Number(floor)}01` : "";
}

/** Where a floor sits: basements (B, B1, B2…) below ground (G, Ground, 0), then 1, 2, 3…; null for other names. */
function floorLevel(floor: string): number | null {
  const f = floor.trim().toUpperCase();
  if (/^(G|GF|GROUND|0)$/.test(f)) return 0;
  if (/^\d{1,3}$/.test(f)) return Number(f);
  const basement = /^(?:B|LB|BASEMENT)\s*-?\s*(\d{0,2})$/.exec(f);
  if (basement) return -Number(basement[1] || 1);
  return null;
}

/** Floors in building order (B2, B1, G, 1, 2 … 10), then named floors (Terrace) alphabetically. */
export function compareFloors(a: string, b: string): number {
  const [x, y] = [floorLevel(a), floorLevel(b)];
  if (x !== null && y !== null) return x - y || compareRoomNos(a, b);
  if (x !== null) return -1;
  if (y !== null) return 1;
  return compareRoomNos(a, b);
}
