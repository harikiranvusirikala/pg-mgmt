import { BedDoubleIcon, HourglassIcon } from "lucide-react";
import { ObjectId } from "mongodb";
import type { Metadata } from "next";
import { Suspense } from "react";
import { UserAvatar } from "@/components/shell/account-menu";
import { NoAccess } from "@/components/shell/no-access";
import { SimpleHeader } from "@/components/shell/simple-header";
import { DateText, EmptyState, FoodPlanNow, Money } from "@/components/ui/blocks";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { addDays, today } from "@/domain/dates";
import { absenceCovers, cutoffLabel, foodPlanOn, latestFoodPlan, nextFoodPlan, tenantCanChange } from "@/domain/meals";
import { MEALS, type MealCutoffs } from "@/domain/types";
import type { Db } from "mongodb";
import type { PgDoc } from "@/server/repositories/collections";
import { absencesFor, mealFacts } from "@/server/repositories/meals";
import { moneyForTenant } from "@/server/repositories/money";
import { upiLink } from "@/domain/share";
import { PayWithUpi } from "@/components/money/money-forms";
import Link from "next/link";
import { MealPlanner, type PlannerDay } from "./meal-planner";
import { rentOn } from "@/domain/rent";
import { currentStay } from "@/domain/stay-ops";
import { roomOn } from "@/domain/stays";
import { noAccessToNull, requireTenantSelf } from "@/server/permissions";
import { collections } from "@/server/repositories/collections";
import { staysForPg } from "@/server/repositories/stays";
import { MyDetailsForm, MyContinuousStay } from "./me-forms";

export const metadata: Metadata = { title: "My stay" };

/** A tenant's own page (the old profile page): their stay, details and, from steps 7–8, meals and dues. */
export default function MyStayPage({ params }: PageProps<"/me/[pgId]">) {
  return (
    <Suspense fallback={<Skeleton className="m-6 h-96" />}>
      <MyStay params={params} />
    </Suspense>
  );
}

