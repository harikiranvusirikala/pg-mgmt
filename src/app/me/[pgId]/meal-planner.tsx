"use client";

import { Trash2Icon } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import { DateText } from "@/components/ui/blocks";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/misc";
import { SubmitButton } from "@/components/ui/submit-button";
import { useActionForm } from "@/components/ui/use-action-form";
import { MEAL_LABEL, type MealName } from "@/domain/types";
import { cn } from "@/lib/utils";
import { myAwayAction, myRemoveAbsenceAction, myResumeAction, mySkipAction } from "./meal-actions";

export interface PlannerDay {
  date: string;
  away: boolean;
  meals: { meal: MealName; skipped: boolean; open: boolean }[];
}

/** A tenant's next days: tap a meal to skip it until its cut-off; away dates; pause meals (§7, F8). */
export function MealPlanner({ pgId, days, absences, paused, firstOpenDay, cutoffNote }: { pgId: string; days: PlannerDay[]; absences: { id: string; from: string; to: string | null }[]; paused: boolean; firstOpenDay: string; cutoffNote: string }) {
  const [pending, start] = useTransition();
  const run = (work: () => Promise<{ error?: string; message?: string }>) =>
    start(async () => {
      const result = await work();
      if (result.error) toast.error(result.error);
      else if (result.message) toast.success(result.message);
    });
  const { state, pending: saving, formProps } = useActionForm(myAwayAction.bind(null, pgId), { resetOnSuccess: true });
  const dated = absences.filter((a) => a.to);

  return (
    <div className="grid gap-6">
      <Label className="font-normal">
        <Switch checked={paused} disabled={pending} onCheckedChange={(on) => run(() => (on ? myAwayAction(pgId, {}, formData({ from: firstOpenDay })) : myResumeAction(pgId)))} aria-label="Pause meals" />
        Pause meals <span className="text-xs text-muted-foreground">(until you turn them back on)</span>
      </Label>

      <ul className="grid gap-2" aria-label="My meals">
        {days.map((d) => (
          <li key={d.date} className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="w-28 text-sm font-medium">
              <DateText date={d.date} weekday />
            </span>
            {d.away || paused ? (
              <span className="text-sm text-muted-foreground">{paused ? "Meals paused" : "Away"}</span>
            ) : (
              <span className="flex gap-1.5">
                {d.meals.map((m) => (
                  <button
                    key={m.meal}
                    type="button"
                    disabled={pending || !m.open}
                    aria-pressed={!m.skipped}
                    aria-label={`${MEAL_LABEL[m.meal]} on ${d.date}: ${m.skipped ? "skipped" : "eating"}${m.open ? "" : " (closed)"}`}
                    onClick={() => run(() => mySkipAction(pgId, d.date, m.meal, !m.skipped))}
                    className={cn(
                      "min-h-9 rounded-full border px-3 text-xs font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:min-h-11 disabled:cursor-not-allowed",
                      m.skipped ? "border-dashed text-muted-foreground line-through" : "border-transparent bg-brand-soft text-foreground",
                      !m.open && "opacity-50",
                    )}
                  >
                    {MEAL_LABEL[m.meal]}
                  </button>
                ))}
              </span>
            )}
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">{cutoffNote}</p>

      <form {...formProps} className="grid gap-3 rounded-lg border border-dashed p-3" aria-label="Away">
        <p className="text-sm font-medium">Away from home?</p>
        <div className="flex flex-wrap items-end gap-2">
          <Field label="First day away" htmlFor="away-from" className="flex-1">
            <Input id="away-from" name="from" type="date" required min={firstOpenDay} defaultValue={firstOpenDay} />
          </Field>
          <Field label="Last day away" htmlFor="away-to" className="flex-1">
            <Input id="away-to" name="to" type="date" required min={firstOpenDay} />
          </Field>
          <SubmitButton pending={saving} variant="secondary">
            Save
          </SubmitButton>
        </div>
        <FormMessage state={{ error: state.error }} />
      </form>

      {dated.length > 0 && (
        <ul className="grid gap-1 text-sm" aria-label="Away dates">
          {dated.map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-2">
              <span>
                Away <DateText date={a.from} year={false} /> – <DateText date={a.to!} year={false} />
              </span>
              <Button variant="ghost" size="icon-sm" aria-label={`Remove away dates from ${a.from}`} disabled={pending} onClick={() => run(() => myRemoveAbsenceAction(pgId, a.id))}>
                <Trash2Icon />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function formData(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}
