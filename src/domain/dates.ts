/**
 * Calendar dates are "YYYY-MM-DD" strings in the PG's time zone (ARCHITECTURE.md §2); only moments
 * (createdAt) are Dates. These helpers never use the machine's own time zone.
 */
export type IsoDate = string;

export const PG_TIME_ZONE = "Asia/Kolkata";

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isIsoDate(value: unknown): value is IsoDate {
  if (typeof value !== "string") return false;
  const match = ISO_DATE.exec(value);
  if (!match) return false;
  const [, y, m, d] = match.map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

function utc(date: IsoDate): Date {
  if (!isIsoDate(date)) throw new Error(`Not a date: ${date}`);
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

const iso = (date: Date): IsoDate => date.toISOString().slice(0, 10);

/** Today's date in the PG's time zone. */
export function today(now: Date = new Date(), timeZone = PG_TIME_ZONE): IsoDate {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function addDays(date: IsoDate, days: number): IsoDate {
  const d = utc(date);
  d.setUTCDate(d.getUTCDate() + days);
  return iso(d);
}

/** Whole days from `from` to `to` (negative if `to` is earlier). */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((utc(to).getTime() - utc(from).getTime()) / 86_400_000);
}

const long = new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });
const short = new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", day: "numeric", month: "short" });
const weekday = new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });

/** "10 Dec 2026"; "10 Dec" with `{ year: false }`; "Thu, 10 Dec" with `{ weekday: true }`. */
export function formatDate(date: IsoDate, options: { year?: boolean; weekday?: boolean } = {}): string {
  const d = utc(date);
  if (options.weekday) return weekday.format(d);
  return (options.year === false ? short : long).format(d);
}