async function MyStay({ params }: Pick<PageProps<"/me/[pgId]">, "params">) {
  const { pgId } = await params;
  const access = await requireTenantSelf(pgId).catch(noAccessToNull);
  if (!access) return <NoAccess />;
  const { user, tenant, pg, db } = access;
  const day = today();
  const stays = (await staysForPg(db, pgId)).filter((s) => s.tenantId === tenant._id.toHexString());
  const stay = currentStay(stays, tenant._id.toHexString(), day) ?? stays.find((s) => s.startDate > day);
  const roomId = stay ? roomOn(stay, stay.startDate > day ? stay.startDate : day) : null;
  const room = roomId ? await collections(db).rooms.findOne({ _id: new ObjectId(roomId), pgId: pg._id }) : null;

  return (
    <div className="flex min-h-dvh flex-col">
      <SimpleHeader user={user} />
      <main className="mx-auto grid w-full max-w-3xl grid-cols-1 gap-6 px-4 py-8 pb-16">
        <div className="flex items-center gap-4">
          <UserAvatar user={user} className="size-14 text-base" />
          <div className="grid min-w-0 gap-1">
            <h1 className="text-2xl font-semibold tracking-tight">{tenant.name}</h1>
            <p className="text-sm text-muted-foreground wrap-anywhere">
              {pg.name} · {user.email}
            </p>
          </div>
        </div>

        {stay ? (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BedDoubleIcon className="size-5 text-primary" aria-hidden /> Room {room?.roomNo ?? "—"}
              </CardTitle>
              <CardDescription>{stay.startDate > day ? "Your stay starts soon" : "Your stay"}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-5">
              <dl className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-muted-foreground">Since</dt>
                  <dd className="font-medium">
                    <DateText date={stay.startDate} />
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Monthly rent</dt>
                  <dd className="font-medium">
                    <Money paise={rentOn(stay.rent, day < stay.startDate ? stay.startDate : day)} />
                  </dd>
                </div>
              </dl>
              <MyContinuousStay pgId={pgId} on={stay.continuousStay} leavingOn={stay.plannedEndDate ?? undefined} />
            </CardContent>
          </Card>
        ) : (
          <EmptyState icon={HourglassIcon} title="Waiting for a room" description={`${pg.name} has your details and will give you a room. This page shows it once they do.`} />
        )}

        {stays.length > 0 && <MyRent pgId={pgId} tenantId={tenant._id.toHexString()} pg={pg} db={db} roomNo={room?.roomNo} />}

        {stay && (foodPlanOn(tenant, day) !== "none" || latestFoodPlan(tenant, day) !== "none") && (
          <Card>
            <CardHeader>
              <CardTitle>My meals</CardTitle>
              <CardDescription>You eat unless you skip. Tap a meal to skip it, or tap again to eat.</CardDescription>
            </CardHeader>
            <CardContent>
              <MealPlannerSection pgId={pgId} tenantId={tenant._id.toHexString()} cutoffs={pg.mealCutoffs} db={db} />
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>My details</CardTitle>
            <CardDescription className="flex flex-wrap items-center gap-x-2 gap-y-1">
              Food now: <FoodPlanNow plan={foodPlanOn(tenant, day)} next={nextFoodPlan(tenant, day)} label /> <span className="basis-full">A change applies from the next meal that is still open.</span>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <MyDetailsForm pgId={pgId} phone={tenant.phone} foodPlan={latestFoodPlan(tenant, day)} />
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

async function MealPlannerSection({ pgId, tenantId, cutoffs, db }: { pgId: string; tenantId: string; cutoffs: MealCutoffs; db: Db }) {
  const now = new Date();
  const day = today(now);
  const last = addDays(day, 6);
  const [facts, absences] = await Promise.all([mealFacts(db, pgId, day, last), absencesFor(db, pgId, tenantId, day)]);
  const mine = facts.skips.filter((s) => s.tenantId === tenantId);
  let firstOpen = day;
  while (!tenantCanChange(firstOpen, "dinner", cutoffs, now)) firstOpen = addDays(firstOpen, 1);
  const days: PlannerDay[] = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(day, i);
    return {
      date,
      away: absences.some((a) => absenceCovers(a, date)),
      meals: MEALS.map((meal) => ({ meal, skipped: mine.some((s) => s.date === date && s.meal === meal), open: tenantCanChange(date, meal, cutoffs, now) })),
    };
  });
  const note = `Choices close: breakfast at ${cutoffLabel("breakfast", cutoffs)}, lunch at ${cutoffLabel("lunch", cutoffs)}, dinner at ${cutoffLabel("dinner", cutoffs)}.`;
  return <MealPlanner pgId={pgId} days={days} absences={absences} paused={absences.some((a) => !a.to)} firstOpenDay={firstOpen} cutoffNote={note} />;
}

async function MyRent({ pgId, tenantId, pg, db, roomNo }: { pgId: string; tenantId: string; pg: PgDoc; db: Db; roomNo?: string }) {
  const day = today();
  const money = await moneyForTenant(db, pgId, tenantId, pg.rentRules, day);
  const { ledger } = money;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Rent</CardTitle>
        <CardDescription>
          {ledger.due > 0 ? (
            <span className="text-destructive">
              You owe <Money paise={ledger.due} />
              {ledger.overdueSince && (
                <>
                  {" (due since "}
                  <DateText date={ledger.overdueSince} />)
                </>
              )}
            </span>
          ) : (
            "Paid up. Thank you!"
          )}
          {ledger.nextDueDate && !ledger.overdueSince && (
            <>
              {" · next due "}
              <DateText date={ledger.nextDueDate} />
            </>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-5">
        {ledger.due > 0 && pg.upi && <PayWithUpi link={upiLink({ upiId: pg.upi.id, payee: pg.upi.payeeName, amount: ledger.due, note: `Rent${roomNo ? `, Room ${roomNo}` : ""}` })} amount={ledger.due} upiId={pg.upi.id} />}
        {money.payments.filter((p) => !p.voidedAt).length > 0 && (
          <div className="grid gap-2">
            <p className="text-sm font-medium">My receipts</p>
            <ul className="divide-y text-sm" aria-label="My receipts">
              {money.payments
                .filter((p) => !p.voidedAt)
                .slice(0, 12)
                .map((p) => (
                  <li key={p._id.toHexString()} className="flex items-center gap-3 py-2">
                    <DateText date={p.paidOn} className="w-24 text-muted-foreground" />
                    <span className="flex-1">{p.direction === "out" ? "Refund" : "Paid"}</span>
                    <Money paise={p.amount} className="font-medium" />
                    <Link href={`/receipts/${p._id.toHexString()}`} className="text-xs text-primary underline-offset-4 hover:underline">
                      {p.receiptNo}
                    </Link>
                  </li>
                ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
