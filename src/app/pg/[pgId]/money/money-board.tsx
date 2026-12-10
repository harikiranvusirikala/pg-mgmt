"use client";

import { AlertTriangleIcon, IndianRupeeIcon, MessageCircleIcon, PlusIcon, ReceiptIcon, WalletIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AddChargeDialog, RecordPaymentDialog, VoidButton, type TenantOption } from "@/components/money/money-forms";
import { Badge } from "@/components/ui/badge";
import { DateText, EmptyState, Money, PageHeader, StatCard } from "@/components/ui/blocks";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { reminderText, whatsappLink } from "@/domain/share";
import { cn } from "@/lib/utils";
import type { DueRow, PaymentRow } from "@/server/repositories/money";

const METHOD_LABEL: Record<string, string> = { cash: "Cash", upi: "UPI", bank: "Bank", other: "Other" };

export function MoneyBoard({ pgId, pgName, upiId, dues, payments, collectedThisMonth, today }: { pgId: string; pgName: string; upiId?: string; dues: DueRow[]; payments: PaymentRow[]; collectedThisMonth: number; today: string }) {
  const [paying, setPaying] = useState<string | null>(null);
  const [charging, setCharging] = useState(false);
  const [month, setMonth] = useState("");
  const [method, setMethod] = useState("");
  const owing = dues.filter((d) => d.due > 0);
  const total = owing.reduce((n, d) => n + d.due, 0);
  const overdue = owing.filter((d) => d.overdue).length;
  const tenants: TenantOption[] = dues.map((d) => ({ id: d.tenantId, name: d.name, roomNo: d.roomNo, due: d.due }));
  const months = [...new Set(payments.map((p) => p.paidOn.slice(0, 7)))];
  const shown = payments.filter((p) => (!month || p.paidOn.startsWith(month)) && (!method || p.method === method));

  return (
    <div className="grid grid-cols-1 gap-6">
      <PageHeader
        title="Money"
        description="Rent is worked out from each stay; record what you receive."
        actions={
          <>
            <Button variant="outline" onClick={() => setCharging(true)}>
              <PlusIcon /> Charge or discount
            </Button>
            <Button onClick={() => setPaying("")}>
              <IndianRupeeIcon /> Record payment
            </Button>
          </>
        }
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="Owed now" icon={WalletIcon} value={<Money paise={total} />} tone={total > 0 ? "destructive" : "default"} detail={`${owing.length} tenant${owing.length === 1 ? "" : "s"}`} />
        <StatCard label="Collected this month" icon={IndianRupeeIcon} value={<Money paise={collectedThisMonth} />} tone="success" />
        <StatCard label="Overdue" icon={AlertTriangleIcon} value={overdue} detail="past the grace days" className="col-span-2 lg:col-span-1" />
      </div>

      <Tabs defaultValue="dues">
        <TabsList>
          <TabsTrigger value="dues">
            Dues {owing.length > 0 && <Badge variant="destructive">{owing.length}</Badge>}
          </TabsTrigger>
          <TabsTrigger value="payments">Payments</TabsTrigger>
        </TabsList>

        <TabsContent value="dues">
          {owing.length === 0 ? (
            <EmptyState icon={WalletIcon} title="Nobody owes anything" description="Dues appear here when rent falls due." />
          ) : (
            <ul className="grid gap-3" aria-label="Dues">
              {owing.map((d) => (
                <li key={d.tenantId}>
                  <Card className="py-4">
                    <CardContent className="flex flex-wrap items-center gap-3">
                      <Link href={`/pg/${pgId}/tenants/${d.tenantId}`} className="min-w-0 flex-1 hover:underline">
                        <p className="truncate font-medium">{d.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {d.roomNo ? `Room ${d.roomNo}` : "Left"}
                          {d.overdueSince && (
                            <>
                              {" · due since "}
                              <DateText date={d.overdueSince} year={false} />
                            </>
                          )}
                        </p>
                      </Link>
                      <span className="text-right">
                        <Money paise={d.due} className="font-semibold text-destructive" />
                        {d.overdue && <span className="block text-xs text-destructive">Overdue</span>}
                      </span>
                      <div className="flex gap-1">
                        {d.phone && (
                          <Button variant="ghost" size="icon-sm" asChild>
                            <a href={whatsappLink(reminderText({ name: d.name, due: d.due, since: d.overdueSince, pgName, upiId }), d.phone)} target="_blank" rel="noopener noreferrer" aria-label={`Remind ${d.name} on WhatsApp (opens in a new tab)`}>
                              <MessageCircleIcon />
                            </a>
                          </Button>
                        )}
                        <Button size="sm" variant="secondary" onClick={() => setPaying(d.tenantId)} aria-label={`Record a payment from ${d.name}`}>
                          Record payment
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="payments" className="grid gap-3">
          <div className="flex flex-wrap gap-2">
            <NativeSelect aria-label="Month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-auto">
              <option value="">All months</option>
              {months.map((m) => (
                <option key={m} value={m}>
                  {new Date(`${m}-01T00:00:00Z`).toLocaleString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" })}
                </option>
              ))}
            </NativeSelect>
            <NativeSelect aria-label="Method" value={method} onChange={(e) => setMethod(e.target.value)} className="w-auto">
              <option value="">All methods</option>
              {Object.entries(METHOD_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </NativeSelect>
          </div>
          {shown.length === 0 ? (
            <EmptyState icon={ReceiptIcon} title="No payments" description="Payments you record appear here, newest first." />
          ) : (
            <Card className="py-2">
              <ul className="divide-y" aria-label="Payments">
                {shown.map((p) => (
                  <li key={p.id} className={cn("flex items-center gap-3 px-4 py-2.5", p.voided && "opacity-60")}>
                    <DateText date={p.paidOn} year={false} className="w-14 shrink-0 text-xs text-muted-foreground" />
                    <span className={cn("min-w-0 flex-1 truncate", p.voided && "line-through")}>
                      {p.tenantName}
                      <span className="text-xs text-muted-foreground">
                        {" · "}
                        {METHOD_LABEL[p.method]}
                        {p.direction === "out" && " · refund"}
                        {p.voided && " · voided"}
                      </span>
                    </span>
                    <Money paise={p.amount} className={cn("font-medium", p.direction === "in" ? "text-success" : "text-foreground")} />
                    <Link href={`/receipts/${p.id}`} className="text-xs text-primary underline-offset-4 hover:underline">
                      {p.receiptNo}
                    </Link>
                    {!p.voided && <VoidButton pgId={pgId} kind="payment" id={p.id} label={`payment ${p.receiptNo}`} />}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {paying !== null && <RecordPaymentDialog key={paying || "any"} pgId={pgId} tenants={tenants} tenantId={paying || undefined} defaultAmount={dues.find((d) => d.tenantId === paying)?.due} today={today} open onOpenChange={(o) => !o && setPaying(null)} />}
      <AddChargeDialog pgId={pgId} tenants={tenants} today={today} open={charging} onOpenChange={setCharging} />
    </div>
  );
}
