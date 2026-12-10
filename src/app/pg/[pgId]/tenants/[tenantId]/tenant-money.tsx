"use client";

import { IndianRupeeIcon, PlusIcon, Undo2Icon } from "lucide-react";
import { useState } from "react";
import { AddChargeDialog, RecordPaymentDialog, ReleaseDepositButton, type TenantOption } from "@/components/money/money-forms";
import { Button } from "@/components/ui/button";

/** The tenant page's money buttons: record a payment, add a charge, and after check-out settle the deposit. */
export function TenantMoneyActions({ pgId, tenant, today, canRelease, refundDue }: { pgId: string; tenant: TenantOption; today: string; canRelease: boolean; refundDue: number }) {
  const [open, setOpen] = useState<"pay" | "charge" | "refund" | null>(null);
  const close = (o: boolean) => !o && setOpen(null);
  return (
    <div className="flex flex-wrap gap-2">
      <Button onClick={() => setOpen("pay")}>
        <IndianRupeeIcon /> Record payment
      </Button>
      <Button variant="outline" onClick={() => setOpen("charge")}>
        <PlusIcon /> Charge or discount
      </Button>
      {canRelease && <ReleaseDepositButton pgId={pgId} tenantId={tenant.id} />}
      {refundDue > 0 && (
        <Button variant="secondary" onClick={() => setOpen("refund")}>
          <Undo2Icon /> Record refund
        </Button>
      )}
      <RecordPaymentDialog pgId={pgId} tenants={[tenant]} tenantId={tenant.id} defaultAmount={tenant.due || undefined} today={today} open={open === "pay"} onOpenChange={close} />
      <RecordPaymentDialog pgId={pgId} tenants={[tenant]} tenantId={tenant.id} direction="out" defaultAmount={refundDue} today={today} open={open === "refund"} onOpenChange={close} />
      <AddChargeDialog pgId={pgId} tenants={[tenant]} tenantId={tenant.id} today={today} open={open === "charge"} onOpenChange={close} />
    </div>
  );
}
