import { BedDoubleIcon, Building2Icon, CheckIcon, DoorOpenIcon, EllipsisIcon, HouseIcon, IndianRupeeIcon, UsersIcon, UtensilsIcon } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import type * as React from "react";
import { UpiLogo } from "@/components/money/upi-logo";
import { DateText, FoodMark, Money, StatCard } from "@/components/ui/blocks";
import { formatMoney } from "@/domain/money";
import { reminderText } from "@/domain/share";
import { cn } from "@/lib/utils";

// Pictures of the app for the landing page, drawn with the app's own components and invented data,
// so they follow the visitor's theme and never go stale. Each is hidden from screen readers and
// inert (nothing inside can be focused or clicked); the <figure> around it describes it in words.

const PG = "Sri Sai Residency";
const TODAY = "2026-12-10";
const MEALS = [
  { meal: "Breakfast", veg: 19, nonVeg: 18, note: "Final" },
  { meal: "Lunch", veg: 16, nonVeg: 15, note: "Final" },
  { meal: "Dinner", veg: 20, nonVeg: 19, note: "Until 4:00 PM" },
];
const DUES = [
  { name: "Mohammed Irfan", room: "503", since: "2026-11-01", paise: 1700000 },
  { name: "Sai Teja Reddy", room: "501", since: "2026-12-05", paise: 850000 },
];

/** A picture's frame: hidden from assistive technology, with nothing focusable inside. */
function Picture({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div aria-hidden inert className={cn("pointer-events-none select-none", className)}>
      {children}
    </div>
  );
}

function Initials({ name, className }: { name: string; className?: string }) {
  const letters = name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
  return <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-semibold text-primary", className)}>{letters}</span>;
}

function MealRow({ meal, veg, nonVeg, note }: (typeof MEALS)[number]) {
  return (
    <div className="flex items-center gap-3 rounded-lg bg-muted/60 px-3 py-2.5">
      <div className="min-w-0 flex-1">
        <p className="font-medium">{meal}</p>
        <p className="text-xs text-muted-foreground">{note}</p>
      </div>
      <FoodMark plan="veg" />
      <span className="w-6 text-right tabular-nums">{veg}</span>
      <FoodMark plan="nonVeg" />
      <span className="w-6 text-right tabular-nums">{nonVeg}</span>
      <span className="w-8 text-right text-lg font-semibold tabular-nums">{veg + nonVeg}</span>
    </div>
  );
}

/** The Today page on a phone: a 375 px screen drawn at three quarters size. */
export function PhoneToday({ className }: { className?: string }) {
  return (
    <Picture className={className}>
      <div className="mx-auto w-fit rounded-[2.4rem] border-[7px] border-neutral-900 bg-background shadow-2xl shadow-primary/20 dark:border-neutral-700">
        <div className="relative h-[812px] w-[375px] overflow-hidden rounded-[1.9rem]" style={{ zoom: 0.75 }}>
          <div className="flex items-center gap-3 border-b bg-background/90 px-4 pt-7 pb-3">
            <span className="flex size-9 items-center justify-center rounded-lg bg-brand text-primary-foreground">
              <Building2Icon className="size-5" />
            </span>
            <span className="flex-1 font-semibold">{PG}</span>
            <Initials name="Hari Kiran" className="size-8" />
          </div>
          <div className="grid gap-4 p-4">
            <div>
              <p className="text-2xl font-semibold tracking-tight">Today</p>
              <p className="text-sm text-muted-foreground">
                <DateText date={TODAY} weekday year={false} />
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <StatCard label="Beds filled" icon={BedDoubleIcon} value="41 / 48" detail="7 vacant" />
              <StatCard label="Dinner" icon={UtensilsIcon} value={39} detail="20 veg · 19 non-veg" />
              <StatCard label="Dues" icon={IndianRupeeIcon} tone="destructive" value={<Money paise={2550000} />} detail="2 tenants" />
              <StatCard label="Waiting" icon={DoorOpenIcon} value={2} detail="joined by link" />
            </div>
            <div className="grid gap-3 rounded-xl border bg-card p-4">
              <p className="font-semibold">Meals today</p>
              {MEALS.map((m) => (
                <MealRow key={m.meal} {...m} />
              ))}
            </div>
          </div>
          <div className="absolute inset-x-0 bottom-0 grid grid-cols-5 border-t bg-background/95 px-2 pt-2 pb-5 text-[11px] text-muted-foreground">
            {[
              { label: "Today", icon: HouseIcon, active: true },
              { label: "Tenants", icon: UsersIcon },
              { label: "Meals", icon: UtensilsIcon },
              { label: "Money", icon: IndianRupeeIcon },
              { label: "More", icon: EllipsisIcon },
            ].map(({ label, icon: Icon, active }) => (
              <span key={label} className={cn("flex flex-col items-center gap-1", active && "font-medium text-primary")}>
                <Icon className="size-5" />
                {label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </Picture>
  );
}

/** The cook's Kitchen link: counts only. */
export function KitchenPreview() {
  return (
    <Picture className="grid gap-3 rounded-xl border bg-card p-4 shadow-sm">
      <div>
        <p className="font-semibold">{PG}: kitchen</p>
        <p className="text-sm text-muted-foreground">
          Today · <DateText date={TODAY} weekday />
        </p>
      </div>
      {MEALS.map((m) => (
        <MealRow key={m.meal} {...m} />
      ))}
    </Picture>
  );
}

/** A due, and the WhatsApp reminder the app writes for it. */
export function ReminderPreview() {
  const due = DUES[1];
  return (
    <Picture className="grid gap-4 rounded-xl border bg-card p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <Initials name={due.name} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{due.name}</p>
          <p className="text-xs text-muted-foreground">Room {due.room}</p>
        </div>
        <Money paise={due.paise} className="font-semibold text-destructive" />
      </div>
      <span className="inline-flex w-fit items-center gap-2 rounded-md border bg-background px-3 py-1.5 text-sm font-medium">
        <WhatsAppIcon /> Remind on WhatsApp
      </span>
      <p className="ml-6 rounded-2xl rounded-tr-sm bg-[#d9fdd3] px-3 py-2 text-sm text-[#111b21] shadow-xs dark:bg-[#005c4b] dark:text-[#e9edef]">
        {reminderText({ name: due.name, due: due.paise, since: due.since, pgName: PG, upiId: "srisai@okaxis" })}
      </p>
    </Picture>
  );
}

/** A receipt, as the tenant gets it. */
export function ReceiptPreview() {
  return (
    <Picture className="grid gap-3 rounded-xl border bg-card p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold">{PG}</p>
          <p className="text-sm text-muted-foreground">Receipt SSR-0042</p>
        </div>
        <span className="flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success">
          <CheckIcon className="size-3.5" /> Paid
        </span>
      </div>
      <p className="text-3xl font-semibold tabular-nums tracking-tight">{formatMoney(850000)}</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-muted-foreground">From</dt>
        <dd>Sai Teja Reddy · Room 501</dd>
        <dt className="text-muted-foreground">On</dt>
        <dd>
          <DateText date={TODAY} />
        </dd>
        <dt className="text-muted-foreground">By</dt>
        <dd>
          <UpiLogo className="h-4" />
        </dd>
      </dl>
    </Picture>
  );
}
