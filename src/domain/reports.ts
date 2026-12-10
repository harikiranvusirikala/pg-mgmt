import { addDays, type IsoDate } from "./dates";
import { mealCounts, type MealCount, type MealFacts } from "./meals";
import { bedsOn, type BedsSummary } from "./stays";
import type { PaymentFacts, RoomFacts, StayFacts } from "./types";

/**
 * The old app's two charts, calculated for any range instead of from 04:00 and meal-time snapshots
 * (F10), plus collections per month.
 */
export function datesBetween(from: IsoDate, to: IsoDate): IsoDate[] {
  const dates: IsoDate[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) dates.push(d);
  return dates;
}

export function allocationSeries(rooms: RoomFacts[], stays: StayFacts[], from: IsoDate, to: IsoDate): (BedsSummary & { date: IsoDate })[] {
  return datesBetween(from, to).map((date) => ({ date, ...bedsOn(rooms, stays, date) }));
}

export function mealSeries(facts: MealFacts, from: IsoDate, to: IsoDate): { date: IsoDate; meals: MealCount[] }[] {
  return datesBetween(from, to).map((date) => ({ date, meals: mealCounts(facts, date) }));
}

/** Money in less refunds, per calendar month ("2026-12"), for the last `months` months up to `today`. */
export function collectionsByMonth(payments: PaymentFacts[], today: IsoDate, months: number): { month: string; amount: number }[] {
  const [y, m] = today.split("-").map(Number);
  const keys = Array.from({ length: months }, (_, i) => {
    const index = y * 12 + (m - 1) - (months - 1 - i);
    return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;
  });
  const totals = new Map(keys.map((k) => [k, 0]));
  for (const p of payments) {
    if (p.voided) continue;
    const key = p.paidOn.slice(0, 7);
    if (totals.has(key)) totals.set(key, totals.get(key)! + (p.direction === "in" ? p.amount : -p.amount));
  }
  return keys.map((month) => ({ month, amount: totals.get(month)! }));
}
