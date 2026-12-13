import type { Metadata } from "next";
import { MealCounts } from "@/components/meals/meal-counts";
import { DateText, PageHeader } from "@/components/ui/blocks";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { addDays, today } from "@/domain/dates";
import { absenceCovers, foodPlanAt, mealCounts } from "@/domain/meals";
import { stayCovers } from "@/domain/stays";
import { MEALS, type FoodPlan, type MealName } from "@/domain/types";
import { mealFacts } from "@/server/repositories/meals";
import { listTenants } from "@/server/repositories/tenants";
import { staffPage } from "../staff-page";
import { KitchenLinkCard, MealBoard, type MealRow } from "./meal-board";

export const metadata: Metadata = { title: "Meals" };

/** Today's and tomorrow's counts, who eats which meal, and the Kitchen link (§7, F8). */
export default staffPage(async ({ db, pgId, pg }) => {
  const now = new Date();
  const day = today(now);
  const tomorrow = addDays(day, 1);
  const [facts, tenants] = await Promise.all([mealFacts(db, pgId, day, tomorrow), listTenants(db, pgId, day)]);
  const contact = new Map(tenants.map((t) => [t.id, { roomNo: t.roomNo, phone: t.phone }])); // for finding people in the list
  const rowsFor = (date: string): MealRow[] =>
    facts.tenants
      .filter((t) => facts.stays.some((s) => s.tenantId === t.id && stayCovers(s, date)))
      .map((t) => {
        const away = facts.absences.find((a) => a.tenantId === t.id && absenceCovers(a, date));
        return {
          tenantId: t.id,
          name: t.name,
          ...contact.get(t.id),
          plan: foodPlanAt(t, date, "dinner"), // the plan the day ends with, for the mark beside the name
          plans: Object.fromEntries(MEALS.map((meal) => [meal, foodPlanAt(t, date, meal)])) as Record<MealName, FoodPlan>,
          away: away ? (away.to ? ("away" as const) : ("paused" as const)) : null,
          skipped: MEALS.filter((meal) => facts.skips.some((s) => s.tenantId === t.id && s.date === date && s.meal === meal)),
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div className="grid gap-6">
      <PageHeader title="Meals" description="Tenants eat unless they skip. You can change anyone's meals at any time." />
      <div className="grid gap-6 lg:grid-cols-2">
        {[day, tomorrow].map((date) => (
          <Card key={date}>
            <CardHeader>
              <CardTitle>{date === day ? "Today" : "Tomorrow"}</CardTitle>
              <CardDescription>
                <DateText date={date} weekday />
              </CardDescription>
            </CardHeader>
            <CardContent>
              <MealCounts date={date} counts={mealCounts(facts, date)} cutoffs={pg.mealCutoffs} now={now} />
            </CardContent>
          </Card>
        ))}
      </div>
      <MealBoard pgId={pgId} days={[{ date: day, label: "Today", rows: rowsFor(day) }, { date: tomorrow, label: "Tomorrow", rows: rowsFor(tomorrow) }]} />
      <KitchenLinkCard pgId={pgId} token={pg.kitchenToken} />
    </div>
  );
}, "manageMeals");
