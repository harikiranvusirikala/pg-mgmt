import type { IsoDate } from "./dates";
import type { Paise } from "./money";

/**
 * The shapes the pure domain functions work on (ARCHITECTURE.md §5), independent of MongoDB.
 * Ranges are half-open: a stay covers `startDate` up to, not including, `endDate` (the day the
 * tenant leaves: their bed is free that night and no meals are counted).
 */
export type MealName = "breakfast" | "lunch" | "dinner";
export const MEALS: readonly MealName[] = ["breakfast", "lunch", "dinner"];
export const MEAL_LABEL: Record<MealName, string> = { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner" };

export type FoodPlan = "veg" | "nonVeg" | "none";

export interface RoomFacts {
  id: string;
  roomNo: string;
  floor: string;
  capacity: number;
  /** The day it was added, and the day it was archived (if it was); outside them it has no beds. */
  createdOn: IsoDate;
  archivedOn?: IsoDate | null;
}

export interface RoomSegment {
  roomId: string;
  from: IsoDate;
  /** The day they moved out of this room (exclusive); empty while they're still in it. */
  to?: IsoDate | null;
}

export interface RentChange {
  from: IsoDate;
  amount: Paise;
}

export interface StayFacts {
  id: string;
  tenantId: string;
  startDate: IsoDate;
  /** The day they left (exclusive); empty while the stay is current. */
  endDate?: IsoDate | null;
  rooms: RoomSegment[];
  rent: RentChange[];
  deposit: Paise;
  continuousStay: boolean;
  /** When continuous stay is off: the planned leaving day. */
  plannedEndDate?: IsoDate | null;
}

export interface FoodPlanChange {
  from: IsoDate;
  /** The first meal on `from` the change covers (the next meal still open when it was made). Absent: breakfast. */
  meal?: MealName;
  plan: FoodPlan;
}

export interface TenantFacts {
  id: string;
  name: string;
  /** Oldest first; the plan on a date is the last change on or before it. */
  foodPlans: FoodPlanChange[];
}

export interface MealSkip {
  tenantId: string;
  date: IsoDate;
  meal: MealName;
}

export interface Absence {
  tenantId: string;
  from: IsoDate;
  /** Inclusive; empty means meals are paused until the tenant turns them back on. */
  to?: IsoDate | null;
}

export interface Cutoff {
  /** 0: the same day; -1: the day before. */
  dayOffset: 0 | -1;
  /** "HH:MM", 24-hour, in the PG's time zone. */
  time: string;
}

export type MealCutoffs = Record<MealName, Cutoff>;

export const DEFAULT_CUTOFFS: MealCutoffs = {
  breakfast: { dayOffset: -1, time: "22:00" },
  lunch: { dayOffset: 0, time: "09:00" },
  dinner: { dayOffset: 0, time: "16:00" },
};

export interface RentRules {
  mode: "fixedDay" | "joiningDate";
  /** fixedDay: the day of the month rent is due (1–28). */
  dueDay: number;
  /** Days after the due date before dues count as overdue. */
  graceDays: number;
}

export const DEFAULT_RENT_RULES: RentRules = { mode: "joiningDate", dueDay: 1, graceDays: 5 };

export type ChargeKind = "deposit" | "extra" | "discount" | "depositRelease";

export interface ChargeFacts {
  id: string;
  stayId: string;
  kind: ChargeKind;
  /** Always positive; `discount` and `depositRelease` reduce what's owed. */
  amount: Paise;
  dueDate: IsoDate;
  description: string;
  voided?: boolean;
}

export interface PaymentFacts {
  id: string;
  stayId: string;
  direction: "in" | "out";
  amount: Paise;
  paidOn: IsoDate;
  voided?: boolean;
}
