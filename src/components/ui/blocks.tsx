import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import type * as React from "react";
import { formatDate, type IsoDate } from "@/domain/dates";
import { FOOD_PLAN_LABEL } from "@/domain/meals";
import { formatMoney, type Paise } from "@/domain/money";
import { MEAL_LABEL, type FoodPlanChange } from "@/domain/types";
import { cn } from "@/lib/utils";

/** A page's heading, its one-line description and its main buttons. */
export function PageHeader({
  title,
  description,
  actions,
  actionsClassName,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  /** For example `max-sm:hidden` when a page shows its actions elsewhere on phones. */
  actionsClassName?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className={cn("flex flex-wrap gap-2", actionsClassName)}>{actions}</div>}
    </div>
  );
}

/**
 * What an empty list says, and the one thing to do next. `heading="h1"` when it is the whole page
 * (a link that doesn't work, a record that's gone), so the page still has a heading.
 */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  heading: Title = "p",
  className,
}: {
  icon?: LucideIcon;
  title: React.ReactNode;
  heading?: "p" | "h1" | "h2";
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-10 text-center", className)}>
      {Icon && (
        <span className="flex size-11 items-center justify-center rounded-full bg-brand-soft text-primary">
          <Icon className="size-5" aria-hidden />
        </span>
      )}
      <div className="grid gap-1">
        <Title className="font-medium">{title}</Title>
        {description && <p className="max-w-sm text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/** A number that matters, with what it counts and an optional detail line. With `href`, the whole card is a link to its page. */
export function StatCard({
  label,
  value,
  detail,
  icon: Icon,
  tone = "default",
  href,
  className,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  detail?: React.ReactNode;
  icon?: LucideIcon;
  tone?: "default" | "success" | "warning" | "destructive";
  href?: string;
  className?: string;
}) {
  const toneClass = {
    default: "text-foreground",
    success: "text-success",
    warning: "text-foreground",
    destructive: "text-destructive",
  }[tone];
  const Frame = href ? Link : "div";
  return (
    <Frame
      href={href!}
      className={cn(
        "flex flex-col gap-1 rounded-xl border bg-card p-4 shadow-xs",
        href && "transition-colors outline-none hover:border-primary/40 hover:bg-accent/40 focus-visible:ring-[3px] focus-visible:ring-ring/50 active:bg-accent/60",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
        <span>{label}</span>
        {Icon && (
          <span className="flex size-8 items-center justify-center rounded-lg bg-brand-soft text-primary">
            <Icon className="size-4" aria-hidden />
          </span>
        )}
      </div>
      <div className={cn("text-2xl font-semibold tabular-nums tracking-tight", toneClass)}>{value}</div>
      {detail && <div className="text-xs text-muted-foreground">{detail}</div>}
    </Frame>
  );
}

/** An amount in rupees, in tabular figures so columns line up. */
export function Money({ paise, className }: { paise: Paise; className?: string }) {
  return <span className={cn("tabular-nums", className)}>{formatMoney(paise)}</span>;
}

/** A calendar date ("10 Dec 2026") in a <time> element. */
export function DateText({ date, year, weekday, className }: { date: IsoDate; year?: boolean; weekday?: boolean; className?: string }) {
  return (
    <time dateTime={date} className={className}>
      {formatDate(date, { year, weekday })}
    </time>
  );
}

export type FoodPlan = "veg" | "nonVeg" | "none";

const FOOD_LABEL = FOOD_PLAN_LABEL;

/**
 * India's food marks (FSSAI): a green dot in a square for vegetarian, a brown triangle in a square
 * for non-vegetarian. With `label`, the words too; without, the mark has an accessible name.
 */
export function FoodMark({ plan, label = false, className }: { plan: FoodPlan; label?: boolean; className?: string }) {
  const text = FOOD_LABEL[plan];
  const mark =
    plan === "none" ? (
      <span aria-hidden className="inline-block size-3.5 rounded-[3px] border-[1.5px] border-dashed border-muted-foreground" />
    ) : (
      <svg aria-hidden viewBox="0 0 14 14" className={cn("size-3.5 shrink-0", plan === "veg" ? "text-veg" : "text-nonveg")}>
        <rect x="0.75" y="0.75" width="12.5" height="12.5" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
        {plan === "veg" ? <circle cx="7" cy="7" r="3.2" fill="currentColor" /> : <path d="M7 3.4 10.6 10H3.4Z" fill="currentColor" />}
      </svg>
    );
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm", className)} {...(label ? {} : { role: "img", "aria-label": text })}>
      {mark}
      {label && <span>{text}</span>}
    </span>
  );
}

/** Today's food plan, and a saved change that starts later ("→ Non-Veg from dinner, 13 Dec"). */
export function FoodPlanNow({ plan, next, label = false, className }: { plan: FoodPlan; next?: FoodPlanChange | null; label?: boolean; className?: string }) {
  if (!next) return <FoodMark plan={plan} label={label} className={className} />;
  return (
    <span className={cn("inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5", className)}>
      <FoodMark plan={plan} label={label} />
      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
        <span aria-hidden>→</span>
        <span className="sr-only">, then</span>
        <FoodMark plan={next.plan} label className="text-xs" /> from {MEAL_LABEL[next.meal ?? "breakfast"].toLowerCase()}, <DateText date={next.from} year={false} />
      </span>
    </span>
  );
}
