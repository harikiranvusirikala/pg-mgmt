"use client";

import { BanIcon, CopyIcon, DownloadIcon, SmartphoneIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { isAppleMobile } from "@/lib/device";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { FormMessage, type FormState } from "@/components/ui/form-message";
import { Input, NativeSelect } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { useActionForm } from "@/components/ui/use-action-form";
import { formatMoney, toRupeesInput } from "@/domain/money";
import { UPI_APPS, upiAppLimitBelow, upiAppLink, upiIntentLink } from "@/domain/share";
import { UpiAppLogo } from "./upi-app-logos";
import { UpiLogo } from "./upi-logo";
import { addChargeAction, recordPaymentAction, releaseDepositAction, voidAction } from "@/app/pg/[pgId]/money/actions";

export interface TenantOption {
  id: string;
  name: string;
  roomNo?: string;
  due: number;
}

function TenantSelect({ tenants, value, onChange }: { tenants: TenantOption[]; value: string; onChange: (id: string) => void }) {
  return (
    <Field label="Tenant" htmlFor="money-tenant">
      <NativeSelect id="money-tenant" name="tenantId" required value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="" disabled>
          Choose a tenant
        </option>
        {tenants.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name}
            {t.roomNo ? ` · Room ${t.roomNo}` : ""}
            {t.due > 0 ? ` · owes ${formatMoney(t.due)}` : ""}
          </option>
        ))}
      </NativeSelect>
    </Field>
  );
}

