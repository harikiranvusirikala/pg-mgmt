import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/blocks";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { canRemoveMember } from "@/domain/roles";
import { listInvites, listMembers } from "@/server/repositories/members";
import { staffPage } from "../staff-page";
import { CutoffsForm, DeletePg, RentRulesForm, GeneralForm, InviteAdminForm, LeavePg, MemberRow, RevokeInviteButton, TransferOwnership } from "./forms";

export const metadata: Metadata = { title: "Settings" };

export default staffPage(async ({ db, pg, pgId, role, user }) => {
  const [members, invites] = await Promise.all([listMembers(db, pgId), listInvites(db, pgId)]);
  const isOwner = role === "owner";
  return (
    <div className="grid grid-cols-1 gap-6">
      <PageHeader title="Settings" description={pg.name} />

      <Card id="general">
        <CardHeader>
          <CardTitle>General</CardTitle>
        </CardHeader>
        <CardContent>
          <GeneralForm pgId={pgId} name={pg.name} address={pg.address} upiId={pg.upi?.id} payeeName={pg.upi?.payeeName} />
        </CardContent>
      </Card>

      <Card id="rent">
        <CardHeader>
          <CardTitle>Rent rules</CardTitle>
          <CardDescription>Rent is worked out from each stay&apos;s monthly rent and these rules.</CardDescription>
        </CardHeader>
        <CardContent>
          <RentRulesForm pgId={pgId} rules={pg.rentRules} />
        </CardContent>
      </Card>

      <Card id="meals">
        <CardHeader>
          <CardTitle>Meal cut-offs</CardTitle>
          <CardDescription>After these times tenants can&apos;t change that meal, so the cook&apos;s count is final. Admins still can.</CardDescription>
        </CardHeader>
        <CardContent>
          <CutoffsForm pgId={pgId} cutoffs={pg.mealCutoffs} />
        </CardContent>
      </Card>

      <Card id="admins">
        <CardHeader>
          <CardTitle>Admins</CardTitle>
          <CardDescription>Admins can do everything except transfer ownership and delete the PG.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-5">
          <ul className="divide-y" aria-label="People">
            {members.map((m) => (
              <MemberRow key={m.userId} pgId={pgId} member={m} isMe={m.userId === user.id} canRemove={canRemoveMember({ userId: user.id, role }, m)} />
            ))}
          </ul>
          {invites.length > 0 && (
            <div className="grid grid-cols-1 gap-2">
              <h3 className="text-sm font-medium text-muted-foreground">Invites waiting</h3>
              <ul className="divide-y rounded-lg border" aria-label="Invites waiting">
                {invites.map((i) => (
                  <li key={i.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                    <span className="min-w-0 flex-1 truncate">{i.email}</span>
                    <RevokeInviteButton pgId={pgId} inviteId={i.id} email={i.email} />
                  </li>
                ))}
              </ul>
            </div>
          )}
          <InviteAdminForm pgId={pgId} />
        </CardContent>
      </Card>

      {isOwner && (
        <Card id="ownership">
          <CardHeader>
            <CardTitle>Ownership</CardTitle>
            <CardDescription>Hand this PG to one of its admins.</CardDescription>
          </CardHeader>
          <CardContent>
            <TransferOwnership pgId={pgId} pgName={pg.name} admins={members.filter((m) => m.role === "admin").map(({ userId, name }) => ({ userId, name }))} />
          </CardContent>
        </Card>
      )}

      <Card id="danger-zone" className="border-destructive/40">
        <CardHeader>
          <CardTitle className="text-destructive">Danger zone</CardTitle>
          <CardDescription>{isOwner ? "Deleting removes everything in this PG, for everyone." : "Leave if you no longer help run this PG."}</CardDescription>
        </CardHeader>
        <CardContent>{isOwner ? <DeletePg pgId={pgId} pgName={pg.name} /> : <LeavePg pgId={pgId} pgName={pg.name} />}</CardContent>
      </Card>
    </div>
  );
});
