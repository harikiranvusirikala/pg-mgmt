import { BedDoubleIcon, CalendarClockIcon, CheckCircle2Icon, CircleIcon, DoorOpenIcon, IndianRupeeIcon, MessageCircleIcon, UtensilsIcon, WalletIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { MealCounts } from "@/components/meals/meal-counts";
import { UserAvatar } from "@/components/shell/account-menu";
import { DateText, FoodMark, Money, PageHeader, StatCard } from "@/components/ui/blocks";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { addDays, today } from "@/domain/dates";
import { mealAround, mealCounts } from "@/domain/meals";
import { reminderText, whatsappLink } from "@/domain/share";
import { bedsOn } from "@/domain/stays";
import { MEAL_LABEL } from "@/domain/types";
import { mealFacts } from "@/server/repositories/meals";
import { duesForPg, listPayments } from "@/server/repositories/money";
import { listRooms } from "@/server/repositories/rooms";
import { staysForPg } from "@/server/repositories/stays";
import { listTenants } from "@/server/repositories/tenants";
import { staffPage } from "./staff-page";

export const metadata: Metadata = { title: "Today" };

/** Today (the old Home): beds, meals, dues, who's leaving and who's waiting, recent payments. */
export default staffPage(async ({ db, pgId, pg }) => {
  const now = new Date();
  const day = today(now);
  const base = `/pg/${pgId}`;
  const [rooms, stays, facts, dues, tenants, payments] = await Promise.all([
    listRooms(db, pgId, { includeArchived: true }),
    staysForPg(db, pgId),
    mealFacts(db, pgId, day, day),
    duesForPg(db, pgId, pg.rentRules, day),
    listTenants(db, pgId, day),
    listPayments(db, pgId),
  ]);
  const beds = bedsOn(rooms, stays, day);
  const meals = mealCounts(facts, day);
  const next = mealAround(now);
  const nextCount = meals.find((m) => m.meal === next)!;
  const owing = dues.filter((d) => d.due > 0);
  const owed = owing.reduce((n, d) => n + d.due, 0);
  const waiting = tenants.filter((t) => t.status === "waiting");
  const leaving = tenants.filter((t) => t.leavingOn && t.leavingOn <= addDays(day, 31)).sort((a, b) => a.leavingOn!.localeCompare(b.leavingOn!));
  const recent = payments.filter((p) => !p.voided).slice(0, 5);
  const steps = [
    { done: rooms.some((r) => !r.archivedOn), label: "Add your rooms", href: `${base}/rooms` },
    { done: !!pg.joinToken, label: "Share the Join link with tenants", href: `${base}/tenants` },
    { done: !!pg.upi, label: "Add your UPI ID for rent", href: `${base}/settings#general` },
    { done: !!pg.kitchenToken, label: "Give the cook the Kitchen link", href: `${base}/meals` },
  ];

  return (
    <div className="grid grid-cols-1 gap-6">
      <PageHeader
        title="Today"
        description={<DateText date={day} weekday />}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href={`${base}/tenants`}>Tenants</Link>
            </Button>
            <Button asChild>
              <Link href={`${base}/money`}>
                <IndianRupeeIcon /> Money
              </Link>
            </Button>
          </>
        }
      />

      {steps.some((s) => !s.done) && (
        <Card aria-labelledby="get-started">
          <CardHeader>
            <CardTitle id="get-started">Get started</CardTitle>
            <CardDescription>A few things to set up {pg.name}.</CardDescription>
          </CardHeader>
          <CardContent>
            <ol className="grid gap-1">
              {steps.map((s) => (
                <li key={s.label}>
                  <Link href={s.href} className="flex min-h-11 items-center gap-3 rounded-md px-2 hover:bg-accent">
                    {s.done ? <CheckCircle2Icon className="size-5 text-success" aria-label="Done" /> : <CircleIcon className="size-5 text-muted-foreground" aria-label="To do" />}
                    <span className={s.done ? "text-muted-foreground line-through" : "font-medium"}>{s.label}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Beds filled" icon={BedDoubleIcon} value={`${beds.filled} / ${beds.capacity}`} detail={`${beds.vacant} vacant`} />
        <StatCard label={`${MEAL_LABEL[next]} today`} icon={UtensilsIcon} value={nextCount.total} detail={`${nextCount.veg} veg · ${nextCount.nonVeg} non-veg`} />
        <StatCard label="Dues" icon={WalletIcon} value={<Money paise={owed} />} tone={owed > 0 ? "destructive" : "default"} detail={`${owing.length} tenant${owing.length === 1 ? "" : "s"}`} />
        <StatCard label="Waiting for a room" icon={DoorOpenIcon} value={waiting.length} detail="joined by link" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Dues</CardTitle>
            <CardDescription>{owing.length ? "Oldest first" : "Nobody owes anything"}</CardDescription>
            <CardAction>
              <Button variant="ghost" size="sm" asChild>
                <Link href={`${base}/money`}>See all</Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="grid divide-y">
            {owing.slice(0, 5).map((d) => (
              <div key={d.tenantId} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <UserAvatar user={{ name: d.name }} className="size-9" />
                <Link href={`${base}/tenants/${d.tenantId}`} className="min-w-0 flex-1 hover:underline">
                  <p className="truncate font-medium">{d.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {d.roomNo ? `Room ${d.roomNo}` : "Left"}
                    {d.overdueSince && (
                      <>
                        {" · since "}
                        <DateText date={d.overdueSince} year={false} />
                      </>
                    )}
                  </p>
                </Link>
                <Money paise={d.due} className="font-semibold text-destructive" />
                {d.phone && (
                  <Button variant="ghost" size="icon-sm" asChild>
                    <a href={whatsappLink(reminderText({ name: d.name, due: d.due, since: d.overdueSince, pgName: pg.name, upiId: pg.upi?.id }), d.phone)} target="_blank" rel="noopener noreferrer" aria-label={`Remind ${d.name} on WhatsApp (opens in a new tab)`}>
                      <MessageCircleIcon />
                    </a>
                  </Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Meals today</CardTitle>
            <CardDescription>The cook sees these on the Kitchen link</CardDescription>
          </CardHeader>
          <CardContent>
            <MealCounts date={day} counts={meals} cutoffs={pg.mealCutoffs} now={now} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Leaving soon</CardTitle>
            <CardDescription>{leaving.length ? "Continuous stay turned off" : "Nobody plans to leave in the next month"}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            {leaving.map((t) => (
              <Link key={t.id} href={`${base}/tenants/${t.id}`} className="flex items-center gap-3 hover:underline">
                <CalendarClockIcon className="size-4 text-muted-foreground" aria-hidden />
                <span className="flex-1 truncate">
                  {t.name} {t.roomNo && <span className="text-muted-foreground">· Room {t.roomNo}</span>}
                </span>
                <DateText date={t.leavingOn!} year={false} className="text-sm font-medium" />
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Waiting for a room</CardTitle>
            <CardDescription>{waiting.length ? "Joined with the Join link" : "Nobody is waiting"}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            {waiting.map((t) => (
              <div key={t.id} className="flex items-center gap-3">
                <UserAvatar user={{ name: t.name }} className="size-8" />
                <span className="flex-1 truncate">{t.name}</span>
                <FoodMark plan={t.foodPlan} />
                <Button size="sm" variant="secondary" asChild>
                  <Link href={`${base}/tenants/${t.id}`}>Check in</Link>
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        {recent.length > 0 && (
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Recent payments</CardTitle>
            </CardHeader>
            <CardContent className="grid divide-y text-sm">
              {recent.map((p) => (
                <Link key={p.id} href={`/receipts/${p.id}`} className="flex items-center gap-3 py-2 hover:underline">
                  <DateText date={p.paidOn} year={false} className="w-14 text-xs text-muted-foreground" />
                  <span className="flex-1 truncate">
                    {p.tenantName}
                    {p.direction === "out" && <span className="text-muted-foreground"> · refund</span>}
                  </span>
                  <Money paise={p.amount} className="font-medium" />
                  <span className="text-xs text-muted-foreground">{p.receiptNo}</span>
                </Link>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
});
