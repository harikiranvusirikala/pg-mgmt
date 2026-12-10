"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/components/ui/form-message";
import { getDatabase } from "@/server/db";
import { pgChanged } from "@/server/pg-changed";
import { isEmail } from "@/server/email";
import { InvalidIdError } from "@/server/ids";
import { noAccessToNull, requireRole } from "@/server/permissions";
import { inviteAdmin, leavePg, MemberError, removeMember, revokeInvite } from "@/server/repositories/members";
import { deletePg, transferOwnership, updatePgGeneral } from "@/server/repositories/pgs";
import { addressSchema, field, firstError, personNameSchema, pgNameSchema, upiIdSchema } from "@/server/validation";

// Each action checks the role itself: server actions can be called directly, with any arguments (§8, §11).
const NO_ACCESS: FormState = { error: "You don't have permission to do this." };

async function guard<T>(run: () => Promise<T>): Promise<T | FormState> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof MemberError) return { error: error.message };
    if (error instanceof InvalidIdError) return NO_ACCESS;
    throw error;
  }
}

export async function updateGeneralAction(pgId: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const access = await requireRole(String(pgId), "manageSettings").catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  const upiId = field(formData, "upiId").trim();
  const parsed = z
    .object({ name: pgNameSchema, address: addressSchema, upiId: upiIdSchema.optional(), payeeName: personNameSchema.optional() })
    .safeParse({ name: field(formData, "name"), address: field(formData, "address"), upiId: upiId || undefined, payeeName: upiId ? field(formData, "payeeName") || field(formData, "name") : undefined });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const { name, address, upiId: id, payeeName } = parsed.data;
  await updatePgGeneral(access.db, access.pg._id.toHexString(), { name, address, upi: id && payeeName ? { id, payeeName } : undefined });
  pgChanged(access.pgId);
  return { saved: true };
}

export async function inviteAdminAction(pgId: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const access = await requireRole(String(pgId), "manageAdmins").catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  const email = field(formData, "email").trim();
  if (!isEmail(email)) return { error: "Enter their Gmail address." };
  const result = await guard(() => inviteAdmin(access.db, access.pgId, email, access.user.id));
  if (result && typeof result === "object" && "error" in result) return result;
  pgChanged(access.pgId);
  return { message: `Invited ${email}. They'll see it on their PGs page after signing in.` };
}

export async function revokeInviteAction(pgId: string, inviteId: string): Promise<FormState> {
  const access = await requireRole(String(pgId), "manageAdmins").catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  const result = await guard(() => revokeInvite(access.db, access.pgId, String(inviteId)));
  pgChanged(access.pgId);
  return result ?? {};
}

export async function removeMemberAction(pgId: string, userId: string): Promise<FormState> {
  const access = await requireRole(String(pgId), "manageAdmins").catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  const result = await guard(() => removeMember(access.db, access.pgId, { userId: access.user.id, role: access.role }, String(userId)));
  pgChanged(access.pgId);
  return result ?? {};
}

export async function leavePgAction(pgId: string): Promise<FormState> {
  const access = await requireRole(String(pgId)).catch(noAccessToNull);
  if (!access) return NO_ACCESS;
  const result = await guard(() => leavePg(access.db, access.pgId, { userId: access.user.id, role: access.role }));
  if (result) return result;
  pgChanged(access.pgId);
  redirect("/dashboard");
}

export async function transferOwnershipAction(pgId: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const access = await requireRole(String(pgId), "transferOwnership").catch(noAccessToNull);
  if (!access) return { error: "Only the owner can transfer ownership." };
  if (field(formData, "confirm").trim() !== access.pg.name) return { error: `Type the PG's name, ${access.pg.name}, to confirm.` };
  const newOwner = field(formData, "newOwner");
  try {
    await transferOwnership(await getDatabase(), access.pgId, access.user.id, newOwner);
  } catch (error) {
    if (error instanceof InvalidIdError) return { error: "Choose the new owner." };
    if (error instanceof Error && /new owner must be an admin/.test(error.message)) return { error: "The new owner must be an admin of this PG." };
    throw error;
  }
  pgChanged(access.pgId);
  return { message: "Ownership transferred. You're now an admin." };
}

export async function deletePgAction(pgId: string, _previous: FormState, formData: FormData): Promise<FormState> {
  const access = await requireRole(String(pgId), "deletePg").catch(noAccessToNull);
  if (!access) return { error: "Only the owner can delete the PG." };
  if (field(formData, "confirm").trim() !== access.pg.name) return { error: `Type the PG's name, ${access.pg.name}, to confirm.` };
  await deletePg(await getDatabase(), access.pgId);
  pgChanged(access.pgId);
  redirect("/dashboard");
}
