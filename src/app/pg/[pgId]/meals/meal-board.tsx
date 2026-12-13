"use client";

import { ChefHatIcon, CopyIcon, RefreshCwIcon, SearchIcon, UtensilsCrossedIcon } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { useState, useTransition } from "react";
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
  roomNo?: string;
  phone?: string;
  plan: FoodPlan;
  /** Each meal's plan: a change can start at lunch or dinner. */
  plans: Record<MealName, FoodPlan>;
  away: "away" | "paused" | null;
  skipped: MealName[];
}

/**
 * Skipping a meal for someone: search for them by name, room or phone, then tap a meal to skip it or
 * put it back. No full list: it grew too long on phones (owner request, 2026-12-13). "Skipping only"
 * lists everyone who skips a meal or is away, without typing.
 */
export function MealBoard({ pgId, days }: { pgId: string; days: { date: string; label: string; rows: MealRow[] }[] }) {
  const [pending, start] = useTransition();
  const [query, setQuery] = useState("");
  const [skippingOnly, setSkippingOnly] = useState(false);
  const q = query.trim().toLowerCase();
  const shown = (rows: MealRow[]) => {
    if (!q && !skippingOnly) return [];
    const digits = q.replace(/\D/g, "");
    return rows.filter(
      (r) =>
        (!skippingOnly || r.away || r.skipped.length > 0) &&
        (!q || r.name.toLowerCase().includes(q) || (r.roomNo ?? "").toLowerCase().includes(q) || (digits.length >= 3 && (r.phone ?? "").includes(digits))),
    );
  };
  const toggle = (tenantId: string, date: string, meal: MealName, skip: boolean) =>
    start(async () => {
      const result = await staffSkipAction(pgId, tenantId, date, meal, skip);
      if (result.error) toast.error(result.error);
    });
  return (
    <Card aria-labelledby="who-eats">
      <CardHeader>
        <CardTitle id="who-eats">Who eats</CardTitle>
        <CardDescription>Find a tenant, then tap a meal to skip it, or tap again to put it back.</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue={days[0].date}>
          <div className="grid gap-3 sm:flex sm:items-center sm:justify-between">
            <div className="flex items-center justify-between gap-2">
              <TabsList>
                {days.map((d) => (
                  <TabsTrigger key={d.date} value={d.date}>
                    {d.label}
                  </TabsTrigger>
                ))}
              </TabsList>
              <Button type="button" variant={skippingOnly ? "secondary" : "outline"} size="sm" aria-pressed={skippingOnly} onClick={() => setSkippingOnly((on) => !on)}>
                <UtensilsCrossedIcon /> Skipping only
              </Button>
            </div>
            <div className="relative sm:w-72">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input type="search" placeholder="Search name, room or phone" aria-label="Search name, room or phone" className="pl-9" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
          </div>
          {days.map((d) => {
            const rows = shown(d.rows);
            return (
            <TabsContent key={d.date} value={d.date}>
              {d.rows.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">Nobody is staying.</p>
              ) : !q && !skippingOnly ? (
                <p className="py-6 text-center text-sm text-muted-foreground">Search for a tenant by name, room or phone, or see who is skipping.</p>
              ) : rows.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">{q ? "Nobody matches. Try another name, room or phone." : "Nobody skips a meal or is away."}</p>
              ) : (
                <ul className="divide-y" aria-label={`Who eats ${d.label.toLowerCase()}`}>
                  {rows.map((r) => (
                    <li key={r.tenantId} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
                      <span className="flex min-w-40 flex-1 items-center gap-2">
                        <FoodMark plan={r.plan} />
                        <span className="grid">
                          <span className="font-medium">{r.name}</span>
                          {r.roomNo && <span className="text-xs text-muted-foreground">Room {r.roomNo}</span>}
                        </span>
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
              {rows.length > 0 && (
                <p className="pt-2 text-xs text-muted-foreground">
                  {rows.length} of {d.rows.length} staying
                </p>
              )}
            </TabsContent>
            );
          })}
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