function MoneyDialog({ title, description, open, onOpenChange, action, submit, onDone, children }: { title: string; description?: ReactNode; open: boolean; onOpenChange: (open: boolean) => void; action: (s: FormState, f: FormData) => Promise<FormState>; submit: string; onDone?: (r: FormState) => void; children: ReactNode }) {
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

/** Record a payment (F9), or a refund with `direction="out"`. The amount defaults to what they owe. */
export function RecordPaymentDialog({ pgId, tenants, tenantId: fixed, direction = "in", defaultAmount, today, open, onOpenChange, openReceipt = true }: { pgId: string; tenants: TenantOption[]; tenantId?: string; direction?: "in" | "out"; defaultAmount?: number; today: string; open: boolean; onOpenChange: (o: boolean) => void; openReceipt?: boolean }) {
  const router = useRouter();
  const [tenantId, setTenantId] = useState(fixed ?? "");
  const [amount, setAmount] = useState(defaultAmount ? toRupeesInput(defaultAmount) : "");
  const pick = (id: string) => {
    setTenantId(id);
    const due = tenants.find((t) => t.id === id)?.due ?? 0;
    if (due > 0) setAmount(toRupeesInput(due));
  };
  const refund = direction === "out";
  return (
    <MoneyDialog
      title={refund ? "Record a refund" : "Record a payment"}
      description={refund ? "Money you paid back to them, such as their deposit." : "A receipt number is issued when you save."}
      open={open}
      onOpenChange={onOpenChange}
      action={recordPaymentAction.bind(null, pgId)}
      submit={refund ? "Save refund" : "Save payment"}
      onDone={(r) => openReceipt && r.id && router.push(`/receipts/${r.id}`)}
    >
      <input type="hidden" name="direction" value={direction} />
      {fixed ? <input type="hidden" name="tenantId" value={fixed} /> : <TenantSelect tenants={tenants} value={tenantId} onChange={pick} />}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Amount (₹)" htmlFor="pay-amount">
          <Input id="pay-amount" name="amount" inputMode="decimal" required value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        <Field label={refund ? "Paid back on" : "Paid on"} htmlFor="pay-date">
          <Input id="pay-date" name="paidOn" type="date" required defaultValue={today} max={today} />
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Method" htmlFor="pay-method">
          <NativeSelect id="pay-method" name="method" defaultValue="upi">
            <option value="upi">UPI</option>
            <option value="cash">Cash</option>
            <option value="bank">Bank transfer</option>
            <option value="other">Other</option>
          </NativeSelect>
        </Field>
        <Field label="Reference (optional)" htmlFor="pay-ref" hint="UPI or bank reference">
          <Input id="pay-ref" name="reference" maxLength={60} />
        </Field>
      </div>
      <Field label="Note (optional)" htmlFor="pay-note">
        <Input id="pay-note" name="note" maxLength={200} />
      </Field>
    </MoneyDialog>
  );
}

/** A one-off charge (electricity) or a discount. */
export function AddChargeDialog({ pgId, tenants, tenantId: fixed, today, open, onOpenChange }: { pgId: string; tenants: TenantOption[]; tenantId?: string; today: string; open: boolean; onOpenChange: (o: boolean) => void }) {
  const [tenantId, setTenantId] = useState(fixed ?? "");
  return (
    <MoneyDialog title="Add a charge or discount" open={open} onOpenChange={onOpenChange} action={addChargeAction.bind(null, pgId)} submit="Add">
      {fixed ? <input type="hidden" name="tenantId" value={fixed} /> : <TenantSelect tenants={tenants} value={tenantId} onChange={setTenantId} />}
      <Field label="Type" htmlFor="charge-kind">
        <NativeSelect id="charge-kind" name="kind" defaultValue="extra">
          <option value="extra">Charge (they owe more)</option>
          <option value="discount">Discount (they owe less)</option>
        </NativeSelect>
      </Field>
      <Field label="What for" htmlFor="charge-desc">
        <Input id="charge-desc" name="description" required maxLength={100} placeholder="Electricity, November" />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Amount (₹)" htmlFor="charge-amount">
          <Input id="charge-amount" name="amount" inputMode="decimal" required />
        </Field>
        <Field label="Date" htmlFor="charge-date">
          <Input id="charge-date" name="dueDate" type="date" required defaultValue={today} />
        </Field>
      </div>
    </MoneyDialog>
  );
}

/** Voids a payment or charge after asking why; it stays in the history, crossed out. */
export function VoidButton({ pgId, kind, id, label }: { pgId: string; kind: "payment" | "charge"; id: string; label: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={`Void ${label}`}
      disabled={pending}
      onClick={() => {
        const reason = window.prompt(`Why void ${label}?`);
        if (!reason?.trim()) return;
        start(async () => {
          const result = await voidAction(pgId, kind, id, reason);
          if (result.error) toast.error(result.error);
          else toast.success("Voided.");
        });
      }}
    >
      <BanIcon />
    </Button>
  );
}

export function ReleaseDepositButton({ pgId, tenantId }: { pgId: string; tenantId: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      variant="secondary"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const result = await releaseDepositAction(pgId, tenantId);
          if (result.error) toast.error(result.error);
          else toast.success(result.message ?? "Deposit released.");
        })
      }
    >
      Release deposit
    </Button>
  );
}

const noSubscribe = () => () => {};

/**
 * Pay with UPI (§6): a QR for another phone and, on phones, buttons that open a UPI app. A plain
 * link opens Android's list of UPI apps (as an intent:// link: Chrome ignored a bare upi:// one), but
 * on an iPhone it goes straight to whichever app claimed upi:// links (often WhatsApp, which stops at
 * ₹2,000). So Android gets that one button, and iPhones a button per app (owner reports, 2026-12-13).
 *
 * Copy UPI ID and Save QR are for amounts an app refuses by link (CRED above ₹2,000): paying to a
 * typed UPI ID, or scanning a saved QR from the gallery, has the normal UPI limit.
 */
