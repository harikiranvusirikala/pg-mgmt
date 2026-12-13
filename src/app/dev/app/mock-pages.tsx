"use client";

import {
  BedDoubleIcon,
  CalendarClockIcon,
  ConstructionIcon,
  DoorOpenIcon,
  IndianRupeeIcon,
  PlusIcon,
  SearchIcon,
  UserPlusIcon,
  UtensilsIcon,
} from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { UserAvatar } from "@/components/shell/account-menu";
import { Badge } from "@/components/ui/badge";
import { DateText, EmptyState, FoodMark, Money, PageHeader, StatCard } from "@/components/ui/blocks";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MOCK_MEALS, MOCK_ROOMS, MOCK_TENANTS, MOCK_TODAY, type MockTenant } from "../mock";

const current = MOCK_TENANTS.filter((t) => t.status === "current");
const waiting = MOCK_TENANTS.filter((t) => t.status === "waiting");
const withDues = current.filter((t) => t.duesPaise > 0).sort((a, b) => (a.overdueSince ?? "").localeCompare(b.overdueSince ?? ""));
const leaving = current.filter((t) => t.leavingOn).sort((a, b) => a.leavingOn!.localeCompare(b.leavingOn!));
const beds = MOCK_ROOMS.reduce((n, r) => n + r.capacity, 0);
const filled = MOCK_ROOMS.reduce((n, r) => n + r.occupied, 0);
const totalDues = withDues.reduce((n, t) => n + t.duesPaise, 0);

