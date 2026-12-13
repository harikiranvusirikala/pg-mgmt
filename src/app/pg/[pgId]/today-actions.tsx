"use client";

import { IndianRupeeIcon, PlusIcon } from "lucide-react";
import { useState } from "react";
import { RecordPaymentDialog, type TenantOption } from "@/components/money/money-forms";
import { Button } from "@/components/ui/button";
import { AddTenantDialog } from "./tenants/forms";

/** Today's two everyday actions, the same dialogs as on Tenants and Money (owner request, 2026-12-13). */
export function TodayActions({ pgId, tenants, today }: { pgId: string; tenants: TenantOption[]; today: string }) {
  const [adding, setAdding] = useState(false);
  const [paying, setPaying] = useState(false);
  return (
    <>
      <Button variant="outline" onClick={() => setAdding(true)}>
        <PlusIcon /> Add tenant
      </Button>
      <Button onClick={() => setPaying(true)}>
        <IndianRupeeIcon /> Record payment
      </Button>
      <AddTenantDialog pgId={pgId} open={adding} onOpenChange={setAdding} />
      {paying && <RecordPaymentDialog pgId={pgId} tenants={tenants} today={today} open onOpenChange={(open) => !open && setPaying(false)} />}
    </>
  );
}
