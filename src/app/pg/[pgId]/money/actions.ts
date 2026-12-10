"use server";

import { z } from "zod";
import type { FormState } from "@/components/ui/form-message";
import { today } from "@/domain/dates";
import { parseRupees } from "@/domain/money";
import { StayError } from "@/domain/stay-ops";
import { getDatabase } from "@/server/db";
import { InvalidIdError } from "@/server/ids";
import { noAccessToNull, requireRole } from "@/server/permissions";
import { pgChanged } from "@/server/pg-changed";
import type { PaymentMethod } from "@/server/repositories/collections";
import { addCharge, recordPayment, releaseDeposit, voidEntry } from "@/server/repositories/money";
import { updateRentRules } from "@/server/repositories/pgs";
import { field, isoDateSchema } from "@/server/validation";

const NO_ACCESS: FormState = { error: "You don't have permission to change money records." };
const METHODS: PaymentMethod[] = ["cash", "upi", "bank", "other"];

async function attempt(pgId: string, run: () => Promise<FormState>): Promise<FormState> {
  try {
    const result = await run();
    pgChanged(pgId);
    return result;
  } catch (error) {
    if (error instanceof StayError) return { error: error.message };
    if (error instanceof InvalidIdError) return { error: "This no longer exists. Reload the page." };
    throw error;
  }
}

function amountOf(formData: FormData): number | null {
  return parseRupees(field(formData, "amount"));
}

/** F9: a payment in (or a refund out), with its receipt number. */
export async function recordPaymentAction(pgId: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const access = await requireRole(String(pgId), "manageMoney").catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  const tenantId = field(formData, "tenantId");
  if (!tenantId) return { error: "Choose the tenant." };
  const amount = amountOf(formData);
  if (!amount) return { error: "Enter the amount in rupees, like 6500." };
  const method = field(formData, "method") as PaymentMethod;
  if (!METHODS.includes(method)) return { error: "Choose how they paid." };
  const paidOn = isoDateSchema.safeParse(field(formData, "paidOn"));
  if (!paidOn.success) return { error: "Enter the date paid." };
  const reference = field(formData, "reference").trim().slice(0, 60);
  const note = field(formData, "note").trim().slice(0, 200);
  const direction = field(formData, "direction") === "out" ? "out" : "in";
  return attempt(access.pgId, async () => {
    const { id, receiptNo } = await recordPayment(await getDatabase(), access.pgId, { tenantId, direction, amount, method, paidOn: paidOn.data, reference: reference || undefined, note: note || undefined }, access.user.id, today());
    return { message: `${direction === "out" ? "Refund" : "Payment"} recorded · receipt ${receiptNo}`, id };
  });
}

export async function addChargeAction(pgId: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const access = await requireRole(String(pgId), "manageMoney").catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  const tenantId = field(formData, "tenantId");
  if (!tenantId) return { error: "Choose the tenant." };
  const amount = amountOf(formData);
  if (!amount) return { error: "Enter the amount in rupees, like 850." };
  const dueDate = isoDateSchema.safeParse(field(formData, "dueDate"));
  if (!dueDate.success) return { error: "Enter the date." };
  const description = field(formData, "description").trim();
  if (!description) return { error: "Say what it's for, like Electricity, November." };
  const kind = field(formData, "kind") === "discount" ? "discount" : "extra";
  return attempt(access.pgId, async () => {
    await addCharge(access.db, access.pgId, { tenantId, kind, amount, dueDate: dueDate.data, description: description.slice(0, 100) }, access.user.id, today());
    return { message: kind === "discount" ? "Discount added." : "Charge added." };
  });
}

export async function voidAction(pgId: string, kind: "payment" | "charge", id: string, reason: string): Promise<FormState> {
  const access = await requireRole(String(pgId), "manageMoney").catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  const why = String(reason ?? "").trim();
  if (!why) return { error: "Say why it's being voided." };
  return attempt(access.pgId, async () => {
    await voidEntry(access.db, access.pgId, kind === "charge" ? "charge" : "payment", String(id), why.slice(0, 200));
    return { message: "Voided." };
  });
}

export async function releaseDepositAction(pgId: string, tenantId: string): Promise<FormState> {
  const access = await requireRole(String(pgId), "manageMoney").catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  return attempt(access.pgId, async () => {
    const { refund, owed } = await releaseDeposit(access.db, access.pgId, String(tenantId), access.pg.rentRules, today(), access.user.id);
    const left = refund ? `Refund ₹${refund / 100} to them next.` : owed ? `They still owe ₹${owed / 100}.` : "All settled.";
    return { message: `Deposit released. ${left}` };
  });
}

export async function updateRentRulesAction(pgId: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const access = await requireRole(String(pgId), "manageSettings").catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  const parsed = z
    .object({
      mode: z.enum(["fixedDay", "joiningDate"]),
      dueDay: z.coerce.number().int().min(1, "The due day is 1 to 28.").max(28, "The due day is 1 to 28."),
      graceDays: z.coerce.number().int().min(0).max(31, "At most 31 grace days."),
    })
    .safeParse({ mode: field(formData, "mode"), dueDay: field(formData, "dueDay") || "1", graceDays: field(formData, "graceDays") || "0" });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await updateRentRules(access.db, access.pgId, parsed.data);
  pgChanged(access.pgId);
  return { saved: true };
}
