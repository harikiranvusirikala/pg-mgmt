"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/components/ui/form-message";
import { getDatabase } from "@/server/db";
import { pgChanged } from "@/server/pg-changed";
import { InvalidIdError } from "@/server/ids";
import { acceptInvite, declineInvite, MemberError } from "@/server/repositories/members";
import { createPg } from "@/server/repositories/pgs";
import { requireUser } from "@/server/session";
import { addressSchema, field, firstError, pgNameSchema } from "@/server/validation";
import { z } from "zod";

/** F2: the creator becomes the Owner, and the new PG opens. */
export async function createPgAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = z.object({ name: pgNameSchema, address: addressSchema }).safeParse({ name: field(formData, "name"), address: field(formData, "address") });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const pgId = await createPg(await getDatabase(), parsed.data, user.id);
  pgChanged(pgId);
  redirect(`/pg/${pgId}`);
}

export async function acceptInviteAction(inviteId: string): Promise<FormState> {
  const user = await requireUser();
  let pgId: string;
  try {
    pgId = await acceptInvite(await getDatabase(), String(inviteId), user);
  } catch (error) {
    if (error instanceof MemberError || error instanceof InvalidIdError) return { error: "This invite has expired or was withdrawn." };
    throw error;
  }
  pgChanged(pgId);
  redirect(`/pg/${pgId}`);
}

export async function declineInviteAction(inviteId: string): Promise<void> {
  const user = await requireUser();
  try {
    await declineInvite((await getDatabase()).db, String(inviteId), user.email);
  } catch (error) {
    if (!(error instanceof InvalidIdError)) throw error;
  }
  pgChanged();
}
