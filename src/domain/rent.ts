import { daysBetween, type IsoDate } from "./dates";
import type { Paise } from "./money";
import type { RentChange, RentRules, StayFacts } from "./types";

/**
 * Rent is calculated, never stored (ARCHITECTURE.md §6). A period runs [from, to) and is due on its
 * first day. The whole period is charged even if the tenant leaves during it (§15 question 2); an
 * admin can add a discount.
 */
export interface RentPeriod {
  from: IsoDate;
  to: IsoDate;
  dueDate: IsoDate;
  amount: Paise;
  /** The first, partial month in fixedDay mode. */
  prorated: boolean;
}

const parts = (date: IsoDate) => date.split("-").map(Number) as [number, number, number];
const daysInMonth = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();
const pad = (n: number) => String(n).padStart(2, "0");

/** `date` moved by whole months, on `anchorDay` (clamped to the month's length: 31 → 28 Feb). */
export function addMonths(date: IsoDate, months: number, anchorDay = parts(date)[2]): IsoDate {
  const [y, m] = parts(date);
  const index = y * 12 + (m - 1) + months;
  const year = Math.floor(index / 12);
  const month = (index % 12) + 1;
  return `${year}-${pad(month)}-${pad(Math.min(anchorDay, daysInMonth(year, month)))}`;
}

/** The monthly rent in force on `date`: the last change on or before it (the first, before any). */
export function rentOn(rent: RentChange[], date: IsoDate): Paise {
  let amount = rent[0]?.amount ?? 0;
  for (const change of rent) if (change.from <= date) amount = change.amount;
  return amount;
}

/** Rounds to whole rupees: prorated rent never has paise. */
const toRupee = (paise: number): Paise => Math.round(paise / 100) * 100;

/**
 * The stay's rent periods that start on or before `until` (and before the day it ended).
 * A rent change applies to periods starting on or after its date.
 */
export function rentPeriods(stay: Pick<StayFacts, "startDate" | "endDate" | "rent">, rules: RentRules, until: IsoDate): RentPeriod[] {
  const periods: RentPeriod[] = [];
  const stop = (from: IsoDate) => from > until || (!!stay.endDate && from >= stay.endDate);
  const start = stay.startDate;

  if (rules.mode === "joiningDate") {
    const anchor = parts(start)[2];
    for (let k = 0; ; k++) {
      const from = k === 0 ? start : addMonths(start, k, anchor);
      if (stop(from)) break;
      periods.push({ from, to: addMonths(start, k + 1, anchor), dueDate: from, amount: rentOn(stay.rent, from), prorated: false });
    }
    return periods;
  }

  // fixedDay: periods start on dueDay; a first, shorter period up to the first dueDay is prorated.
  const [y, m, d] = parts(start);
  const day = rules.dueDay;
  let boundary = d <= day ? `${y}-${pad(m)}-${pad(day)}` : addMonths(`${y}-${pad(m)}-${pad(day)}`, 1, day);
  if (boundary > start && !stop(start)) {
    const full = daysBetween(addMonths(boundary, -1, day), boundary);
    const amount = toRupee((rentOn(stay.rent, start) * daysBetween(start, boundary)) / full);
    periods.push({ from: start, to: boundary, dueDate: start, amount, prorated: true });
  }
  while (!stop(boundary)) {
    const next = addMonths(boundary, 1, day);
    periods.push({ from: boundary, to: next, dueDate: boundary, amount: rentOn(stay.rent, boundary), prorated: false });
    boundary = next;
  }
  return periods;
}

/**
 * The rent due on arrival: the first rent period's amount, a full month on joining-date rent, or the
 * days up to the first due day on fixed-day rent (prorated to the rupee). For "paid at check-in".
 */
export function firstRentDue(startDate: IsoDate, monthlyRent: Paise, rules: RentRules): Paise {
  return rentPeriods({ startDate, endDate: null, rent: [{ from: startDate, amount: monthlyRent }] }, rules, startDate)[0]?.amount ?? 0;
}
