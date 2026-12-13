import type { ReactNode } from "react";
import { Suspense } from "react";
import { SignOutItem } from "@/components/auth/sign-out-item";
import { AccountMenu } from "@/components/shell/account-menu";
import { AppShell } from "@/components/shell/app-shell";
import { NoAccess } from "@/components/shell/no-access";
import { PgSwitcher } from "@/components/shell/pg-switcher";
import { savePhoneTabsAction } from "@/components/shell/tab-bar-actions";
import { Skeleton } from "@/components/ui/skeleton";
import type { StaffAction } from "@/domain/roles";
import { noAccessToNull, requireRole } from "@/server/permissions";
import { pgsForUser } from "@/server/repositories/pgs";
import { phoneTabsFor } from "@/server/repositories/user-settings";

export type StaffContext = Awaited<ReturnType<typeof requireRole>>;

/**
 * A PG's staff page (§8): checks the role inside <Suspense> (every page checks for itself, never a
 * layout), then draws the shell around `render`'s content. No access looks the same for every case.
 */
export function staffPage<P extends { pgId: string } = { pgId: string }>(render: (ctx: StaffContext, params: P) => ReactNode | Promise<ReactNode>, action: StaffAction = "viewPg") {
  return function StaffPage({ params }: { params: Promise<P> }) {
    return (
      <Suspense fallback={<PageLoading />}>
        <Frame params={params} action={action} render={render as (ctx: StaffContext, params: { pgId: string }) => ReactNode | Promise<ReactNode>} />
      </Suspense>
    );
  };
}

async function Frame({ params, action, render }: { params: Promise<{ pgId: string }>; action: StaffAction; render: (ctx: StaffContext, params: { pgId: string }) => ReactNode | Promise<ReactNode> }) {
  const resolved = await params;
  const { pgId } = resolved;
  const access = await requireRole(pgId, action).catch(noAccessToNull);
  if (!access) return <NoAccess />;
  const ctx: StaffContext = access;
  const [pgs, tabs, content] = await Promise.all([pgsForUser(access.db, access.user.id), phoneTabsFor(access.db, access.user.id), render(ctx, resolved)]);
  return (
    <AppShell
      basePath={`/pg/${pgId}`}
      tabs={tabs}
      saveTabs={savePhoneTabsAction}
      switcher={<PgSwitcher current={{ id: pgId, name: access.pg.name }} pgs={pgs} />}
      account={
        <AccountMenu user={access.user}>
          <SignOutItem />
        </AccountMenu>
      }
    >
      {content}
    </AppShell>
  );
}

function PageLoading() {
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-8 lg:px-8" role="status" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-8 w-40" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
      <Skeleton className="h-64" />
    </div>
  );
}
