import { ArrowLeftIcon, UserXIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { UserAvatar } from "@/components/shell/account-menu";
import { Badge } from "@/components/ui/badge";
import { DateText, EmptyState, FoodPlanNow, Money } from "@/components/ui/blocks";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { addDays, today } from "@/domain/dates";
import { foodPlanOn, latestFoodPlan, nextFoodPlan } from "@/domain/meals";
import { rentOn } from "@/domain/rent";
import { currentStay, StayError } from "@/domain/stay-ops";
import { roomOn } from "@/domain/stays";
import { InvalidIdError } from "@/server/ids";
import { moneyForTenant } from "@/server/repositories/money";
import { staysForPg } from "@/server/repositories/stays";
import { LedgerList } from "@/components/money/ledger-list";
import { VoidButton } from "@/components/money/money-forms";
import { TenantMoneyActions } from "./tenant-money";
import { getTenant } from "@/server/repositories/tenants";
import { staffPage } from "../../staff-page";
import { DeleteTenantButton } from "../forms";
import { roomOptions } from "../room-options";
import { TenantEditForm, TenantStayActions } from "./tenant-forms";

export const metadata: Metadata = { title: "Tenant" };

export default staffPage<{ pgId: string; tenantId: string }>(async ({ db, pgId, pg }, { tenantId }) => {
  const tenant = await getTenant(db, pgId, tenantId).catch((error) => {
    if (error instanceof StayError || error instanceof InvalidIdError) return null;
    throw error;
  });
  if (!tenant) return <EmptyState icon={UserXIcon} heading="h1" title="Tenant not found" description="They may have been removed." action={<Link href={`/pg/${pgId}/tenants`} className="text-sm font-medium text-primary underline">Back to Tenants</Link>} />;

  const day = today();
  const [stays, money] = await Promise.all([staysForPg(db, pgId), moneyForTenant(db, pgId, tenantId, pg.rentRules, day)]);
  const rooms = await roomOptions(db, pgId, stays, day);
  const roomNo = new Map(rooms.map((r) => [r.id, r.roomNo]));
  const theirs = stays.filter((s) => s.tenantId === tenantId).sort((a, b) => b.startDate.localeCompare(a.startDate));
  const active = currentStay(theirs, tenantId, day) ?? theirs.find((s) => s.startDate > day);
  const past = theirs.filter((s) => s !== active);
  const status = active ? "Staying" : past.length ? "Left" : tenant.dismissedAt ? "Dismissed" : "Waiting for a room";
  const activeRoom = active ? roomOn(active, active.startDate > day ? active.startDate : day) : null;

  return (
    <div className="grid gap-6">
      <Link href={`/pg/${pgId}/tenants`} className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeftIcon className="size-4" aria-hidden /> Tenants
      </Link>
      <div className="flex items-center gap-4">
        <UserAvatar user={{ name: tenant.name }} className="size-14 text-base" />
        <div className="grid gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">{tenant.name}</h1>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <Badge variant={active ? "success" : "muted"}>{status}</Badge>
            {tenant.joinedVia === "link" && <Badge variant="outline">Joined by link</Badge>}
            <FoodPlanNow plan={foodPlanOn(tenant, day)} next={nextFoodPlan(tenant, day)} label />
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Stay</CardTitle>
            <CardDescription>{active ? (active.startDate > day ? "Booked ahead" : "Staying now") : "Not staying"}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5">
            {active && (
              <dl className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-muted-foreground">Room</dt>
                  <dd className="text-lg font-semibold">{activeRoom ? roomNo.get(activeRoom) ?? "—" : "—"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Since</dt>
                  <dd className="font-medium">
                    <DateText date={active.startDate} />
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Monthly rent</dt>
                  <dd className="font-medium">
                    <Money paise={rentOn(active.rent, day < active.startDate ? active.startDate : day)} />
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Deposit</dt>
                  <dd className="font-medium">
                    <Money paise={active.deposit} />
                  </dd>
                </div>
              </dl>
            )}
            <TenantStayActions
              pgId={pgId}
              tenantId={tenantId}
              name={tenant.name}
              rooms={rooms}
              today={day}
              rentRules={pg.rentRules}
              stay={
                active
                  ? {
                      id: active.id,
                      roomId: activeRoom ?? undefined,
                      rent: rentOn(active.rent, day < active.startDate ? active.startDate : day),
                      continuousStay: active.continuousStay,
                      leavingOn: active.plannedEndDate ?? undefined,
                      checkOutDefault: active.plannedEndDate ?? (day > active.startDate ? day : addDays(active.startDate, 1)),
                    }
                  : null
              }
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Details</CardTitle>
            <CardDescription className="wrap-anywhere">{tenant.email ? `Signs in as ${tenant.email}` : "No Gmail: they can't sign in yet"}</CardDescription>
          </CardHeader>
          <CardContent>
            <TenantEditForm pgId={pgId} tenantId={tenantId} defaults={{ name: tenant.name, phone: tenant.phone, email: tenant.email, foodPlan: latestFoodPlan(tenant, day) }} />
          </CardContent>
        </Card>
      </div>

      {theirs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Money</CardTitle>
            <CardDescription>
              {money.ledger.due > 0 ? (
                <span className="text-destructive">
                  Owes <Money paise={money.ledger.due} />
                  {money.ledger.overdueSince && (
                    <>
                      {" since "}
                      <DateText date={money.ledger.overdueSince} />
                    </>
                  )}
                </span>
              ) : money.ledger.credit > 0 ? (
                <>
                  Has <Money paise={money.ledger.credit} /> credit
                </>
              ) : (
                "Paid up"
              )}
              {money.ledger.nextDueDate && !money.ledger.overdueSince && (
                <>
                  {" · next due "}
                  <DateText date={money.ledger.nextDueDate} />
                </>
              )}
              {money.ledger.depositHeld > 0 && (
                <>
                  {" · deposit held "}
                  <Money paise={money.ledger.depositHeld} />
                </>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-5">
            {money.settlement && (
              <p className="rounded-lg bg-brand-soft p-3 text-sm">
                Checked out. Releasing the deposit of <Money paise={money.settlement.release} />{" "}
                {money.settlement.refund > 0 ? (
                  <>
                    leaves <Money paise={money.settlement.refund} /> to refund.
                  </>
                ) : money.settlement.owed > 0 ? (
                  <>
                    still leaves <Money paise={money.settlement.owed} /> owed.
                  </>
                ) : (
                  "settles everything."
                )}
              </p>
            )}
            <TenantMoneyActions
              pgId={pgId}
              tenant={{ id: tenantId, name: tenant.name, due: money.ledger.due }}
              today={day}
              canRelease={!!money.settlement}
              refundDue={!money.settlement && active === undefined ? money.ledger.credit : 0}
            />
            <LedgerList ledger={money.ledger} voidButton={(id, kind, label) => <VoidButton pgId={pgId} kind={kind} id={id} label={label} />} />
            {money.payments.length > 0 && (
              <div className="grid gap-1 text-sm">
                <p className="font-medium">Receipts</p>
                <ul className="flex flex-wrap gap-2">
                  {money.payments
                    .filter((p) => !p.voidedAt)
                    .map((p) => (
                      <li key={p._id.toHexString()}>
                        <Link href={`/receipts/${p._id.toHexString()}`} className="rounded-full border px-2.5 py-1 text-xs hover:bg-accent">
                          {p.receiptNo}
                        </Link>
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {past.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Earlier stays</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y text-sm" aria-label="Earlier stays">
              {past.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <span>
                    <DateText date={s.startDate} /> – {s.endDate ? <DateText date={s.endDate} /> : "now"}
                  </span>
                  <span className="text-muted-foreground">Rooms {[...new Set(s.rooms.map((r) => roomNo.get(r.roomId) ?? "?"))].join(", ")}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Deleting is for mistakes and test entries; someone who left is checked out instead. */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed p-4">
        <p className="text-sm text-muted-foreground">Added by mistake, or a test entry? Deleting removes them{theirs.length ? " and their history" : ""}.</p>
        <DeleteTenantButton
          pgId={pgId}
          tenantId={tenantId}
          name={tenant.name}
          goBackAfter
          history={{
            stays: theirs.length,
            stayingIn: active && activeRoom ? roomNo.get(activeRoom) : undefined,
            receipts: money.payments.filter((p) => !p.voidedAt).map((p) => p.receiptNo),
            paidIn: money.payments.filter((p) => !p.voidedAt).reduce((n, p) => n + (p.direction === "in" ? p.amount : -p.amount), 0),
          }}
        />
      </div>
    </div>
  );
}, "manageTenants");