export function PayWithUpi({ link, amount, upiId }: { link: string; amount: number; upiId: string }) {
  const apple = useSyncExternalStore(noSubscribe, () => isAppleMobile(navigator.userAgent, navigator.platform, navigator.maxTouchPoints), () => false);
  const [qr, setQr] = useState<{ svg: string; png: string } | null>(null);
  useEffect(() => {
    let live = true;
    import("qrcode").then(async (QR) => {
      const options = { margin: 2, errorCorrectionLevel: "M" as const };
      const [svg, png] = await Promise.all([QR.toString(link, { ...options, type: "svg" }), QR.toDataURL(link, { ...options, width: 600 })]);
      if (live) setQr({ svg, png });
    });
    return () => {
      live = false;
    };
  }, [link]);
  const limited = UPI_APPS.filter((app) => upiAppLimitBelow(app, amount) !== null);

  async function copyUpiId() {
    try {
      await navigator.clipboard.writeText(upiId);
      toast.success(`UPI ID copied: ${upiId}`);
    } catch {
      toast.error(`Couldn't copy. The UPI ID is ${upiId}.`);
    }
  }

  /** iPhones: the share sheet, whose "Save Image" puts it in Photos for scanning from the gallery. */
  async function shareQr(png: string) {
    const file = new File([pngBytes(png)], "upi-qr.png", { type: "image/png" });
    try {
      await navigator.share({ files: [file], title: "UPI QR" });
    } catch (error) {
      if ((error as Error).name !== "AbortError") toast.error("Couldn't open sharing. Press and hold the QR to save it.");
    }
  }

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
      {qr && (
        <div className="grid shrink-0 justify-items-center gap-2">
          <div role="img" aria-label="UPI QR code" className="size-40 rounded-lg bg-white p-1 [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: qr.svg }} />
          <UpiLogo className="h-5" />
          <p className="max-w-48 text-center text-xs break-all text-muted-foreground">{upiId}</p>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={copyUpiId}>
              <CopyIcon /> Copy UPI ID
            </Button>
            {apple ? (
              <Button type="button" variant="outline" size="sm" onClick={() => shareQr(qr.png)}>
                <DownloadIcon /> Save QR
              </Button>
            ) : (
              <Button asChild variant="outline" size="sm">
                <a href={qr.png} download="upi-qr.png">
                  <DownloadIcon /> Save QR
                </a>
              </Button>
            )}
          </div>
        </div>
      )}
      <div className="grid w-full gap-3 sm:w-auto">
        {apple ? (
          <div role="group" aria-labelledby="pay-with" className="grid gap-2 pointer-fine:hidden">
            <p id="pay-with" className="text-center text-sm font-medium sm:text-left">
              Pay {formatMoney(amount)} with
            </p>
            {/* White tiles in both themes, so the brands' own colours stay visible at night. */}
            <div className="grid grid-cols-3 gap-2">
              {UPI_APPS.map((app) => {
                const limit = upiAppLimitBelow(app, amount);
                return (
                  <Button key={app.name} asChild variant="outline" className="h-auto flex-col gap-1 px-1 py-2.5 text-xs pointer-coarse:h-auto dark:border-neutral-300 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-100">
                    <a href={upiAppLink(link, app.scheme)}>
                      <UpiAppLogo app={app.name} className="size-6" />
                      {app.name}
                      {limit !== null && <span className="text-[11px] font-normal text-neutral-600">up to {formatMoney(limit)}</span>}
                    </a>
                  </Button>
                );
              })}
            </div>
            {limited.length > 0 && (
              <p className="text-center text-xs text-muted-foreground sm:text-left">
                {limited.map((app) => app.name).join(", ")} takes a payment link only up to {formatMoney(upiAppLimitBelow(limited[0], amount)!)}. For more, copy the UPI ID and pay it in the app.
              </p>
            )}
            <Button asChild variant="ghost" size="sm">
              <a href={link}>
                <SmartphoneIcon /> Another UPI app
              </a>
            </Button>
          </div>
        ) : (
          <Button asChild size="lg" className="pointer-fine:hidden">
            <a href={upiIntentLink(link)}>
              <SmartphoneIcon /> Pay {formatMoney(amount)} with a UPI app
            </a>
          </Button>
        )}
        <p className="text-center text-sm text-muted-foreground sm:text-left">
          Or scan the code with any UPI app. Money goes straight to the PG; they record it once it arrives.
        </p>
      </div>
    </div>
  );
}

/** A data: URL's bytes, made at once so sharing stays inside the tap (Safari needs that). */
function pngBytes(dataUrl: string): Uint8Array<ArrayBuffer> {
  const binary = atob(dataUrl.slice(dataUrl.indexOf(",") + 1));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}
