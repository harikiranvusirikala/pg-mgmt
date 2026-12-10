"use client";

import { PlusIcon } from "lucide-react";
import { useActionState, useState } from "react";
import { useActionForm } from "@/components/ui/use-action-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { FormMessage, type FormState } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { acceptInviteAction, createPgAction, declineInviteAction } from "./actions";

/** "Create a PG" (F2): a name, and optionally an address. Opens by itself with ?create=1. */
export function CreatePgDialog({ defaultOpen = false, trigger }: { defaultOpen?: boolean; trigger?: "card" | "button" }) {
  const [open, setOpen] = useState(defaultOpen);
  const { state, pending, formProps } = useActionForm(createPgAction);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger === "card" ? (
          <button
            type="button"
            className="flex min-h-32 flex-col items-center justify-center gap-2 rounded-xl border border-dashed text-sm font-medium text-muted-foreground outline-none hover:border-primary hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <PlusIcon className="size-5" aria-hidden />
            Create a PG
          </button>
        ) : (
          <Button>
            <PlusIcon /> Create a PG
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <form {...formProps} className="grid gap-5" aria-label="Create a PG">
          <DialogHeader>
            <DialogTitle>Create a PG</DialogTitle>
            <DialogDescription>You&apos;ll be its owner. You can invite admins and add rooms next.</DialogDescription>
          </DialogHeader>
          <Field label="PG name" htmlFor="pg-name">
            <Input id="pg-name" name="name" required maxLength={80} placeholder="Sri Sai Residency" autoComplete="off" />
          </Field>
          <Field label="Address (optional)" htmlFor="pg-address" hint="Shown on receipts">
            <Input id="pg-address" name="address" maxLength={200} placeholder="Ameerpet, Hyderabad" />
          </Field>
          <FormMessage state={state} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <SubmitButton pending={pending} pendingText="Creating…">
              Create PG
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Accept or decline an admin invite. */
export function InviteActions({ inviteId, pgName }: { inviteId: string; pgName: string }) {
  const [state, accept] = useActionState(() => acceptInviteAction(inviteId), {} as FormState);
  return (
    <div className="grid gap-2">
      <div className="flex gap-2">
        <form action={accept}>
          <SubmitButton size="sm" aria-label={`Accept the invite to ${pgName}`}>
            Accept
          </SubmitButton>
        </form>
        <form action={() => declineInviteAction(inviteId)}>
          <SubmitButton size="sm" variant="outline" aria-label={`Decline the invite to ${pgName}`}>
            Decline
          </SubmitButton>
        </form>
      </div>
      <FormMessage state={state} />
    </div>
  );
}
