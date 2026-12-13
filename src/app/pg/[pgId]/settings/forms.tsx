"use client";

import { MoreHorizontalIcon } from "lucide-react";
import { useActionState, useState, useTransition } from "react";
import { toast } from "sonner";
import { UserAvatar } from "@/components/shell/account-menu";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Field } from "@/components/ui/field";
import { FormMessage, type FormState } from "@/components/ui/form-message";
import { Input, NativeSelect } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { useActionForm } from "@/components/ui/use-action-form";
import { updateCutoffsAction } from "../meals/actions";
import { updateRentRulesAction } from "../money/actions";
import type { RentRules } from "@/domain/types";
import { MEALS, MEAL_LABEL, type MealCutoffs } from "@/domain/types";
import {
  deletePgAction,
  inviteAdminAction,
  leavePgAction,
  removeMemberAction,
  revokeInviteAction,
  transferOwnershipAction,
  updateGeneralAction,
} from "./actions";

export function GeneralForm({ pgId, name, address, upiId, payeeName }: { pgId: string; name: string; address?: string; upiId?: string; payeeName?: string }) {
  const { state, pending, formProps } = useActionForm(updateGeneralAction.bind(null, pgId));
  return (
    <form {...formProps} className="grid gap-5" aria-label="General">
      <Field label="PG name" htmlFor="name">
        <Input id="name" name="name" defaultValue={name} required maxLength={80} />
      </Field>
      <Field label="Address" htmlFor="address" hint="Shown on receipts">
        <Input id="address" name="address" defaultValue={address} maxLength={200} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="UPI ID" htmlFor="upiId" hint="Tenants pay straight to it with the QR on their page">
          <Input id="upiId" name="upiId" defaultValue={upiId} placeholder="name@okhdfcbank" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
        </Field>
        <Field label="Name on the UPI account" htmlFor="payeeName">
          <Input id="payeeName" name="payeeName" defaultValue={payeeName} maxLength={80} />
        </Field>
      </div>
      <div className="flex items-center gap-3">
        <SubmitButton pending={pending} pendingText="Saving…">
          Save
        </SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

export function InviteAdminForm({ pgId }: { pgId: string }) {
  const { state, pending, formProps } = useActionForm(inviteAdminAction.bind(null, pgId), { resetOnSuccess: true });
  return (
    <form {...formProps} className="grid gap-3" aria-label="Invite an admin">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <Field label="Invite an admin" htmlFor="invite-email" className="flex-1">
          <Input id="invite-email" name="email" type="email" placeholder="their.name@gmail.com" required autoCapitalize="none" />
        </Field>
        <SubmitButton pending={pending} pendingText="Inviting…">
          Send invite
        </SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

export function MemberRow({ pgId, member, isMe, canRemove }: { pgId: string; member: { userId: string; name: string; email: string; image: string | null; role: string }; isMe: boolean; canRemove: boolean }) {
  const [pending, start] = useTransition();
  return (
    <li className="flex items-center gap-3 py-3">
      <UserAvatar user={member} className="size-9" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">
          {member.name} {isMe && <span className="text-sm font-normal text-muted-foreground">(you)</span>}
        </p>
        <p className="truncate text-sm text-muted-foreground">{member.email}</p>
      </div>
      <Badge variant={member.role === "owner" ? "default" : "secondary"}>{member.role === "owner" ? "Owner" : "Admin"}</Badge>
      {canRemove && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label={`Options for ${member.name}`} disabled={pending}>
              <MoreHorizontalIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" aria-label={`Options for ${member.name}`}>
            <DropdownMenuItem
              variant="destructive"
              onSelect={() =>
                start(async () => {
                  const result = await removeMemberAction(pgId, member.userId);
                  if (result.error) toast.error(result.error);
                  else toast.success(`${member.name} was removed`);
                })
              }
            >
              Remove from this PG
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </li>
  );
}

export function RevokeInviteButton({ pgId, inviteId, email }: { pgId: string; inviteId: string; email: string }) {
  const [pending, start] = useTransition();
  return (
    <Button variant="ghost" size="sm" disabled={pending} aria-label={`Withdraw the invite to ${email}`} onClick={() => start(async () => void (await revokeInviteAction(pgId, inviteId)))}>
      Withdraw
    </Button>
  );
}

/** A dialog confirmed by typing the PG's name (transfer, delete). */
function ConfirmByName({
  title,
  description,
  trigger,
  submit,
  pgName,
  action,
  children,
}: {
  title: string;
  description: string;
  trigger: string;
  submit: string;
  pgName: string;
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  children?: React.ReactNode;
}) {
  // Success is a toast, shown as soon as the server answers: after a transfer, the section holding
  // this dialog is gone (the old owner is now an admin), so it couldn't show a message itself.
  const { state, pending, formProps } = useActionForm(async (previous, formData) => {
    const result = await action(previous, formData);
    if (result.message) toast.success(result.message);
    return result;
  });
  const [typed, setTyped] = useState("");
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="destructive-outline">{trigger}</Button>
      </DialogTrigger>
      <DialogContent>
        <form {...formProps} className="grid gap-5" aria-label={title}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          {children}
          <Field label={`Type ${pgName} to confirm`} htmlFor="confirm">
            <Input id="confirm" name="confirm" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} />
          </Field>
          <FormMessage state={state} />
          <DialogFooter>
            <SubmitButton variant="destructive" pending={pending} disabled={typed.trim() !== pgName}>
              {submit}
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function TransferOwnership({ pgId, pgName, admins }: { pgId: string; pgName: string; admins: { userId: string; name: string }[] }) {
  if (admins.length === 0) return <p className="text-sm text-muted-foreground">Invite an admin first: ownership can only go to an admin of this PG.</p>;
  return (
    <ConfirmByName
      title="Transfer ownership"
      description="The new owner can delete the PG and transfer it again. You'll stay on as an admin."
      trigger="Transfer ownership…"
      submit="Transfer ownership"
      pgName={pgName}
      action={transferOwnershipAction.bind(null, pgId)}
    >
      <Field label="New owner" htmlFor="newOwner">
        <NativeSelect id="newOwner" name="newOwner" required defaultValue="">
          <option value="" disabled>
            Choose an admin
          </option>
          {admins.map((a) => (
            <option key={a.userId} value={a.userId}>
              {a.name}
            </option>
          ))}
        </NativeSelect>
      </Field>
    </ConfirmByName>
  );
}

export function DeletePg({ pgId, pgName }: { pgId: string; pgName: string }) {
  return (
    <ConfirmByName
      title={`Delete ${pgName}?`}
      description="Rooms, tenants, meals, payments and receipts are deleted for everyone. This can't be undone."
      trigger="Delete PG…"
      submit="Delete PG"
      pgName={pgName}
      action={deletePgAction.bind(null, pgId)}
    />
  );
}

export function LeavePg({ pgId, pgName }: { pgId: string; pgName: string }) {
  const [state, action] = useActionState(() => leavePgAction(pgId), {} as FormState);
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="destructive-outline">Leave this PG…</Button>
      </DialogTrigger>
      <DialogContent>
        <form action={action} className="grid gap-5" aria-label="Leave this PG">
          <DialogHeader>
            <DialogTitle>Leave {pgName}?</DialogTitle>
            <DialogDescription>You&apos;ll lose access until an admin invites you again.</DialogDescription>
          </DialogHeader>
          <FormMessage state={state} />
          <DialogFooter>
            <SubmitButton variant="destructive">Leave</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** When each meal's choices close for tenants (§7). Admins can still change meals after. */
export function CutoffsForm({ pgId, cutoffs }: { pgId: string; cutoffs: MealCutoffs }) {
  const { state, pending, formProps } = useActionForm(updateCutoffsAction.bind(null, pgId));
  return (
    <form {...formProps} className="grid gap-4" aria-label="Meal cut-offs">
      {MEALS.map((meal) => (
        <div key={meal} className="grid grid-cols-2 items-start gap-2 sm:grid-cols-[6rem_minmax(0,1fr)_minmax(0,1fr)]">
          <span className="col-span-2 text-sm font-medium sm:col-span-1 sm:self-end sm:pb-2.5">{MEAL_LABEL[meal]}</span>
          <Field label="Closes at" htmlFor={`${meal}-time`}>
            <Input id={`${meal}-time`} name={`${meal}-time`} type="time" required defaultValue={cutoffs[meal].time} />
          </Field>
          <Field label="On" htmlFor={`${meal}-day`}>
            <NativeSelect id={`${meal}-day`} name={`${meal}-day`} defaultValue={String(cutoffs[meal].dayOffset)}>
              <option value="0">the same day</option>
              <option value="-1">the day before</option>
            </NativeSelect>
          </Field>
        </div>
      ))}
      <div className="flex items-center gap-3">
        <SubmitButton pending={pending}>Save cut-offs</SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

/** When rent is due (§6): each tenant's joining date, or one day of the month for everyone. */
export function RentRulesForm({ pgId, rules }: { pgId: string; rules: RentRules }) {
  const { state, pending, formProps } = useActionForm(updateRentRulesAction.bind(null, pgId));
  const [mode, setMode] = useState(rules.mode);
  return (
    <form {...formProps} className="grid gap-5" aria-label="Rent rules">
      <Field label="Rent is due" htmlFor="rent-mode">
        <NativeSelect id="rent-mode" name="mode" value={mode} onChange={(e) => setMode(e.target.value as RentRules["mode"])}>
          <option value="joiningDate">On each tenant&apos;s joining date, every month</option>
          <option value="fixedDay">On the same day of the month for everyone</option>
        </NativeSelect>
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        {mode === "fixedDay" && (
          <Field label="Day of the month" htmlFor="rent-day" hint="1 to 28. A first, shorter month is charged by days.">
            <Input id="rent-day" name="dueDay" type="number" inputMode="numeric" min={1} max={28} defaultValue={rules.dueDay} />
          </Field>
        )}
        <Field label="Grace days" htmlFor="rent-grace" hint="Days after the due date before dues show as overdue">
          <Input id="rent-grace" name="graceDays" type="number" inputMode="numeric" min={0} max={31} defaultValue={rules.graceDays} />
        </Field>
      </div>
      <div className="flex items-center gap-3">
        <SubmitButton pending={pending}>Save rent rules</SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
