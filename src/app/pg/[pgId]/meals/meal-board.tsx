"use client";

import { ChefHatIcon, CopyIcon, RefreshCwIcon } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { useTransition } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { FoodMark, type FoodPlan } from "@/components/ui/blocks";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useHydrated } from "@/components/use-hydrated";
import { MEALS, MEAL_LABEL, type MealName } from "@/domain/types";
import { cn } from "@/lib/utils";
import { newKitchenLinkAction, staffSkipAction } from "./actions";

export interface MealRow {
  tenantId: string;
  name: string;
  plan: FoodPlan;
  /** Each meal's plan: a change can start at lunch or dinner. */
  plans: Record<MealName, FoodPlan>;
  away: "away" | "paused" | null;
  skipped: MealName[];
}

/** Who eats each meal on a day; tap a meal to skip it or put it back. */
export function MealBoard({ pgId, days }: { pgId: string; days: { date: string; label: string; rows: MealRow[] }[] }) {
  const [pending, start] = useTransition();
  const toggle = (tenantId: string, date: string, meal: MealName, skip: boolean) =>
    start(async () => {
      const result = await staffSkipAction(pgId, tenantId, date, meal, skip);
      if (result.error) toast.error(result.error);
    });
  return (
    <Card aria-labelledby="who-eats">
      <CardHeader>
        <CardTitle id="who-eats">Who eats</CardTitle>
        <CardDescription>Tap a meal to skip it for someone, or tap again to put it back.</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue={days[0].date}>
          <TabsList>
            {days.map((d) => (
              <TabsTrigger key={d.date} value={d.date}>
                {d.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {days.map((d) => (
            <TabsContent key={d.date} value={d.date}>
              {d.rows.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">Nobody is staying.</p>
              ) : (
                <ul className="divide-y" aria-label={`Who eats ${d.label.toLowerCase()}`}>
                  {d.rows.map((r) => (
                    <li key={r.tenantId} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
                      <span className="flex min-w-40 flex-1 items-center gap-2 font-medium">
                        <FoodMark plan={r.plan} /> {r.name}
                        {r.away && <Badge variant="warning">{r.away === "paused" ? "Meals paused" : "Away"}</Badge>}
                      </span>
                      {MEALS.some((meal) => r.plans[meal] !== "none") && !r.away && (
                        <span className="flex gap-1.5">
                          {MEALS.filter((meal) => r.plans[meal] !== "none").map((meal) => {
                            const skipped = r.skipped.includes(meal);
                            return (
                              <button
                                key={meal}
                                type="button"
                                disabled={pending}
                                aria-pressed={!skipped}
                                aria-label={`${MEAL_LABEL[meal]} for ${r.name}: ${skipped ? "skipped" : "eating"}`}
                                onClick={() => toggle(r.tenantId, d.date, meal, !skipped)}
                                className={cn(
                                  "min-h-9 rounded-full border px-3 text-xs font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:min-h-11 disabled:opacity-60",
                                  skipped ? "border-dashed text-muted-foreground line-through" : "border-transparent bg-brand-soft text-foreground",
                                )}
                              >
                                {MEAL_LABEL[meal]}
                              </button>
                            );
                          })}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  );
}

/** The cook's Kitchen link: counts only, no sign-in (§7). */
export function KitchenLinkCard({ pgId, token }: { pgId: string; token?: string }) {
  const [pending, start] = useTransition();
  const hydrated = useHydrated();
  const url = token && hydrated ? `${window.location.origin}/k/${token}` : "";
  const make = () =>
    start(async () => {
      const result = await newKitchenLinkAction(pgId);
      if (result.error) toast.error(result.error);
      else toast.success(result.message ?? "Link made.");
    });
  return (
    <Card aria-labelledby="kitchen-link">
      <CardHeader>
        <CardTitle id="kitchen-link" className="flex items-center gap-2">
          <ChefHatIcon className="size-4 text-primary" aria-hidden /> Kitchen link
        </CardTitle>
        <CardDescription>For the cook: today&apos;s and tomorrow&apos;s counts, with no names or money, and no sign-in. It refreshes itself.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        {!token ? (
          <Button onClick={make} disabled={pending} className="justify-self-start">
            Make a Kitchen link
          </Button>
        ) : (
          <>
            <Input readOnly value={url} aria-label="Kitchen link" onFocus={(e) => e.target.select()} className="font-mono text-xs" />
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => navigator.clipboard.writeText(url).then(() => toast.success("Kitchen link copied"))}>
                <CopyIcon /> Copy link
              </Button>
              <Button variant="secondary" size="sm" asChild>
                <a href={`https://wa.me/?text=${encodeURIComponent(`Today's meal counts: ${url}`)}`} target="_blank" rel="noopener noreferrer" aria-label="Send on WhatsApp (opens in a new tab)">
                  <WhatsAppIcon /> Send on WhatsApp
                </a>
              </Button>
              <Button variant="ghost" size="sm" onClick={make} disabled={pending}>
                <RefreshCwIcon /> Make a new link
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
