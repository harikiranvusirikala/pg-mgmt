import { addDays, formatDate, today as todayIn, type IsoDate } from "./dates";
import { stayCovers } from "./stays";
import { MEAL_LABEL, MEALS, type Absence, type FoodPlan, type FoodPlanChange, type MealCutoffs, type MealName, type MealSkip, type StayFacts, type TenantFacts } from "./types";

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

/** Where a meal falls in time, for comparing (date, meal) points: "2026-12-13#2" is that day's dinner. */
const mealPoint = (date: IsoDate, meal: MealName = "breakfast") => `${date}#${MEALS.indexOf(meal)}`;

/**
 * Where a food-plan change made `now` starts: the next meal still open (owner request, 2026-12-13).
 * Meals already closed were counted for the cook, so they keep the old plan.
 */
export function foodPlanEffectiveFrom(now: Date, cutoffs: MealCutoffs): { date: IsoDate; meal: MealName } {
  for (let day = todayIn(now); ; day = addDays(day, 1)) {
    const meal = MEALS.find((m) => isMealOpen(day, m, cutoffs, now));
    if (meal) return { date: day, meal };
  }
}

/** The tenant's food plan for one meal: the last change at or before it (the first one before that). */
export function foodPlanAt(tenant: Pick<TenantFacts, "foodPlans">, date: IsoDate, meal: MealName): FoodPlan {
  const at = mealPoint(date, meal);
  let plan = tenant.foodPlans[0]?.plan ?? "none";
  for (const change of tenant.foodPlans) if (mealPoint(change.from, change.meal) <= at) plan = change.plan;
  return plan;
}

/** The plan a day starts with (its breakfast). A change from that day's lunch or dinner shows as `nextFoodPlan`. */
export function foodPlanOn(tenant: Pick<TenantFacts, "foodPlans">, date: IsoDate): FoodPlan {
  return foodPlanAt(tenant, date, "breakfast");
}

/**
 * A food-plan change that starts after `date`'s breakfast, or null: until its meal, the old plan
 * still holds (foodPlanEffectiveFrom).
 */
export function nextFoodPlan(tenant: Pick<TenantFacts, "foodPlans">, date: IsoDate): FoodPlanChange | null {
  const start = mealPoint(date);
  const later = tenant.foodPlans.filter((c) => mealPoint(c.from, c.meal) > start).at(-1);
  return later && later.plan !== foodPlanOn(tenant, date) ? later : null;
}

/**
 * What saving a plan from a point stores: the changes before that point, then the new one, unless
 * the plan before the point is already that one (changed back before it started: nothing pending).
 */
export function withFoodPlanChange(foodPlans: FoodPlanChange[], change: FoodPlanChange): FoodPlanChange[] {
  const at = mealPoint(change.from, change.meal);
  const before = foodPlans.filter((c) => mealPoint(c.from, c.meal) < at);
  return before.at(-1)?.plan === change.plan ? before : [...before, change];
}

export const FOOD_PLAN_LABEL: Record<FoodPlan, string> = { veg: "Veg", nonVeg: "Non-Veg", none: "No food" };

/** When a change starts, in words: "today's dinner", "tomorrow's breakfast", "lunch on Tue, 15 Dec". */
export function foodPlanStart(change: Pick<FoodPlanChange, "from" | "meal">, today: IsoDate): string {
  const meal = MEAL_LABEL[change.meal ?? "breakfast"].toLowerCase();
  if (change.from === today) return `today's ${meal}`;
  if (change.from === addDays(today, 1)) return `tomorrow's ${meal}`;
  return `${meal} on ${formatDate(change.from, { weekday: true })}`;
}

/** What a save says about a food-plan change: when it starts, so nobody reads the current plan as "not saved". */
export function foodPlanChangeNote(change: FoodPlanChange | null, today: IsoDate): string {
  return change ? ` ${FOOD_PLAN_LABEL[change.plan]} from ${foodPlanStart(change, today)}.` : "";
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
    const plan = foodPlanAt(tenant, date, meal);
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
