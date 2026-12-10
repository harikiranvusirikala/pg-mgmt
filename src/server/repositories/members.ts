import { ObjectId, type Db } from "mongodb";
import { canLeave, canRemoveMember, type StaffRole } from "@/domain/roles";
import type { Database } from "../db";
import { emailKey } from "../email";
import { toObjectId } from "../ids";
import { collections } from "./collections";

export const INVITE_DAYS = 14;

export class MemberError extends Error {}

export interface Member {
  userId: string;
  name: string;
  email: string;
  image: string | null;
  role: StaffRole;
}

export async function listMembers(db: Db, pgId: string): Promise<Member[]> {
  const c = collections(db);
  const memberships = await c.memberships.find({ pgId: toObjectId(pgId) }).toArray();
  const users = await c.users.find({ _id: { $in: memberships.map((m) => m.userId) } }).toArray();
  const byId = new Map(users.map((u) => [u._id.toHexString(), u]));
  return memberships
    .map((m) => {
      const user = byId.get(m.userId.toHexString());
      return { userId: m.userId.toHexString(), name: user?.name ?? "Unknown", email: user?.email ?? "", image: user?.image ?? null, role: m.role };
    })
    .sort((a, b) => Number(b.role === "owner") - Number(a.role === "owner") || a.name.localeCompare(b.name));
}

export interface PendingInvite {
  id: string;
  email: string;
  expiresAt: Date;
}

export async function listInvites(db: Db, pgId: string): Promise<PendingInvite[]> {
  const invites = await collections(db).invites.find({ pgId: toObjectId(pgId), expiresAt: { $gt: new Date() } }).sort({ createdAt: 1 }).toArray();
  return invites.map((i) => ({ id: i._id.toHexString(), email: i.email, expiresAt: i.expiresAt }));
}

/** Invites an admin by email (F3). Inviting the same address again renews the invite. */
export async function inviteAdmin(db: Db, pgId: string, email: string, invitedBy: string): Promise<void> {
  const c = collections(db);
  const key = emailKey(email);
  const pg = toObjectId(pgId);
  const memberIds = (await c.memberships.find({ pgId: pg }).toArray()).map((m) => m.userId);
  const members = await c.users.find({ _id: { $in: memberIds } }).toArray();
  if (members.some((u) => emailKey(u.email) === key)) throw new MemberError(`${email} is already an admin of this PG.`);
  const now = new Date();
  await c.invites.updateOne(
    { pgId: pg, emailKey: key },
    { $set: { email: email.trim(), invitedBy: new ObjectId(invitedBy), createdAt: now, expiresAt: new Date(now.getTime() + INVITE_DAYS * 86_400_000), role: "admin" }, $setOnInsert: { _id: new ObjectId() } },
    { upsert: true },
  );
}

export async function revokeInvite(db: Db, pgId: string, inviteId: string): Promise<void> {
  await collections(db).invites.deleteOne({ _id: toObjectId(inviteId), pgId: toObjectId(pgId) });
}

export interface InviteForUser {
  id: string;
  pgId: string;
  pgName: string;
  invitedBy: string;
}

/** Invites waiting for this email, on PGs that still exist. */
export async function invitesForEmail(db: Db, email: string): Promise<InviteForUser[]> {
  const c = collections(db);
  const invites = await c.invites.find({ emailKey: emailKey(email), expiresAt: { $gt: new Date() } }).toArray();
  if (invites.length === 0) return [];
  const pgs = await c.pgs.find({ _id: { $in: invites.map((i) => i.pgId) }, deletedAt: { $exists: false } }).toArray();
  const inviters = await c.users.find({ _id: { $in: invites.map((i) => i.invitedBy) } }).toArray();
  const pgName = new Map(pgs.map((p) => [p._id.toHexString(), p.name]));
  const inviter = new Map(inviters.map((u) => [u._id.toHexString(), u.name]));
  return invites
    .filter((i) => pgName.has(i.pgId.toHexString()))
    .map((i) => ({ id: i._id.toHexString(), pgId: i.pgId.toHexString(), pgName: pgName.get(i.pgId.toHexString())!, invitedBy: inviter.get(i.invitedBy.toHexString()) ?? "Someone" }));
}

/** Accepts an invite meant for this user's email: they become an admin. Returns the PG's id. */
export async function acceptInvite(database: Database, inviteId: string, user: { id: string; email: string }): Promise<string> {
  const c = collections(database.db);
  const invite = await c.invites.findOne({ _id: toObjectId(inviteId), emailKey: emailKey(user.email), expiresAt: { $gt: new Date() } });
  if (!invite) throw new MemberError("This invite has expired or was withdrawn.");
  await database.client.withSession((session) =>
    session.withTransaction(async () => {
      await c.memberships.updateOne(
        { pgId: invite.pgId, userId: new ObjectId(user.id) },
        { $setOnInsert: { _id: new ObjectId(), role: "admin", addedBy: invite.invitedBy, createdAt: new Date() } },
        { upsert: true, session },
      );
      await c.invites.deleteOne({ _id: invite._id }, { session });
    }),
  );
  return invite.pgId.toHexString();
}

export async function declineInvite(db: Db, inviteId: string, email: string): Promise<void> {
  await collections(db).invites.deleteOne({ _id: toObjectId(inviteId), emailKey: emailKey(email) });
}

export async function removeMember(db: Db, pgId: string, actor: { userId: string; role: StaffRole }, targetUserId: string): Promise<void> {
  const c = collections(db);
  const target = await c.memberships.findOne({ pgId: toObjectId(pgId), userId: toObjectId(targetUserId) });
  if (!target) return;
  if (!canRemoveMember(actor, { userId: targetUserId, role: target.role })) throw new MemberError("The owner can't be removed. To leave, use Leave this PG.");
  await c.memberships.deleteOne({ _id: target._id });
}

export async function leavePg(db: Db, pgId: string, user: { userId: string; role: StaffRole }): Promise<void> {
  if (!canLeave(user.role)) throw new MemberError("The owner can't leave. Transfer ownership first, or delete the PG.");
  await collections(db).memberships.deleteOne({ pgId: toObjectId(pgId), userId: toObjectId(user.userId) });
}
