"use client";

import { CopyIcon, LinkIcon, RefreshCwIcon, Trash2Icon } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import { useHydrated } from "@/components/use-hydrated";
import { FoodMark, type FoodPlan } from "@/components/ui/blocks";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { FormMessage, type FormState } from "@/components/ui/form-message";
import { Input, NativeSelect } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox, RadioGroup, RadioGroupItem, Switch } from "@/components/ui/misc";
import { SubmitButton } from "@/components/ui/submit-button";
import { useActionForm } from "@/components/ui/use-action-form";
import { formatMoney, parseRupees, toRupeesInput } from "@/domain/money";
import { firstRentDue } from "@/domain/rent";
import type { RentRules } from "@/domain/types";
import { roomLabel } from "@/domain/stays";
import { addTenantAction, changeRentAction, checkInAction, checkOutAction, continuousStayAction, deleteTenantAction, moveRoomAction, newJoinLinkAction } from "./actions";

export interface RoomOption {
  id: string;
  roomNo: string;
  capacity: number;
  occupied: number;
  defaultRent?: number;
}

/** A dialog holding one form; on success it shows a toast, closes, and calls `onDone`. */
function FormDialog({
  title,
  description,
  open,
  onOpenChange,
  action,
  submit,
  onDone,
  children,
}: {
  title: string;
  description?: ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  submit: string;
  onDone?: (result: FormState) => void;
  children: ReactNode;
}) {
  const { state, pending, formProps } = useActionForm(async (previous, formData) => {
    const result = await action(previous, formData);
    if (!result.error) {
      if (result.message) toast.success(result.message);
      onOpenChange(false);
      onDone?.(result);
    }
    return result;
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form {...formProps} className="grid gap-5" aria-label={title}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            {description && <DialogDescription>{description}</DialogDescription>}
          </DialogHeader>
          {children}
          <FormMessage state={{ error: state.error }} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <SubmitButton pending={pending}>{submit}</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Name, phone, Gmail and food plan: adding a tenant, and editing one. */
export function TenantFields({ defaults, idPrefix = "t" }: { defaults?: { name?: string; phone?: string; email?: string; foodPlan?: FoodPlan }; idPrefix?: string }) {
  return (
    <div className="grid gap-5">
      <Field label="Name" htmlFor={`${idPrefix}-name`}>
        <Input id={`${idPrefix}-name`} name="name" required maxLength={80} defaultValue={defaults?.name} autoComplete="off" />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Phone" htmlFor={`${idPrefix}-phone`} hint="10 digits">
          <Input id={`${idPrefix}-phone`} name="phone" type="tel" inputMode="numeric" defaultValue={defaults?.phone} />
        </Field>
        <Field label="Gmail (optional)" htmlFor={`${idPrefix}-email`} hint="Lets them sign in to see their stay">
          <Input id={`${idPrefix}-email`} name="email" type="email" defaultValue={defaults?.email} autoCapitalize="none" />
        </Field>
      </div>
      <fieldset className="grid gap-3">
        <legend className="mb-2 text-sm font-medium">Food plan</legend>
        <RadioGroup name="foodPlan" defaultValue={defaults?.foodPlan ?? "veg"} className="flex flex-wrap gap-4" aria-label="Food plan">
          {(["veg", "nonVeg", "none"] as const).map((plan) => (
            <Label key={plan} className="min-h-11 font-normal">
              <RadioGroupItem value={plan} />
              <FoodMark plan={plan} label />
            </Label>
          ))}
        </RadioGroup>
      </fieldset>
    </div>
  );
}

export function AddTenantDialog({ pgId, open, onOpenChange }: { pgId: string; open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  return (
    <FormDialog
      title="Add tenant"
      description="For someone who won't use the Join link. Check them in next."
      open={open}
      onOpenChange={onOpenChange}
      action={addTenantAction.bind(null, pgId)}
      submit="Add tenant"
      onDone={(result) => result.id && router.push(`/pg/${pgId}/tenants/${result.id}`)}
    >
      <TenantFields idPrefix="add" />
    </FormDialog>
  );
}

function RoomSelect({ rooms, name = "roomId", label, exclude, onChange }: { rooms: RoomOption[]; name?: string; label: string; exclude?: string; onChange?: (roomId: string) => void }) {
  return (
    <Field label={label} htmlFor={`${name}-select`} hint="Full rooms can't be chosen">
      <NativeSelect id={`${name}-select`} name={name} required defaultValue="" onChange={(e) => onChange?.(e.target.value)}>
        <option value="" disabled>
          Choose a room
        </option>
        {rooms
          .filter((r) => r.id !== exclude)
          .map((r) => (
            <option key={r.id} value={r.id} disabled={r.occupied >= r.capacity}>
              {roomLabel(r, r.occupied)}
            </option>
          ))}
      </NativeSelect>
    </Field>
  );
}

export function CheckInDialog({
  pgId,
  tenantId,
  name,
  rooms,
  today,
  rentRules,
  open,
  onOpenChange,
}: {
  pgId: string;
  tenantId: string;
  name: string;
  rooms: RoomOption[];
  today: string;
  rentRules: RentRules;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [startDate, setStartDate] = useState(today);
  const [rent, setRent] = useState("");
  const [deposit, setDeposit] = useState("");
  const [paidRent, setPaidRent] = useState(false);
  const [paidDeposit, setPaidDeposit] = useState(false);
  const rentPaise = parseRupees(rent) ?? 0;
  const depositPaise = parseRupees(deposit) ?? 0;
  const firstRent = rentPaise > 0 && startDate ? firstRentDue(startDate, rentPaise, rentRules) : 0;
  const total = (paidRent ? firstRent : 0) + (paidDeposit && depositPaise > 0 ? depositPaise : 0);
  return (
    <FormDialog title={`Check in ${name}`} description="Rent and the deposit are added to what they owe, unless you mark them paid now." open={open} onOpenChange={onOpenChange} action={checkInAction.bind(null, pgId, tenantId)} submit="Check in">
      <RoomSelect
        rooms={rooms}
        label="Room"
        onChange={(roomId) => {
          // The room's rent per bed fills in the rent, unless one was typed already.
          const room = rooms.find((r) => r.id === roomId);
          if (room?.defaultRent !== undefined && !rent) setRent(toRupeesInput(room.defaultRent));
        }}
      />
      <div className="grid items-start gap-5 sm:grid-cols-3">
        <Field label="Arrives on" htmlFor="startDate">
          <Input id="startDate" name="startDate" type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </Field>
        {/* No example numbers: greyed-out amounts looked like entered ones. Optional fields say so, as elsewhere. */}
        <Field label="Monthly rent (₹)" htmlFor="rent" hint="From the room, if set">
          <Input id="rent" name="rent" inputMode="decimal" required value={rent} onChange={(e) => setRent(e.target.value)} />
        </Field>
        <Field label="Deposit (₹, optional)" htmlFor="deposit" hint="Leave empty if none">
          <Input id="deposit" name="deposit" inputMode="decimal" value={deposit} onChange={(e) => setDeposit(e.target.value)} />
        </Field>
      </div>
      <fieldset className="grid gap-3 rounded-lg border p-3">
        <legend className="px-1 text-sm font-medium">Paid now</legend>
        <Label htmlFor="paidRent" className="font-normal">
          <Checkbox id="paidRent" name="paidRent" checked={paidRent} onCheckedChange={(v) => setPaidRent(v === true)} />
          First month&apos;s rent{firstRent > 0 && <span className="text-muted-foreground tabular-nums">· {formatMoney(firstRent)}</span>}
        </Label>
        <Label htmlFor="paidDeposit" className="font-normal">
          <Checkbox id="paidDeposit" name="paidDeposit" checked={paidDeposit && depositPaise > 0} disabled={depositPaise <= 0} onCheckedChange={(v) => setPaidDeposit(v === true)} />
          Deposit{depositPaise > 0 && <span className="text-muted-foreground tabular-nums">· {formatMoney(depositPaise)}</span>}
        </Label>
        {total > 0 && (
          <div className="grid gap-3 border-t pt-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
            <Field label="Paid by" htmlFor="paidMethod">
              <NativeSelect id="paidMethod" name="paidMethod" defaultValue="upi">
                <option value="upi">UPI</option>
                <option value="cash">Cash</option>
                <option value="bank">Bank transfer</option>
                <option value="other">Other</option>
              </NativeSelect>
            </Field>
            <p role="status" className="text-sm text-muted-foreground sm:pb-2.5">
              <span className="font-semibold text-foreground tabular-nums">{formatMoney(total)}</span> recorded as paid, with a receipt
            </p>
          </div>
        )}
      </fieldset>
    </FormDialog>
  );
}

export function MoveRoomDialog({ pgId, stayId, currentRoomId, rooms, today, open, onOpenChange }: { pgId: string; stayId: string; currentRoomId?: string; rooms: RoomOption[]; today: string; open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <FormDialog title="Move room" description="Their old bed is free from the move day." open={open} onOpenChange={onOpenChange} action={moveRoomAction.bind(null, pgId, stayId)} submit="Move">
      <RoomSelect rooms={rooms} label="New room" exclude={currentRoomId} />
      <Field label="Moves on" htmlFor="move-date">
        <Input id="move-date" name="date" type="date" required defaultValue={today} />
      </Field>
    </FormDialog>
  );
}

export function ChangeRentDialog({ pgId, stayId, current, today, open, onOpenChange }: { pgId: string; stayId: string; current: number; today: string; open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <FormDialog title="Change rent" description="Applies to rent periods starting on or after the date." open={open} onOpenChange={onOpenChange} action={changeRentAction.bind(null, pgId, stayId)} submit="Change rent">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="New monthly rent (₹)" htmlFor="new-rent">
          <Input id="new-rent" name="rent" inputMode="decimal" required defaultValue={toRupeesInput(current)} />
        </Field>
        <Field label="From" htmlFor="rent-from">
          <Input id="rent-from" name="from" type="date" required defaultValue={today} />
        </Field>
      </div>
    </FormDialog>
  );
}

export function CheckOutDialog({ pgId, stayId, name, defaultDate, open, onOpenChange }: { pgId: string; stayId: string; name: string; defaultDate: string; open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <FormDialog
      title={`Check out ${name}`}
      description="Their bed is free from this day. Dues and the deposit are settled on the Money page."
      open={open}
      onOpenChange={onOpenChange}
      action={checkOutAction.bind(null, pgId, stayId)}
      submit="Check out"
    >
      <Field label="Leaves on" htmlFor="endDate">
        <Input id="endDate" name="endDate" type="date" required defaultValue={defaultDate} />
      </Field>
    </FormDialog>
  );
}

/** Continuous stay (the old app's switch): off shows the planned leaving day, editable. */
export function ContinuousStaySwitch({ action, on, leavingOn }: { action: (on: boolean, planned?: string) => Promise<FormState>; on: boolean; leavingOn?: string }) {
  const [pending, start] = useTransition();
  const run = (next: boolean, planned?: string) =>
    start(async () => {
      const result = await action(next, planned);
      if (result.error) toast.error(result.error);
      else if (result.message) toast.success(result.message);
    });
  return (
    <div className="grid gap-3">
      <Label className="font-normal">
        <Switch checked={on} disabled={pending} onCheckedChange={(next) => run(next)} aria-label="Continuous stay" />
        Continuous stay
      </Label>
      {!on && leavingOn && (
        <div className="flex items-end gap-2">
          <Field label="Leaving on" htmlFor="leaving-on" className="flex-1">
            <Input id="leaving-on" type="date" defaultValue={leavingOn} disabled={pending} onBlur={(e) => e.target.value && e.target.value !== leavingOn && run(false, e.target.value)} />
          </Field>
        </div>
      )}
    </div>
  );
}

export function ContinuousStayForStay({ pgId, stayId, on, leavingOn }: { pgId: string; stayId: string; on: boolean; leavingOn?: string }) {
  return <ContinuousStaySwitch action={(next, planned) => continuousStayAction(pgId, stayId, next, planned)} on={on} leavingOn={leavingOn} />;
}

/** What deleting a tenant takes with it, listed in the confirmation. */
export interface TenantHistory {
  stays: number;
  /** Their room, if they're staying now: that bed becomes free. */
  stayingIn?: string;
  receipts: string[];
  paidIn: number;
}

/**
 * Delete a tenant (owner request, 2026-12-10), after a confirmation that says exactly what goes: their
 * stays, payments with receipt numbers, charges, meal skips. On their own page, it goes back to Tenants.
 */
export function DeleteTenantButton({
  pgId,
  tenantId,
  name,
  history,
  goBackAfter = false,
  compact = false,
}: {
  pgId: string;
  tenantId: string;
  name: string;
  history?: TenantHistory;
  goBackAfter?: boolean;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  const stayed = !!history && history.stays > 0;
  function remove() {
    start(async () => {
      const result = await deleteTenantAction(pgId, tenantId);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message ?? "Deleted.");
      setOpen(false);
      if (goBackAfter) router.replace(`/pg/${pgId}/tenants`);
    });
  }
  return (
    <>
      <Button variant={compact ? "ghost" : "destructive-outline"} size="sm" onClick={() => setOpen(true)} aria-label={compact ? `Delete ${name}` : undefined}>
        {compact ? "Delete" : <><Trash2Icon /> Delete tenant</>}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {name}?</DialogTitle>
            <DialogDescription>{stayed ? "Everything about them goes, as if they were never here. This can't be undone." : "They never stayed here, so only their details go."}</DialogDescription>
          </DialogHeader>
          {stayed && history && (
            <ul className="grid gap-2 rounded-lg bg-destructive/5 p-3 text-sm" aria-label="What is deleted">
              <li>
                {history.stays} stay{history.stays === 1 ? "" : "s"}
                {history.stayingIn && <>, including now in room {history.stayingIn}: that bed becomes free</>}
              </li>
              {history.receipts.length > 0 && (
                <li>
                  {history.receipts.length} payment{history.receipts.length === 1 ? "" : "s"} ({formatMoney(history.paidIn)}), receipts {history.receipts.join(", ")}. Those receipt numbers aren&apos;t reused.
                </li>
              )}
              <li>Their rent, deposit and charges, and their meal skips</li>
              <li className="text-muted-foreground">Dues, collections, meal counts and reports change to match</li>
            </ul>
          )}
          {stayed && <p className="text-sm text-muted-foreground">Someone who simply left doesn&apos;t need deleting: checked out, they move to Past and keep their receipts.</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" disabled={pending} onClick={remove}>
              {pending ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** The PG's Join link (F5): copy, share on WhatsApp, a QR for the notice board, or make a new one. */
export function JoinLinkCard({ pgId, pgName, token }: { pgId: string; pgName: string; token?: string }) {
  const [pending, start] = useTransition();
  const hydrated = useHydrated();
  const [qr, setQr] = useState("");
  const url = token && hydrated ? `${window.location.origin}/join/${token}` : "";
  useEffect(() => {
    if (!url) return;
    let live = true;
    import("qrcode").then((QR) => QR.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M" })).then((svg) => live && setQr(svg));
    return () => {
      live = false;
    };
  }, [url]);
  const make = () =>
    start(async () => {
      const result = await newJoinLinkAction(pgId);
      if (result.error) toast.error(result.error);
      else toast.success(result.message ?? "Link made.");
    });
  const share = `https://wa.me/?text=${encodeURIComponent(`Join ${pgName} on PG Manager: ${url}`)}`;
  return (
    <Card aria-labelledby="join-link">
      <CardHeader>
        <CardTitle id="join-link" className="flex items-center gap-2">
          <LinkIcon className="size-4 text-primary" aria-hidden /> Join link
        </CardTitle>
        <CardDescription>New tenants open it, sign in with Google and wait for a room. You check them in.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {!token ? (
          <Button onClick={make} disabled={pending} className="justify-self-start">
            Make a Join link
          </Button>
        ) : (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            {qr && <div aria-label="QR code for the Join link" role="img" className="size-36 shrink-0 rounded-lg bg-white p-1.5 [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: qr }} />}
            <div className="grid min-w-0 flex-1 gap-3">
              <Input readOnly value={url} aria-label="Join link" onFocus={(e) => e.target.select()} className="font-mono text-xs" />
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" onClick={() => navigator.clipboard.writeText(url).then(() => toast.success("Join link copied"))}>
                  <CopyIcon /> Copy link
                </Button>
                <Button variant="secondary" size="sm" asChild>
                  <a href={share} target="_blank" rel="noopener noreferrer" aria-label="Share on WhatsApp (opens in a new tab)">
                    <WhatsAppIcon /> Share on WhatsApp
                  </a>
                </Button>
                <Button variant="ghost" size="sm" onClick={make} disabled={pending}>
                  <RefreshCwIcon /> Make a new link
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">A new link stops the old one working, e.g. if it was shared too widely.</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
