"use server";

import { z } from "zod";
import type { FormState } from "@/components/ui/form-message";
import { today } from "@/domain/dates";
import { foodPlanChangeNote, foodPlanEffectiveFrom } from "@/domain/meals";
import { formatMoney, parseRupees } from "@/domain/money";
import { firstRentDue } from "@/domain/rent";
import { StayError } from "@/domain/stay-ops";
import { getDatabase } from "@/server/db";
import { isEmail } from "@/server/email";
import { InvalidIdError } from "@/server/ids";
import { noAccessToNull, requireRole } from "@/server/permissions";
import { pgChanged } from "@/server/pg-changed";
import { recordPayment } from "@/server/repositories/money";
import { setLinkToken } from "@/server/repositories/pgs";
import { changeStayRent, checkIn, checkOutStay, moveStay, setContinuousStay } from "@/server/repositories/stays";
import { createTenant, deleteTenant, updateTenant } from "@/server/repositories/tenants";
import { newLinkToken } from "@/server/tokens";
import { field, firstError, foodPlanSchema, isoDateSchema, personNameSchema, phoneSchema } from "@/server/validation";

const NO_ACCESS: FormState = { error: "You don't have permission to change tenants." };

/** Runs a change and turns the domain's sentences into the form's error. */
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

function rupees(formData: FormData, name: string, label: string, required: boolean): { ok: true; paise: number } | { ok: false; error: string } {
  const raw = field(formData, name).trim();
  if (!raw) return required ? { ok: false, error: `Enter the ${label}.` } : { ok: true, paise: 0 };
  const paise = parseRupees(raw);
  return paise === null ? { ok: false, error: `Enter the ${label} in rupees, like 6500.` } : { ok: true, paise };
}

const PAYMENT_METHODS = ["cash", "upi", "bank", "other"] as const;

const optionalPhone = z.union([z.literal(""), phoneSchema]);

function profile(formData: FormData) {
  const email = field(formData, "email").trim();
  if (email && !isEmail(email)) return { success: false as const, error: "Enter a valid email, or leave it empty." };
  const parsed = z.object({ name: personNameSchema, phone: optionalPhone, foodPlan: foodPlanSchema }).safeParse({ name: field(formData, "name"), phone: field(formData, "phone"), foodPlan: field(formData, "foodPlan") });
  if (!parsed.success) return { success: false as const, error: firstError(parsed.error) };
  return { success: true as const, data: { ...parsed.data, email } };
}

export async function addTenantAction(pgId: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const access = await requireRole(String(pgId), "manageTenants").catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  const input = profile(formData);
  if (!input.success) return { error: input.error };
  return attempt(access.pgId, async () => {
    const id = await createTenant(access.db, access.pgId, { ...input.data, phone: input.data.phone || undefined, email: input.data.email || undefined }, today());
    return { message: `${input.data.name} added.`, id };
  });
}

export async function updateTenantAction(pgId: string, tenantId: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const access = await requireRole(String(pgId), "manageTenants").catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  const input = profile(formData);
  if (!input.success) return { error: input.error };
  return attempt(access.pgId, async () => {
    const { foodPlanChange } = await updateTenant(access.db, access.pgId, String(tenantId), { ...input.data, foodPlanFrom: foodPlanEffectiveFrom(new Date(), access.pg.mealCutoffs) });
    return { message: `Details saved.${foodPlanChangeNote(foodPlanChange, today())}` };
  });
}

