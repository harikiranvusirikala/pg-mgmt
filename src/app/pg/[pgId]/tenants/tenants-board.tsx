"use client";

import { PlusIcon, SearchIcon, UsersIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { UserAvatar } from "@/components/shell/account-menu";
import { useHash } from "@/components/use-hash";
import { Badge } from "@/components/ui/badge";
import { DateText, EmptyState, FoodPlanNow, Money, PageHeader } from "@/components/ui/blocks";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { TenantRow, TenantStatus } from "@/server/repositories/tenants";
import { AddTenantDialog, CheckInDialog, DeleteTenantButton, JoinLinkCard, type RoomOption } from "./forms";
import type { RentRules } from "@/domain/types";

const TABS: { value: TenantStatus; label: string; empty: string }[] = [
  { value: "current", label: "Current", empty: "Nobody is staying yet. Check in someone from Waiting, or add a tenant." },
  { value: "waiting", label: "Waiting", empty: "Nobody is waiting. Share the Join link with new tenants." },
  { value: "past", label: "Past", empty: "Tenants who have left appear here." },
];

type Row = TenantRow & { due: number; nextDueDate?: string };

export function TenantsBoard({ pgId, pgName, joinToken, tenants, rooms, today, rentRules }: { pgId: string; pgName: string; joinToken?: string; tenants: Row[]; rooms: RoomOption[]; today: string; rentRules: RentRules }) {
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const [checkingIn, setCheckingIn] = useState<Row | null>(null);
  const count = (status: TenantStatus) => tenants.filter((t) => t.status === status).length;
  const match = (t: Row) => {
    const q = query.trim().toLowerCase();
    return !q || t.name.toLowerCase().includes(q) || (t.roomNo ?? "").toLowerCase().includes(q) || (t.phone ?? "").includes(q);
  };
  const href = (t: Row) => `/pg/${pgId}/tenants/${t.id}`;
  // The tab: the one picked, else the one in the address (Today's "Waiting for a room" opens #waiting).
  const [picked, setPicked] = useState<TenantStatus | null>(null);
  const hash = useHash();
  const tab = picked ?? TABS.find((t) => t.value === hash)?.value ?? (count("waiting") > 0 && count("current") === 0 ? "waiting" : "current");

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Tenants"
        description={`${count("current")} staying · ${count("waiting")} waiting for a room`}
        // On phones, Add tenant sits beside the tabs instead, saving a row (owner request, 2026-12-13).
        actionsClassName="max-sm:hidden"
        actions={
          <Button onClick={() => setAdding(true)}>
            <PlusIcon /> Add tenant
          </Button>
        }
      />
      <Tabs value={tab} onValueChange={(v) => setPicked(v as TenantStatus)}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center justify-between gap-2">
            <TabsList>
              {TABS.map((tab) => (
                <TabsTrigger key={tab.value} value={tab.value}>
                  {tab.label}
                  {tab.value === "waiting" && count("waiting") > 0 && <Badge variant="warning">{count("waiting")}</Badge>}
                </TabsTrigger>
              ))}
            </TabsList>
            {/* Narrow phones (under 400 px) show "Add"; the button is still named "Add tenant". */}
            <Button className="shrink-0 px-3 sm:hidden" onClick={() => setAdding(true)}>
              <PlusIcon /> Add<span className="max-[399px]:sr-only"> tenant</span>
            </Button>
          </div>
          <div className="relative sm:w-72">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input type="search" placeholder="Search name, room or phone" aria-label="Search name, room or phone" className="pl-9" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
        </div>
        {TABS.map((tab) => {
          const rows = tenants.filter((t) => t.status === tab.value && match(t));
          return (
            <TabsContent key={tab.value} value={tab.value}>
              {rows.length === 0 ? (
                <EmptyState icon={query ? SearchIcon : UsersIcon} title={query ? "No tenants match" : `No ${tab.label.toLowerCase()} tenants`} description={query ? "Try another name, room or phone." : tab.empty} />
              ) : (
                <>
                  <Card className="hidden py-2 md:flex">
                    <Table>
                      <TableHeader>
                        <TableRow className="hover:bg-transparent">
                          <TableHead className="pl-5">Name</TableHead>
                          <TableHead>Room</TableHead>
                          <TableHead>Food</TableHead>
                          <TableHead>Phone</TableHead>
                          <TableHead>{tab.value === "current" ? "Next due" : ""}</TableHead>
                          <TableHead className="pr-5 text-right">{tab.value === "waiting" ? "" : "Dues"}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {rows.map((t) => (
                          <TableRow key={t.id}>
                            <TableCell className="pl-5">
                              <Link href={href(t)} className="flex items-center gap-3 font-medium hover:underline">
                                <UserAvatar user={{ name: t.name }} className="size-8" />
                                <span>
                                  {t.name}
                                  {t.leavingOn && (
                                    <span className="block text-xs font-normal text-muted-foreground">
                                      Leaving <DateText date={t.leavingOn} year={false} />
                                    </span>
                                  )}
                                </span>
                              </Link>
                            </TableCell>
                            <TableCell>{t.roomNo ?? <span className="text-muted-foreground">—</span>}</TableCell>
                            <TableCell>
                              <FoodPlanNow plan={t.foodPlan} next={t.nextFoodPlan} label />
                            </TableCell>
                            <TableCell className="tabular-nums">{t.phone ?? "—"}</TableCell>
                            <TableCell>{t.status === "current" && t.nextDueDate && <DateText date={t.nextDueDate} year={false} />}</TableCell>
                            <TableCell className="pr-5 text-right">
                              {t.status !== "waiting" && (t.due > 0 ? <Money paise={t.due} className="font-semibold text-destructive" /> : <Badge variant="muted">Paid up</Badge>)}
                              {t.status === "waiting" && (
                                <div className="flex justify-end gap-1">
                                  <DeleteTenantButton pgId={pgId} tenantId={t.id} name={t.name} compact />
                                  <Button size="sm" variant="secondary" onClick={() => setCheckingIn(t)} aria-label={`Check in ${t.name}`}>
                                    Check in
                                  </Button>
                                </div>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </Card>
                  <ul className="grid gap-3 md:hidden">
                    {rows.map((t) => (
                      <li key={t.id}>
                        <Card className="gap-3 py-4">
                          <CardContent className="flex items-center gap-3">
                            <Link href={href(t)} className="flex min-w-0 flex-1 items-center gap-3">
                              <UserAvatar user={{ name: t.name }} className="size-10" />
                              <span className="min-w-0">
                                <span className="block truncate font-medium">{t.name}</span>
                                <span className="flex items-center gap-2 text-sm text-muted-foreground">
                                  {t.roomNo ? `Room ${t.roomNo}` : t.status === "waiting" ? "Waiting for a room" : "Left"} · <FoodPlanNow plan={t.foodPlan} next={t.nextFoodPlan} />
                                </span>
                                {t.leavingOn && (
                                  <span className="block text-xs text-muted-foreground">
                                    Leaving <DateText date={t.leavingOn} year={false} />
                                  </span>
                                )}
                              </span>
                            </Link>
                            {t.status === "waiting" ? (
                              <Button size="sm" variant="secondary" onClick={() => setCheckingIn(t)} aria-label={`Check in ${t.name}`}>
                                Check in
                              </Button>
                            ) : t.due > 0 ? (
                              <Money paise={t.due} className="font-semibold text-destructive" />
                            ) : (
                              <Badge variant="muted">Paid up</Badge>
                            )}
                          </CardContent>
                        </Card>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </TabsContent>
          );
        })}
      </Tabs>

      <JoinLinkCard pgId={pgId} pgName={pgName} token={joinToken} />
      <AddTenantDialog pgId={pgId} open={adding} onOpenChange={setAdding} />
      {checkingIn && (
        <CheckInDialog key={checkingIn.id} pgId={pgId} tenantId={checkingIn.id} name={checkingIn.name} rooms={rooms} today={today} rentRules={rentRules} open onOpenChange={(open) => !open && setCheckingIn(null)} />
      )}
    </div>
  );
}
