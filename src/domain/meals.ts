import { addDays, formatDate, today as todayIn, type IsoDate } from "./dates";
import { stayCovers } from "./stays";
import { MEALS, type Absence, type FoodPlan, type FoodPlanChange, type MealCutoffs, type MealName, type MealSkip, type StayFacts, type TenantFacts } from "./types";

/** How far ahead a tenant can skip meals (§15 question 5). */
export const SKIP_HORIZON_DAYS = 60;

/** India has one time zone and no daylight saving, so IST is a fixed offset. */
const IST_OFFSET = "+05:30";

/** The moment a meal's choices close: the cut-off time on the meal's day, or the day before. */
export function cutoffMoment(date: IsoDate, meal: MealName, cutoffs: MealCutoffs): Date {
  const { dayOffset, time } = cutoffs[meal];
  return new Date(`${addDays(date, dayOffset)}T${time}:00${IST_OFFSET}`);
}

/** Whether a tenant can still change this meal (admins always can). */
export function isMealOpen(date: IsoDate, meal: MealName, cutoffs: MealCutoffs, now: Date): boolean {
  return now < cutoffMoment(date, meal, cutoffs);
}

/** Whether a tenant may skip (or un-skip) this meal now: before its cut-off, within the horizon. */
export function tenantCanChange(date: IsoDate, meal: MealName, cutoffs: MealCutoffs, now: Date): boolean {
  return isMealOpen(date, meal, cutoffs, now) && date <= addDays(todayIn(now), SKIP_HORIZON_DAYS);
}

/**
 * The first day a food-plan change made `now` applies to: the first day whose breakfast is still
 * open (§15 question 5). Earlier meals were already counted for the cook.
 */
export function foodPlanEffectiveFrom(now: Date, cutoffs: MealCutoffs): IsoDate {
  let day = todayIn(now);
  while (!isMealOpen(day, "breakfast", cutoffs, now)) day = addDays(day, 1);
  return day;
}

/** The tenant's food plan on `date`: the last change on or before it (the first one before that). */
export function foodPlanOn(tenant: Pick<TenantFacts, "foodPlans">, date: IsoDate): FoodPlan {
  let plan = tenant.foodPlans[0]?.plan ?? "none";
  for (const change of tenant.foodPlans) if (change.from <= date) plan = change.plan;
  return plan;
}

/**
 * A food-plan change that starts after `date`, or null: a change made after that day's breakfast
 * closed starts the next day (foodPlanEffectiveFrom), so until then the old plan still holds.
 */
export function nextFoodPlan(tenant: Pick<TenantFacts, "foodPlans">, date: IsoDate): FoodPlanChange | null {
  const later = tenant.foodPlans.filter((c) => c.from > date).at(-1);
  return later && later.plan !== foodPlanOn(tenant, date) ? later : null;
}

export const FOOD_PLAN_LABEL: Record<FoodPlan, string> = { veg: "Veg", nonVeg: "Non-Veg", none: "No food" };

/** What a save says about a food-plan change: when it starts, so nobody reads today's plan as "not saved". */
export function foodPlanChangeNote(change: FoodPlanChange | null, today: IsoDate): string {
  if (!change) return "";
  const when = change.from === today ? "today" : `${formatDate(change.from, { weekday: true })}, the first breakfast still open`;
  return ` ${FOOD_PLAN_LABEL[change.plan]} from ${when}.`;
}

/** The plan a tenant will be on once every saved change has started: what their edit form shows. */
export function latestFoodPlan(tenant: Pick<TenantFacts, "foodPlans">, date: IsoDate): FoodPlan {
  return nextFoodPlan(tenant, date)?.plan ?? foodPlanOn(tenant, date);
}

/** Whether an absence (or open-ended "meals paused") covers `date`. */
export function absenceCovers(absence: Pick<Absence, "from" | "to">, date: IsoDate): boolean {
  return absence.from <= date && (!absence.to || date <= absence.to);
}

export interface MealFacts {
  tenants: TenantFacts[];
  stays: StayFacts[];
  skips: MealSkip[];
  absences: Absence[];
}

const skipKey = (tenantId: string, date: IsoDate, meal: MealName) => `${tenantId}|${date}|${meal}`;

/** Who eats a meal: staying that day, a food plan, not skipped, not away (§7). */
export function eaters(facts: MealFacts, date: IsoDate, meal: MealName): { tenant: TenantFacts; plan: Exclude<FoodPlan, "none"> }[] {
  const skipped = new Set(facts.skips.map((s) => skipKey(s.tenantId, s.date, s.meal)));
  const staying = new Set(facts.stays.filter((s) => stayCovers(s, date)).map((s) => s.tenantId));
  const away = new Set(facts.absences.filter((a) => absenceCovers(a, date)).map((a) => a.tenantId));
  const result: { tenant: TenantFacts; plan: Exclude<FoodPlan, "none"> }[] = [];
  for (const tenant of facts.tenants) {
    if (!staying.has(tenant.id) || away.has(tenant.id) || skipped.has(skipKey(tenant.id, date, meal))) continue;
    const plan = foodPlanOn(tenant, date);
    if (plan !== "none") result.push({ tenant, plan });
  }
  return result;
}

export interface MealCount {
  meal: MealName;
  veg: number;
  nonVeg: number;
  total: number;
}

/** The cook's count for each meal of `date`. */
export function mealCounts(facts: MealFacts, date: IsoDate): MealCount[] {
  return MEALS.map((meal) => {
    const list = eaters(facts, date, meal);
    const veg = list.filter((e) => e.plan === "veg").length;
    return { meal, veg, nonVeg: list.length - veg, total: list.length };
  });
}

/** "4:00 PM" from "16:00". */
export function formatTime(time: string): string {
  const [h, m] = time.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/** When a meal's choices close, in words: "4:00 PM", or "10:00 PM the day before". */
export function cutoffLabel(meal: MealName, cutoffs: MealCutoffs): string {
  const { dayOffset, time } = cutoffs[meal];
  return dayOffset === -1 ? `${formatTime(time)} the day before` : formatTime(time);
}

/** The meal the day is "on" in India, for Today's headline: breakfast until 10:00, lunch until 15:00, then dinner. */
export function mealAround(now: Date): MealName {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", hour12: false }).format(now));
  return hour < 10 ? "breakfast" : hour < 15 ? "lunch" : "dinner";
}
