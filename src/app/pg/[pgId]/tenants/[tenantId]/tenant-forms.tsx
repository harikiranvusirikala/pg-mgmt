"use client";

import { ArrowRightLeftIcon, IndianRupeeIcon, LogOutIcon, UserCheckIcon } from "lucide-react";
import { useState } from "react";
import type { FoodPlan } from "@/components/ui/blocks";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { useActionForm } from "@/components/ui/use-action-form";
import { updateTenantAction } from "../actions";
import { ChangeRentDialog, CheckInDialog, CheckOutDialog, ContinuousStayForStay, DismissButton, MoveRoomDialog, TenantFields, type RoomOption } from "../forms";
import type { RentRules } from "@/domain/types";

export function TenantEditForm({ pgId, tenantId, defaults }: { pgId: string; tenantId: string; defaults: { name: string; phone?: string; email?: string; foodPlan: FoodPlan } }) {
  const { state, pending, formProps } = useActionForm(updateTenantAction.bind(null, pgId, tenantId));
  return (
    <form {...formProps} className="grid gap-5" aria-label="Tenant details">
      <TenantFields defaults={defaults} idPrefix="edit" />
      <p className="text-xs text-muted-foreground">A food-plan change applies from the first breakfast still open.</p>
      <div className="flex items-center gap-3">
        <SubmitButton pending={pending}>Save details</SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

type Dialog = "checkIn" | "move" | "rent" | "checkOut" | null;

export function TenantStayActions({
  pgId,
  tenantId,
  name,
  rooms,
  today,
  rentRules,
  stay,
  canDismiss,
}: {
  pgId: string;
  tenantId: string;
  name: string;
  rooms: RoomOption[];
  today: string;
  rentRules: RentRules;
  stay: { id: string; roomId?: string; rent: number; continuousStay: boolean; leavingOn?: string; checkOutDefault: string } | null;
  canDismiss: boolean;
}) {
  const [open, setOpen] = useState<Dialog>(null);
  const close = (o: boolean) => !o && setOpen(null);
  if (!stay) {
    return (
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setOpen("checkIn")}>
          <UserCheckIcon /> Check in
        </Button>
        {canDismiss && <DismissButton pgId={pgId} tenantId={tenantId} name={name} />}
        <CheckInDialog pgId={pgId} tenantId={tenantId} name={name} rooms={rooms} today={today} rentRules={rentRules} open={open === "checkIn"} onOpenChange={close} />
      </div>
    );
  }
  return (
    <div className="grid gap-5">
      <ContinuousStayForStay pgId={pgId} stayId={stay.id} on={stay.continuousStay} leavingOn={stay.leavingOn} />
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => setOpen("move")}>
          <ArrowRightLeftIcon /> Move room
        </Button>
        <Button variant="secondary" onClick={() => setOpen("rent")}>
          <IndianRupeeIcon /> Change rent
        </Button>
        <Button variant="destructive-outline" onClick={() => setOpen("checkOut")}>
          <LogOutIcon /> Check out
        </Button>
      </div>
      <MoveRoomDialog pgId={pgId} stayId={stay.id} currentRoomId={stay.roomId} rooms={rooms} today={today} open={open === "move"} onOpenChange={close} />
      <ChangeRentDialog pgId={pgId} stayId={stay.id} current={stay.rent} today={today} open={open === "rent"} onOpenChange={close} />
      <CheckOutDialog pgId={pgId} stayId={stay.id} name={name} defaultDate={stay.checkOutDefault} open={open === "checkOut"} onOpenChange={close} />
    </div>
  );
}