export function TodayMock() {
  const dinner = MOCK_MEALS[2];
  return (
    <div className="grid gap-6">
      <PageHeader
        title="Today"
        description={<DateText date={MOCK_TODAY} weekday />}
        actions={
          <>
            <Button variant="outline" onClick={() => toast("This is the design gallery", { description: "Check-in arrives in step 6." })}>
              <UserPlusIcon /> Check in
            </Button>
            <Button onClick={() => toast.success("Payment recorded", { description: "₹8,500 from Sai Teja Reddy · Receipt SSR-2026-0042", action: { label: "Undo", onClick: () => {} } })}>
              <IndianRupeeIcon /> Record payment
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Beds filled" icon={BedDoubleIcon} value={`${filled} / ${beds}`} detail={`${beds - filled} vacant`} />
        <StatCard label="Dinner tonight" icon={UtensilsIcon} value={dinner.veg + dinner.nonVeg} detail={`${dinner.veg} veg · ${dinner.nonVeg} non-veg`} />
        <StatCard label="Dues" icon={IndianRupeeIcon} tone="destructive" value={<Money paise={totalDues} />} detail={`${withDues.length} tenants`} />
        <StatCard label="Waiting for a room" icon={DoorOpenIcon} value={waiting.length} detail="joined by link" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Dues</CardTitle>
            <CardDescription>Oldest first</CardDescription>
            <CardAction>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/dev/app/money">See all</Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="grid divide-y">
            {withDues.map((t) => (
              <div key={t.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <UserAvatar user={{ name: t.name }} className="size-9" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{t.name}</p>
                  <p className="text-xs text-muted-foreground">
                    Room {t.room} · overdue since <DateText date={t.overdueSince!} year={false} />
                  </p>
                </div>
                <Money paise={t.duesPaise} className="font-semibold text-destructive" />
                <Button variant="ghost" size="icon-sm" aria-label={`Remind ${t.name} on WhatsApp`}>
                  <WhatsAppIcon />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Meals today</CardTitle>
            <CardDescription>The cook sees these on the Kitchen link</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            {MOCK_MEALS.map((m) => (
              <div key={m.meal} className="flex items-center gap-3 rounded-lg bg-muted/60 px-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{m.meal}</p>
                  <p className="text-xs text-muted-foreground">{m.final ? "Final" : `Can change until ${m.closes}`}</p>
                </div>
                <FoodMark plan="veg" className="tabular-nums" />
                <span className="w-6 text-right tabular-nums">{m.veg}</span>
                <FoodMark plan="nonVeg" />
                <span className="w-6 text-right tabular-nums">{m.nonVeg}</span>
                <span className="w-8 text-right text-lg font-semibold tabular-nums">{m.veg + m.nonVeg}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Leaving soon</CardTitle>
            <CardDescription>Continuous stay turned off</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            {leaving.map((t) => (
              <div key={t.id} className="flex items-center gap-3">
                <CalendarClockIcon className="size-4 text-muted-foreground" aria-hidden />
                <span className="flex-1 truncate">
                  {t.name} <span className="text-muted-foreground">· Room {t.room}</span>
                </span>
                <DateText date={t.leavingOn!} year={false} className="text-sm font-medium" />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Waiting for a room</CardTitle>
            <CardDescription>Joined with the PG&apos;s Join link</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            {waiting.map((t) => (
              <div key={t.id} className="flex items-center gap-3">
                <UserAvatar user={{ name: t.name }} className="size-8" />
                <span className="flex-1 truncate">{t.name}</span>
                <FoodMark plan={t.food} />
                <Button size="sm" variant="secondary">
                  Check in
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function TenantsMock() {
  const [query, setQuery] = useState("");
  const match = (t: MockTenant) => {
    const q = query.trim().toLowerCase();
    return !q || t.name.toLowerCase().includes(q) || (t.room ?? "").includes(q);
  };
  const lists = { current, waiting, past: MOCK_TENANTS.filter((t) => t.status === "past") };

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Tenants"
        description={`${current.length} staying · ${waiting.length} waiting for a room`}
        actions={
          <Button>
            <PlusIcon /> Add tenant
          </Button>
        }
      />
      <Tabs defaultValue="current">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <TabsList>
            <TabsTrigger value="current">Current</TabsTrigger>
            <TabsTrigger value="waiting">
              Waiting <Badge variant="warning">{waiting.length}</Badge>
            </TabsTrigger>
            <TabsTrigger value="past">Past</TabsTrigger>
          </TabsList>
          <div className="relative sm:w-72">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input type="search" placeholder="Search name or room" aria-label="Search name or room" className="pl-9" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
        </div>
        {(Object.keys(lists) as (keyof typeof lists)[]).map((key) => {
          const rows = lists[key].filter(match);
          return (
            <TabsContent key={key} value={key}>
              {rows.length === 0 ? (
                <EmptyState icon={SearchIcon} title="No tenants match" description="Try another name or room number." />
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
                          <TableHead>Next due</TableHead>
                          <TableHead className="pr-5 text-right">Dues</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {rows.map((t) => (
                          <TableRow key={t.id}>
                            <TableCell className="pl-5">
                              <div className="flex items-center gap-3">
                                <UserAvatar user={{ name: t.name }} className="size-8" />
                                <div>
                                  <p className="font-medium">{t.name}</p>
                                  {!t.continuousStay && t.leavingOn && (
                                    <p className="text-xs text-muted-foreground">
                                      Leaving <DateText date={t.leavingOn} year={false} />
                                    </p>
                                  )}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>{t.room ?? <span className="text-muted-foreground">—</span>}</TableCell>
                            <TableCell>
                              <FoodMark plan={t.food} label />
                            </TableCell>
                            <TableCell className="tabular-nums">{t.phone}</TableCell>
                            <TableCell>{t.nextDue ? <DateText date={t.nextDue} year={false} /> : "—"}</TableCell>
                            <TableCell className="pr-5 text-right">
                              {t.duesPaise > 0 ? <Money paise={t.duesPaise} className="font-semibold text-destructive" /> : <Badge variant="muted">Paid up</Badge>}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </Card>
                  <div className="grid gap-3 md:hidden">
                    {rows.map((t) => (
                      <Card key={t.id} className="gap-3 py-4">
                        <CardContent className="flex items-center gap-3">
                          <UserAvatar user={{ name: t.name }} className="size-10" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium">{t.name}</p>
                            <p className="flex items-center gap-2 text-sm text-muted-foreground">
                              {t.room ? `Room ${t.room}` : "No room yet"} · <FoodMark plan={t.food} />
                            </p>
                          </div>
                          {t.duesPaise > 0 ? <Money paise={t.duesPaise} className="font-semibold text-destructive" /> : <Badge variant="muted">Paid up</Badge>}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </>
              )}
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
}

export function ComingSoon({ page }: { page: string }) {
  return (
    <div className="grid gap-6">
      <PageHeader title={page} />
      <EmptyState icon={ConstructionIcon} title={`${page} is built in a later step`} description="This is the design gallery: only Today and Tenants are mocked up." />
    </div>
  );
}
