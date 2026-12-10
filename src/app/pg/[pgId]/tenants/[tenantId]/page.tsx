import { ArrowLeftIcon, UserXIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { UserAvatar } from "@/components/shell/account-menu";
import { Badge } from "@/components/ui/badge";
import { DateText, EmptyState, FoodMark, Money } from "@/components/ui/blocks";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { addDays, today } from "@/domain/dates";
import { foodPlanOn } from "@/domain/meals";
import { rentOn } from "@/domain/rent";
import { currentStay, StayError } from "@/domain/stay-ops";
import { roomOn } from "@/domain/stays";
import { InvalidIdError } from "@/server/ids";
import { staysForPg } from "@/server/repositories/stays";
import { getTenant } from "@/server/repositories/tenants";
import { staffPage } from "../../staff-page";
import { roomOptions } from "../room-options";
import { TenantEditForm, TenantStayActions } from "./tenant-forms";

export const metadata: Metadata = { title: "Tenant" };

export default staffPage<{ pgId: string; tenantId: string }>(async ({ db, pgId }, { tenantId }) => {
  const tenant = await getTenant(db, pgId, tenantId).catch((error) => {
    if (error instanceof StayError || error instanceof InvalidIdError) return null;
    throw error;
  });
  if (!tenant) return <EmptyState icon={UserXIcon} title="Tenant not found" description="They may have been removed." action={<Link href={`/pg/${pgId}/tenants`} className="text-sm font-medium text-primary underline">Back to Tenants</Link>} />;

  const day = today();
  const stays = await staysForPg(db, pgId);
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
            <FoodMark plan={foodPlanOn(tenant, day)} label />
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
              canDismiss={!active && past.length === 0 && !tenant.dismissedAt}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Details</CardTitle>
            <CardDescription>{tenant.email ? `Signs in as ${tenant.email}` : "No Gmail: they can't sign in yet"}</CardDescription>
          </CardHeader>
          <CardContent>
            <TenantEditForm pgId={pgId} tenantId={tenantId} defaults={{ name: tenant.name, phone: tenant.phone, email: tenant.email, foodPlan: foodPlanOn(tenant, day) }} />
          </CardContent>
        </Card>
      </div>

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
    </div>
  );
}, "manageTenants");
