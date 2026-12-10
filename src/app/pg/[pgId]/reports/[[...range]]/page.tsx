import { BedDoubleIcon, IndianRupeeIcon, UtensilsIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { LineChart } from "@/components/charts/line-chart";
import { EmptyState, Money, PageHeader, StatCard } from "@/components/ui/blocks";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate, today } from "@/domain/dates";
import { cn } from "@/lib/utils";
import { reportData } from "@/server/repositories/reports";
import { staffPage } from "../../staff-page";
import { MoneyAxis } from "../money-axis";

export const metadata: Metadata = { title: "Reports" };

const RANGES = [30, 90] as const;

/**
 * The old app's Room Allocation and Meal Preference trends, calculated for any range rather than
 * from snapshots, plus collections per month (F10). /reports is 30 days, /reports/90 is 90.
 */
export default staffPage<{ pgId: string; range?: string[] }>(async ({ db, pgId }, { range }) => {
  const days = range?.[0] === "90" ? 90 : range && range.length ? null : 30;
  if (!days) return <EmptyState heading="h1" title="No such report" description="Choose 30 or 90 days." />;

  const day = today();
  const data = await reportData(db, pgId, day, days);
  const labels = data.beds.map((b) => formatDate(b.date, { year: false }));
  const filled = data.beds.map((b) => b.filled);
  const capacity = data.beds.map((b) => b.capacity);
  const mealTotals = (meal: number) => data.meals.map((d) => d.meals[meal].total);
  const plates = (plan: "veg" | "nonVeg") => data.meals.map((d) => d.meals.reduce((n, m) => n + m[plan], 0));
  const avg = (values: number[]) => (values.length ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10 : 0);
  // Averages count only the days the PG had beds, so a PG set up last week isn't diluted by the empty weeks before.
  const open = data.beds.flatMap((b, i) => (b.capacity > 0 ? [i] : []));
  const avgFilled = avg(open.map((i) => filled[i]));
  const avgCapacity = avg(open.map((i) => capacity[i]));
  const occupancy = avgCapacity ? Math.round((avgFilled / avgCapacity) * 100) : 0;
  const mealsADay = avg(open.map((i) => data.meals[i].meals.reduce((n, m) => n + m.total, 0)));
  const year = data.collections.reduce((n, m) => n + m.amount, 0);
  const monthLabels = data.collections.map((m) => new Date(`${m.month}-01T00:00:00Z`).toLocaleString("en-IN", { month: "short", timeZone: "UTC" }));

  return (
    <div className="grid grid-cols-1 gap-6">
      <PageHeader
        title="Reports"
        description={`The last ${days} days, worked out from stays and meals. Collections cover 12 months.`}
        actions={
          <div className="inline-flex rounded-lg bg-muted p-1" role="group" aria-label="Range">
            {RANGES.map((r) => (
              <Link key={r} href={`/pg/${pgId}/reports${r === 30 ? "" : `/${r}`}`} aria-current={r === days ? "page" : undefined} className={cn("rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground pointer-coarse:py-2.5", r === days && "bg-card text-foreground shadow-xs")}>
                {r} days
              </Link>
            ))}
          </div>
        }
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="Average occupancy" icon={BedDoubleIcon} value={`${occupancy}%`} detail={`${avgFilled} of ${avgCapacity} beds`} />
        <StatCard label="Meals a day" icon={UtensilsIcon} value={mealsADay} detail="average, all three meals" />
        <StatCard label="Collected, 12 months" icon={IndianRupeeIcon} value={<Money paise={year} />} tone="success" className="col-span-2 lg:col-span-1" />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Beds filled</CardTitle>
          <CardDescription>Against the beds you have (the dashed line)</CardDescription>
        </CardHeader>
        <CardContent>
          <LineChart title="Beds filled" labels={labels} series={[{ name: "Filled", color: "var(--primary)", values: filled }]} reference={{ name: "Beds", values: capacity }} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Meals</CardTitle>
          <CardDescription>How many ate each meal, per day</CardDescription>
        </CardHeader>
        <CardContent>
          <LineChart
            title="Meals"
            labels={labels}
            series={[
              { name: "Breakfast", color: "var(--chart-1)", values: mealTotals(0) },
              { name: "Lunch", color: "var(--chart-2)", values: mealTotals(1) },
              { name: "Dinner", color: "var(--chart-3)", values: mealTotals(2) },
            ]}
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Veg and Non-Veg</CardTitle>
          <CardDescription>Plates per day, all three meals together</CardDescription>
        </CardHeader>
        <CardContent>
          {/* The old app's Meal Preference Trend. Colours match the Veg and Non-Veg marks used elsewhere. */}
          <LineChart
            title="Veg and Non-Veg"
            labels={labels}
            series={[
              { name: "Veg", color: "var(--chart-3)", values: plates("veg") },
              { name: "Non-Veg", color: "var(--chart-2)", values: plates("nonVeg") },
            ]}
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Collections</CardTitle>
          <CardDescription>Money received each month, less refunds</CardDescription>
        </CardHeader>
        <CardContent>
          <MoneyAxis title="Collections" labels={monthLabels} values={data.collections.map((m) => m.amount)} />
        </CardContent>
      </Card>
    </div>
  );
}, "viewReports");
