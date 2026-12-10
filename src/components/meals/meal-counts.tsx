import { FoodMark } from "@/components/ui/blocks";
import type { IsoDate } from "@/domain/dates";
import { cutoffLabel, isMealOpen, type MealCount } from "@/domain/meals";
import { MEAL_LABEL, type MealCutoffs } from "@/domain/types";
import { cn } from "@/lib/utils";

/** A day's meals for the cook: Veg, Non-Veg and total, and whether each count is final (§7). */
export function MealCounts({ date, counts, cutoffs, now, large = false }: { date: IsoDate; counts: MealCount[]; cutoffs: MealCutoffs; now: Date; large?: boolean }) {
  return (
    <ul className="grid gap-3" aria-label="Meal counts">
      {counts.map((m) => {
        const open = isMealOpen(date, m.meal, cutoffs, now);
        return (
          <li key={m.meal} className={cn("flex items-center gap-3 rounded-lg bg-muted/60 px-3 py-2.5", large && "py-4")} aria-label={`${MEAL_LABEL[m.meal]}: ${m.total}, ${m.veg} veg, ${m.nonVeg} non-veg`}>
            <div className="min-w-0 flex-1">
              <p className={cn("font-medium", large && "text-lg")}>{MEAL_LABEL[m.meal]}</p>
              <p className="text-xs text-muted-foreground">{open ? `May change until ${cutoffLabel(m.meal, cutoffs)}` : "Final"}</p>
            </div>
            <FoodMark plan="veg" />
            <span className={cn("w-7 text-right tabular-nums", large && "text-lg")}>{m.veg}</span>
            <FoodMark plan="nonVeg" />
            <span className={cn("w-7 text-right tabular-nums", large && "text-lg")}>{m.nonVeg}</span>
            <span className={cn("w-10 text-right text-lg font-semibold tabular-nums", large && "text-3xl")}>{m.total}</span>
          </li>
        );
      })}
    </ul>
  );
}
