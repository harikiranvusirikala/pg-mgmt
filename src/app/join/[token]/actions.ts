"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/components/ui/form-message";
import { today } from "@/domain/dates";
import { getDatabase } from "@/server/db";
import { pgChanged } from "@/server/pg-changed";
import { pgByLinkToken } from "@/server/repositories/pgs";
import { joinPg } from "@/server/repositories/tenants";
import { requireUser } from "@/server/session";
import { isLinkToken } from "@/server/tokens";
import { field, firstError, foodPlanSchema, personNameSchema, phoneSchema } from "@/server/validation";

/** F5: the signed-in person joins the PG behind this Join link as a tenant waiting for a room. */
export async function joinAction(token: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!isLinkToken(token)) return { error: "This Join link doesn't work any more. Ask the PG for a new one." };
  const { db } = await getDatabase();
  const pg = await pgByLinkToken(db, "join", token);
  if (!pg) return { error: "This Join link doesn't work any more. Ask the PG for a new one." };
  const parsed = z.object({ name: personNameSchema, phone: phoneSchema, foodPlan: foodPlanSchema }).safeParse({ name: field(formData, "name"), phone: field(formData, "phone"), foodPlan: field(formData, "foodPlan") });
  if (!parsed.success) return { error: firstError(parsed.error) };
  await joinPg(db, pg, user, parsed.data, today());
  pgChanged(pg._id.toHexString());
  redirect(`/me/${pg._id.toHexString()}`);
}
