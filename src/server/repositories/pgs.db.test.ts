import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NoAccessError } from "@/domain/roles";
import { createTestDatabase } from "@test/db";
import { insertUser } from "@test/users";
import { ensureIndexes } from "./indexes";
import { acceptInvite, declineInvite, invitesForEmail, inviteAdmin, leavePg, listInvites, listMembers, MemberError, removeMember } from "./members";
import { createPg, deletePg, pgByLinkToken, pgsForUser, roleInPg, setLinkToken, transferOwnership, updatePgGeneral } from "./pgs";
import { collections } from "./collections";

describe("PGs and members", () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>;
  beforeAll(async () => {
    database = await createTestDatabase();
    await ensureIndexes(database.db);
  });
  afterAll(async () => database.drop());

  it("creates a PG with its creator as owner, and keeps PGs apart", async () => {
    const owner = await insertUser(database.db, "Owner One");
    const stranger = await insertUser(database.db, "Stranger");
    const pgId = await createPg(database, { name: "Sri Sai Residency" }, owner.id);
    const { role, pg } = await roleInPg(database.db, pgId, owner.id);
    expect(role).toBe("owner");
    expect(pg).toMatchObject({ name: "Sri Sai Residency", receiptCode: "SSR", receiptCounter: 0, rentRules: { mode: "joiningDate" } });
    expect(await pgsForUser(database.db, owner.id)).toEqual([{ id: pgId, name: "Sri Sai Residency", role: "owner" }]);
    await expect(roleInPg(database.db, pgId, stranger.id)).rejects.toBeInstanceOf(NoAccessError);
    await expect(roleInPg(database.db, "not-an-id", owner.id)).rejects.toBeInstanceOf(NoAccessError);
    await expect(roleInPg(database.db, "0123456789abcdef01234567", owner.id)).rejects.toBeInstanceOf(NoAccessError);
  });

  it("invites an admin by email, matched the way Gmail does", async () => {
    const owner = await insertUser(database.db, "Owner Two");
    const admin = await insertUser(database.db, "Priya", "priya.s@gmail.com");
    const pgId = await createPg(database, { name: "Lakshmi Ladies Hostel" }, owner.id);

    await inviteAdmin(database.db, pgId, "Priya.S+pg@gmail.com", owner.id);
    expect((await listInvites(database.db, pgId)).map((i) => i.email)).toEqual(["Priya.S+pg@gmail.com"]);
    const [invite] = await invitesForEmail(database.db, admin.email);
    expect(invite).toMatchObject({ pgId, pgName: "Lakshmi Ladies Hostel", invitedBy: "Owner Two" });

    expect(await acceptInvite(database, invite.id, admin)).toBe(pgId);
    expect((await roleInPg(database.db, pgId, admin.id)).role).toBe("admin");
    expect(await listInvites(database.db, pgId)).toEqual([]);
    await expect(inviteAdmin(database.db, pgId, admin.email, owner.id)).rejects.toBeInstanceOf(MemberError);
    expect((await listMembers(database.db, pgId)).map((m) => [m.name, m.role])).toEqual([["Owner Two", "owner"], ["Priya", "admin"]]);
  });

  it("refuses an invite meant for someone else, and lets the invitee decline", async () => {
    const owner = await insertUser(database.db, "Owner Three");
    const other = await insertUser(database.db, "Other");
    const pgId = await createPg(database, { name: "PG Three" }, owner.id);
    await inviteAdmin(database.db, pgId, "someone@example.com", owner.id);
    const [invite] = await invitesForEmail(database.db, "someone@example.com");
    await expect(acceptInvite(database, invite.id, other)).rejects.toBeInstanceOf(MemberError);
    await declineInvite(database.db, invite.id, "someone@example.com");
    expect(await invitesForEmail(database.db, "someone@example.com")).toEqual([]);
  });

  it("transfers ownership, removes admins and lets admins leave, but never the owner", async () => {
    const owner = await insertUser(database.db, "Owner Four");
    const a = await insertUser(database.db, "Admin A");
    const b = await insertUser(database.db, "Admin B");
    const pgId = await createPg(database, { name: "PG Four" }, owner.id);
    for (const user of [a, b]) {
      await inviteAdmin(database.db, pgId, user.email, owner.id);
      const [invite] = await invitesForEmail(database.db, user.email);
      await acceptInvite(database, invite.id, user);
    }
    await expect(transferOwnership(database, pgId, a.id, b.id)).rejects.toThrow();
    await transferOwnership(database, pgId, owner.id, a.id);
    expect((await roleInPg(database.db, pgId, a.id)).role).toBe("owner");
    expect((await roleInPg(database.db, pgId, owner.id)).role).toBe("admin");

    await expect(removeMember(database.db, pgId, { userId: b.id, role: "admin" }, a.id)).rejects.toBeInstanceOf(MemberError);
    await removeMember(database.db, pgId, { userId: b.id, role: "admin" }, owner.id);
    await expect(roleInPg(database.db, pgId, owner.id)).rejects.toBeInstanceOf(NoAccessError);
    await expect(leavePg(database.db, pgId, { userId: a.id, role: "owner" })).rejects.toBeInstanceOf(MemberError);
    await leavePg(database.db, pgId, { userId: b.id, role: "admin" });
    expect((await listMembers(database.db, pgId)).map((m) => m.name)).toEqual(["Admin A"]);
  });

  it("finds a PG by its link token, and a new token retires the old one", async () => {
    const owner = await insertUser(database.db, "Owner Five");
    const pgId = await createPg(database, { name: "PG Five" }, owner.id);
    await setLinkToken(database.db, pgId, "kitchen", "hash-1");
    expect((await pgByLinkToken(database.db, "kitchen", "hash-1"))?._id.toHexString()).toBe(pgId);
    await setLinkToken(database.db, pgId, "kitchen", "hash-2");
    expect(await pgByLinkToken(database.db, "kitchen", "hash-1")).toBeNull();
    expect(await pgByLinkToken(database.db, "join", "hash-2")).toBeNull();
  });

  it("updates general settings and deletes a PG with everything in it", async () => {
    const owner = await insertUser(database.db, "Owner Six");
    const pgId = await createPg(database, { name: "PG Six", address: "Ameerpet" }, owner.id);
    await updatePgGeneral(database.db, pgId, { name: "PG Six Renamed", upi: { id: "owner@upi", payeeName: "Owner Six" } });
    const { pg } = await roleInPg(database.db, pgId, owner.id);
    expect(pg).toMatchObject({ name: "PG Six Renamed", upi: { id: "owner@upi" } });
    expect(pg.address).toBeUndefined();
    await deletePg(database, pgId);
    expect(await pgsForUser(database.db, owner.id)).toEqual([]);
    expect(await collections(database.db).memberships.countDocuments({})).toBeGreaterThan(0); // other PGs untouched
  });
});
