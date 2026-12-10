import type { Metadata } from "next";
import { today } from "@/domain/dates";
import { staysForPg } from "@/server/repositories/stays";
import { listTenants } from "@/server/repositories/tenants";
import { duesForPg } from "@/server/repositories/money";
import { staffPage } from "../staff-page";
import { roomOptions } from "./room-options";
import { TenantsBoard } from "./tenants-board";

export const metadata: Metadata = { title: "Tenants" };

/** Current, waiting and past tenants (F5–F7), and the PG's Join link. */
export default staffPage(async ({ db, pgId, pg }) => {
  const day = today();
  const [tenants, stays, dues] = await Promise.all([listTenants(db, pgId, day), staysForPg(db, pgId), duesForPg(db, pgId, pg.rentRules, day)]);
  const dueOf = new Map(dues.map((d) => [d.tenantId, d]));
  const withDues = tenants.map((t) => ({ ...t, due: dueOf.get(t.id)?.due ?? 0, nextDueDate: dueOf.get(t.id)?.nextDueDate ?? undefined }));
  return <TenantsBoard pgId={pgId} pgName={pg.name} joinToken={pg.joinToken} tenants={withDues} rooms={await roomOptions(db, pgId, stays, day)} today={day} rentRules={pg.rentRules} />;
}, "manageTenants");
