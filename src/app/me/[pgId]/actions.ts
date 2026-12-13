"use server";

import { z } from "zod";
import type { FormState } from "@/components/ui/form-message";
import { today } from "@/domain/dates";
import { foodPlanChangeNote, foodPlanEffectiveFrom } from "@/domain/meals";
import { currentStay, StayError } from "@/domain/stay-ops";
import { noAccessToNull, requireTenantSelf } from "@/server/permissions";
import { pgChanged } from "@/server/pg-changed";
import { setContinuousStay, staysForPg } from "@/server/repositories/stays";
import { updateTenant } from "@/server/repositories/tenants";
import { field, firstError, foodPlanSchema, isoDateSchema, phoneSchema } from "@/server/validation";

const NO_ACCESS: FormState = { error: "You can only change your own details." };

/** A tenant edits their phone and food plan (the old profile page). Their name and email stay with the PG. */
export async function updateMyDetailsAction(pgId: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const access = await requireTenantSelf(String(pgId)).catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  const parsed = z.object({ phone: phoneSchema, foodPlan: foodPlanSchema }).safeParse({ phone: field(formData, "phone"), foodPlan: field(formData, "foodPlan") });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const from = foodPlanEffectiveFrom(new Date(), access.pg.mealCutoffs);
  const { foodPlanChange } = await updateTenant(access.db, access.pgId, access.tenant._id.toHexString(), { ...parsed.data, foodPlanFrom: from });
  pgChanged(access.pgId);
  return { message: `Saved.${foodPlanChangeNote(foodPlanChange, today())}` };
}

/** The tenant's continuous stay switch (the old app's), on their current stay only. */
export async function myContinuousStayAction(pgId: string, on: boolean, plannedEndDate?: string): Promise<FormState> {
  const access = await requireTenantSelf(String(pgId)).catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  const planned = plannedEndDate ? isoDateSchema.safeParse(plannedEndDate) : null;
  if (planned && !planned.success) return { error: "Enter a valid leaving day." };
  const day = today();
  const stay = currentStay(await staysForPg(access.db, access.pgId), access.tenant._id.toHexString(), day);
  if (!stay) return { error: "You don't have a current stay." };
  try {
    const end = await setContinuousStay(access.db, access.pgId, stay.id, Boolean(on), access.pg.rentRules, day, planned?.data);
    pgChanged(access.pgId);
    return { message: on ? "Continuous stay on." : `Planned leaving day: ${end}.` };
  } catch (error) {
    if (error instanceof StayError) return { error: error.message };
    throw error;
  }
}