export async function checkInAction(pgId: string, tenantId: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const access = await requireRole(String(pgId), "manageTenants").catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  const startDate = isoDateSchema.safeParse(field(formData, "startDate"));
  if (!startDate.success) return { error: "Enter the day they arrive." };
  const roomId = field(formData, "roomId");
  if (!roomId) return { error: "Choose a room." };
  const rent = rupees(formData, "rent", "monthly rent", true);
  if (!rent.ok) return { error: rent.error };
  const deposit = rupees(formData, "deposit", "deposit", false);
  if (!deposit.ok) return { error: deposit.error };
  // Paid at check-in: the first rent and/or the deposit, recorded as one payment with a receipt.
  const paidRent = formData.get("paidRent") === "on";
  const paidDeposit = formData.get("paidDeposit") === "on" && deposit.paise > 0;
  const method = PAYMENT_METHODS.find((m) => m === field(formData, "paidMethod")) ?? "cash";
  return attempt(access.pgId, async () => {
    const database = await getDatabase();
    await checkIn(database, access.pgId, String(tenantId), { roomId, startDate: startDate.data, rent: rent.paise, deposit: deposit.paise }, access.user.id);
    const amount = (paidRent ? firstRentDue(startDate.data, rent.paise, access.pg.rentRules) : 0) + (paidDeposit ? deposit.paise : 0);
    if (amount <= 0) return { message: "Checked in." };
    const day = today();
    const note = [paidRent && "first rent", paidDeposit && "deposit"].filter(Boolean).join(" and ");
    try {
      // Paid on arrival, or today for someone arriving later who paid in advance.
      const { receiptNo } = await recordPayment(database, access.pgId, { tenantId: String(tenantId), direction: "in", amount, method, paidOn: startDate.data < day ? startDate.data : day, note: `At check-in: ${note}` }, access.user.id, day);
      return { message: `Checked in. ${formatMoney(amount)} recorded as paid, receipt ${receiptNo}.` };
    } catch (error) {
      if (!(error instanceof StayError)) throw error;
      // The check-in stands; only the payment needs doing again.
      return { message: `Checked in, but the payment wasn't recorded (${error.message}). Record it on the Money page.` };
    }
  });
}

export async function moveRoomAction(pgId: string, stayId: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const access = await requireRole(String(pgId), "manageTenants").catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  const date = isoDateSchema.safeParse(field(formData, "date"));
  if (!date.success) return { error: "Enter the day they move." };
  const roomId = field(formData, "roomId");
  if (!roomId) return { error: "Choose the new room." };
  return attempt(access.pgId, async () => {
    await moveStay(await getDatabase(), access.pgId, String(stayId), roomId, date.data);
    return { message: "Room changed." };
  });
}

export async function changeRentAction(pgId: string, stayId: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const access = await requireRole(String(pgId), "manageTenants").catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  const from = isoDateSchema.safeParse(field(formData, "from"));
  if (!from.success) return { error: "Enter the day the new rent starts." };
  const rent = rupees(formData, "rent", "monthly rent", true);
  if (!rent.ok) return { error: rent.error };
  return attempt(access.pgId, async () => {
    await changeStayRent(access.db, access.pgId, String(stayId), rent.paise, from.data);
    return { message: "Rent changed." };
  });
}

export async function continuousStayAction(pgId: string, stayId: string, on: boolean, plannedEndDate?: string): Promise<FormState> {
  const access = await requireRole(String(pgId), "manageTenants").catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  const planned = plannedEndDate ? isoDateSchema.safeParse(plannedEndDate) : null;
  if (planned && !planned.success) return { error: "Enter a valid leaving day." };
  return attempt(access.pgId, async () => {
    const end = await setContinuousStay(access.db, access.pgId, String(stayId), Boolean(on), access.pg.rentRules, today(), planned?.data);
    return { message: on ? "Continuous stay on." : `Leaving on ${end}.` };
  });
}

export async function checkOutAction(pgId: string, stayId: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const access = await requireRole(String(pgId), "manageTenants").catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  const endDate = isoDateSchema.safeParse(field(formData, "endDate"));
  if (!endDate.success) return { error: "Enter the day they leave." };
  return attempt(access.pgId, async () => {
    await checkOutStay(access.db, access.pgId, String(stayId), endDate.data);
    return { message: "Checked out." };
  });
}

/** Deletes a tenant and their history (owner request, 2026-12-10). The dialog lists what goes first. */
export async function deleteTenantAction(pgId: string, tenantId: string): Promise<FormState> {
  const access = await requireRole(String(pgId), "manageTenants").catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  return attempt(access.pgId, async () => {
    const { name } = await deleteTenant(await getDatabase(), access.pgId, String(tenantId));
    return { message: `${name} deleted.` };
  });
}

/** A new Join link: the old one stops working at once. */
export async function newJoinLinkAction(pgId: string): Promise<FormState> {
  const access = await requireRole(String(pgId), "manageLinks").catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  await setLinkToken(access.db, access.pgId, "join", newLinkToken());
  pgChanged(access.pgId);
  return { message: "New Join link made. The old one no longer works." };
}
