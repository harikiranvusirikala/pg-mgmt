import { Building2Icon, ChevronRightIcon, HomeIcon, MailIcon } from "lucide-react";
import Link from "next/link";
import { SimpleHeader } from "@/components/shell/simple-header";
import { Badge } from "@/components/ui/badge";
import { EmptyState, PageHeader } from "@/components/ui/blocks";
import { Card, CardContent } from "@/components/ui/card";
import { getDatabase } from "@/server/db";
import { invitesForEmail } from "@/server/repositories/members";
import { pgsForUser } from "@/server/repositories/pgs";
import { tenanciesForEmail } from "@/server/repositories/tenants";
import { requireUser } from "@/server/session";
import { CreatePgDialog, InviteActions } from "./forms";

/** The signed-in home (F1): invites, the PGs I run, and (step 6) where I stay. */
export async function Dashboard({ searchParams }: { searchParams: Promise<{ create?: string }> }) {
  const user = await requireUser();
  const { db } = await getDatabase();
  const [pgs, invites, stays, { create }] = await Promise.all([pgsForUser(db, user.id), invitesForEmail(db, user.email), tenanciesForEmail(db, user.email), searchParams]);
  return (
    <div className="flex min-h-dvh flex-col">
      <SimpleHeader user={user} />
      <main className="mx-auto grid w-full max-w-5xl gap-8 px-4 py-8 pb-16">
        <PageHeader title={`Welcome, ${user.name.split(" ")[0]}`} description="The PGs you run, where you stay, and invites waiting for you." />

        {invites.length > 0 && (
          <section aria-labelledby="invites" className="grid gap-3">
            <h2 id="invites" className="text-lg font-semibold">
              Invites
            </h2>
            {invites.map((invite) => (
              <Card key={invite.id} className="py-4">
                <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <MailIcon className="hidden size-5 text-muted-foreground sm:block" aria-hidden />
                  <p className="flex-1">
                    <span className="font-medium">{invite.invitedBy}</span> invited you to help run <span className="font-medium">{invite.pgName}</span> as an admin.
                  </p>
                  <InviteActions inviteId={invite.id} pgName={invite.pgName} />
                </CardContent>
              </Card>
            ))}
          </section>
        )}

        {stays.length > 0 && (
          <section aria-labelledby="where-i-stay" className="grid gap-3">
            <h2 id="where-i-stay" className="text-lg font-semibold">
              Where I stay
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {stays.map((s) => (
                <Link
                  key={s.tenantId}
                  href={`/me/${s.pgId}`}
                  className="group flex items-center gap-3 rounded-xl border bg-card p-5 shadow-xs outline-none transition-colors hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  <span className="flex size-10 items-center justify-center rounded-lg bg-brand-soft text-primary">
                    <HomeIcon className="size-5" aria-hidden />
                  </span>
                  <span className="flex-1 font-semibold">{s.pgName}</span>
                  <ChevronRightIcon className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
                </Link>
              ))}
            </div>
          </section>
        )}

        <section aria-labelledby="my-pgs" className="grid gap-3">
          <h2 id="my-pgs" className="text-lg font-semibold">
            PGs I manage
          </h2>
          {pgs.length === 0 ? (
            <EmptyState
              icon={Building2Icon}
              title="No PGs yet"
              description="Create one to add rooms, tenants and rent. You can run more than one PG."
              action={<CreatePgDialog defaultOpen={create === "1"} />}
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {pgs.map((pg) => (
                <Link
                  key={pg.id}
                  href={`/pg/${pg.id}`}
                  className="group flex min-h-32 flex-col justify-between gap-3 rounded-xl border bg-card p-5 shadow-xs outline-none transition-colors hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex size-10 items-center justify-center rounded-lg bg-brand-soft text-primary">
                      <Building2Icon className="size-5" aria-hidden />
                    </span>
                    <Badge variant={pg.role === "owner" ? "default" : "secondary"}>{pg.role === "owner" ? "Owner" : "Admin"}</Badge>
                  </div>
                  <span className="flex items-center gap-1 font-semibold">
                    {pg.name}
                    <ChevronRightIcon className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </span>
                </Link>
              ))}
              <CreatePgDialog trigger="card" defaultOpen={create === "1"} />
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
