"use server";

import { z } from "zod";
import type { FormState } from "@/components/ui/form-message";
import { isIsoDate } from "@/domain/dates";
import { StayError } from "@/domain/stay-ops";
import { MEALS, type MealCutoffs, type MealName } from "@/domain/types";
import { InvalidIdError } from "@/server/ids";
import { noAccessToNull, requireRole } from "@/server/permissions";
import { pgChanged } from "@/server/pg-changed";
import { addAbsence, removeAbsence, resumeMeals, setSkip } from "@/server/repositories/meals";
import { setLinkToken, updateMealCutoffs } from "@/server/repositories/pgs";
import { newLinkToken } from "@/server/tokens";
import { field, isoDateSchema } from "@/server/validation";

const NO_ACCESS: FormState = { error: "You don't have permission to change meals." };
const isMeal = (value: unknown): value is MealName => MEALS.includes(value as MealName);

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

/** Admins can skip or un-skip anyone's meal, any time (§7: cut-offs bind tenants only). */
export async function staffSkipAction(pgId: string, tenantId: string, date: string, meal: string, skipped: boolean): Promise<FormState> {
  const access = await requireRole(String(pgId), "manageMeals").catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  if (!isIsoDate(date) || !isMeal(meal)) return { error: "Choose a date and meal." };
  return attempt(access.pgId, async () => {
    await setSkip(access.db, access.pgId, String(tenantId), date, meal, Boolean(skipped), access.user.id);
    return { message: skipped ? "Meal skipped." : "Meal back on." };
  });
}

export async function staffAwayAction(pgId: string, tenantId: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const access = await requireRole(String(pgId), "manageMeals").catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  const from = isoDateSchema.safeParse(field(formData, "from"));
  const to = field(formData, "to") ? isoDateSchema.safeParse(field(formData, "to")) : null;
  if (!from.success || (to && !to.success)) return { error: "Enter valid dates." };
  return attempt(access.pgId, async () => {
    await addAbsence(access.db, access.pgId, String(tenantId), from.data, to?.data ?? null, access.user.id);
    return { message: to ? "Away dates saved." : "Meals paused." };
  });
}

export async function staffResumeAction(pgId: string, tenantId: string, resumeOn: string): Promise<FormState> {
  const access = await requireRole(String(pgId), "manageMeals").catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  if (!isIsoDate(resumeOn)) return { error: "Enter a valid date." };
  return attempt(access.pgId, async () => {
    await resumeMeals(access.db, access.pgId, String(tenantId), resumeOn);
    return { message: "Meals back on." };
  });
}

export async function staffRemoveAbsenceAction(pgId: string, tenantId: string, absenceId: string): Promise<FormState> {
  const access = await requireRole(String(pgId), "manageMeals").catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  return attempt(access.pgId, async () => {
    await removeAbsence(access.db, access.pgId, String(tenantId), String(absenceId));
    return { message: "Removed." };
  });
}

/** A new Kitchen link for the cook: the old one stops working at once. */
export async function newKitchenLinkAction(pgId: string): Promise<FormState> {
  const access = await requireRole(String(pgId), "manageLinks").catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  await setLinkToken(access.db, access.pgId, "kitchen", newLinkToken());
  pgChanged(access.pgId);
  return { message: "New Kitchen link made. The old one no longer works." };
}

const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter times like 16:00.");

export async function updateCutoffsAction(pgId: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const access = await requireRole(String(pgId), "manageSettings").catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  const cutoffs = {} as MealCutoffs;
  for (const meal of MEALS) {
    const time = timeSchema.safeParse(field(formData, `${meal}-time`));
    if (!time.success) return { error: "Enter times like 16:00." };
    cutoffs[meal] = { dayOffset: field(formData, `${meal}-day`) === "-1" ? -1 : 0, time: time.data };
  }
  await updateMealCutoffs(access.db, access.pgId, cutoffs);
  pgChanged(access.pgId);
  return { saved: true };
}
