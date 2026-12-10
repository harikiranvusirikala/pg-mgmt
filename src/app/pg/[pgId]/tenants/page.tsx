import type { Metadata } from "next";
import { today } from "@/domain/dates";
import { staysForPg } from "@/server/repositories/stays";
import { listTenants } from "@/server/repositories/tenants";
import { staffPage } from "../staff-page";
import { roomOptions } from "./room-options";
import { TenantsBoard } from "./tenants-board";

export const metadata: Metadata = { title: "Tenants" };

/** Current, waiting and past tenants (F5–F7), and the PG's Join link. */
export default staffPage(async ({ db, pgId, pg }) => {
  const day = today();
  const [tenants, stays] = await Promise.all([listTenants(db, pgId, day), staysForPg(db, pgId)]);
  return <TenantsBoard pgId={pgId} pgName={pg.name} joinToken={pg.joinToken} tenants={tenants} rooms={await roomOptions(db, pgId, stays, day)} today={day} />;
}, "manageTenants");
