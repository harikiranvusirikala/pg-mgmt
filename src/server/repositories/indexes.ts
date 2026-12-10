import type { Db } from "mongodb";
import { collections } from "./collections";

/**
 * Every index the app relies on (`npm run db:setup`, and each test database). Safe to run repeatedly.
 * Better Auth creates its own indexes on first write, except TTL ones: expired sessions and
 * verifications are removed by MongoDB, so they don't fill the 512 MB cluster.
 */
export async function ensureIndexes(db: Db): Promise<void> {
  await db.collection("sessions").createIndex({ expiresAt: 1 }, { name: "ttl_expiresAt", expireAfterSeconds: 0 });
  await db.collection("verifications").createIndex({ expiresAt: 1 }, { name: "ttl_expiresAt", expireAfterSeconds: 0 });

  const c = collections(db);
  await c.memberships.createIndex({ pgId: 1, userId: 1 }, { name: "pg_user", unique: true });
  await c.memberships.createIndex({ userId: 1 }, { name: "user" });
  await c.invites.createIndex({ pgId: 1, emailKey: 1 }, { name: "pg_email", unique: true });
  await c.invites.createIndex({ emailKey: 1 }, { name: "email" });
  await c.invites.createIndex({ expiresAt: 1 }, { name: "ttl_expiresAt", expireAfterSeconds: 0 });
  await c.pgs.createIndex({ joinTokenHash: 1 }, { name: "join_token", unique: true, partialFilterExpression: { joinTokenHash: { $type: "string" } } });
  await c.pgs.createIndex({ kitchenTokenHash: 1 }, { name: "kitchen_token", unique: true, partialFilterExpression: { kitchenTokenHash: { $type: "string" } } });
  await c.rooms.createIndex({ pgId: 1, roomNo: 1 }, { name: "pg_roomNo", unique: true, partialFilterExpression: { archivedOn: { $exists: false } } });
  await c.tenants.createIndex({ pgId: 1, emailKey: 1 }, { name: "pg_email", unique: true, partialFilterExpression: { emailKey: { $type: "string" } } });
  await c.tenants.createIndex({ emailKey: 1 }, { name: "email", partialFilterExpression: { emailKey: { $type: "string" } } });
  await c.stays.createIndex({ pgId: 1, tenantId: 1, startDate: 1 }, { name: "pg_tenant_start" });
  await c.mealSkips.createIndex({ pgId: 1, tenantId: 1, date: 1, meal: 1 }, { name: "pg_tenant_date_meal", unique: true });
  await c.mealSkips.createIndex({ pgId: 1, date: 1 }, { name: "pg_date" });
  await c.absences.createIndex({ pgId: 1, tenantId: 1, from: 1 }, { name: "pg_tenant_from" });
  await c.charges.createIndex({ pgId: 1, tenantId: 1, dueDate: 1 }, { name: "pg_tenant_due" });
  await c.payments.createIndex({ pgId: 1, tenantId: 1, paidOn: 1 }, { name: "pg_tenant_paidOn" });
  await c.payments.createIndex({ pgId: 1, paidOn: -1 }, { name: "pg_paidOn" });
  await c.payments.createIndex({ pgId: 1, receiptNo: 1 }, { name: "pg_receiptNo", unique: true });
}
