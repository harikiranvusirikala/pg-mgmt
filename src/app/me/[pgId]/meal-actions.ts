"use server";

import type { FormState } from "@/components/ui/form-message";
import { addDays, isIsoDate, today } from "@/domain/dates";
import { SKIP_HORIZON_DAYS, tenantCanChange } from "@/domain/meals";
import { StayError } from "@/domain/stay-ops";
import { MEALS, type MealName } from "@/domain/types";
import { noAccessToNull, requireTenantSelf } from "@/server/permissions";
import { pgChanged } from "@/server/pg-changed";
import { absencesFor, addAbsence, removeAbsence, resumeMeals, setSkip } from "@/server/repositories/meals";
import { field, isoDateSchema } from "@/server/validation";

const NO_ACCESS: FormState = { error: "You can only change your own meals." };
const CLOSED = "That meal's choices have closed. Ask the PG if you need to change it.";

/** A tenant skips or un-skips one of their meals, before its cut-off and within 60 days (§7). */
export async function mySkipAction(pgId: string, date: string, meal: string, skipped: boolean): Promise<FormState> {
  const access = await requireTenantSelf(String(pgId)).catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  if (!isIsoDate(date) || !MEALS.includes(meal as MealName)) return { error: "Choose a date and meal." };
  if (!tenantCanChange(date, meal as MealName, access.pg.mealCutoffs, new Date())) return { error: CLOSED };
  await setSkip(access.db, access.pgId, access.tenant._id.toHexString(), date, meal as MealName, Boolean(skipped), access.user.id);
  pgChanged(access.pgId);
  return { message: skipped ? "Skipped." : "Back on." };
}

/** The first day a tenant can still change from now: tomorrow if today's breakfast has closed. */
function firstOpenDay(cutoffs: Parameters<typeof tenantCanChange>[2]): string {
  const now = new Date();
  let day = today(now);
  while (!tenantCanChange(day, "dinner", cutoffs, now)) day = addDays(day, 1);
  return day;
}

/** "Away from X to Y" (or, with no end, "Pause meals"), starting no earlier than the first open day. */
export async function myAwayAction(pgId: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const access = await requireTenantSelf(String(pgId)).catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  const from = isoDateSchema.safeParse(field(formData, "from"));
  const to = field(formData, "to") ? isoDateSchema.safeParse(field(formData, "to")) : null;
  if (!from.success || (to && !to.success)) return { error: "Enter valid dates." };
  if (from.data < firstOpenDay(access.pg.mealCutoffs) || from.data > addDays(today(), SKIP_HORIZON_DAYS)) return { error: "Choose a first day that's still open, within the next 60 days." };
  try {
    await addAbsence(access.db, access.pgId, access.tenant._id.toHexString(), from.data, to?.data ?? null, access.user.id);
  } catch (error) {
    if (error instanceof StayError) return { error: error.message };
    throw error;
  }
  pgChanged(access.pgId);
  return { message: to ? "Away dates saved." : "Meals paused." };
}

export async function myResumeAction(pgId: string): Promise<FormState> {
  const access = await requireTenantSelf(String(pgId)).catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  await resumeMeals(access.db, access.pgId, access.tenant._id.toHexString(), firstOpenDay(access.pg.mealCutoffs));
  pgChanged(access.pgId);
  return { message: "Meals back on." };
}

export async function myRemoveAbsenceAction(pgId: string, absenceId: string): Promise<FormState> {
  const access = await requireTenantSelf(String(pgId)).catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  const tenantId = access.tenant._id.toHexString();
  const absence = (await absencesFor(access.db, access.pgId, tenantId, today())).find((a) => a.id === String(absenceId));
  if (!absence) return { message: "Removed." };
  // Only away dates that haven't begun: the cook has already counted meals inside a started one.
  if (absence.from < firstOpenDay(access.pg.mealCutoffs)) return { error: "These dates have started. Ask the PG to change them." };
  await removeAbsence(access.db, access.pgId, tenantId, String(absenceId));
  pgChanged(access.pgId);
  return { message: "Removed." };
}
