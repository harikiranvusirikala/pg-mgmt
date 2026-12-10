import { Building2Icon } from "lucide-react";
import Link from "next/link";
import { AccountMenu } from "@/components/shell/account-menu";
import { SignOutItem } from "@/components/auth/sign-out-item";
import { ThemeMenu } from "@/components/theme/theme-menu";
import { EmptyState, PageHeader } from "@/components/ui/blocks";
import { requireUser } from "@/server/session";

/** The signed-in home (F1). PGs, invites and "Where I stay" arrive in steps 4 and 6. */
export async function Dashboard() {
  const user = await requireUser();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-2 px-4">
          <Link href="/dashboard" className="flex items-center gap-2 rounded-md px-1 font-semibold tracking-tight">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Building2Icon className="size-4.5" aria-hidden />
            </span>
            PG Manager
          </Link>
          <div className="ml-auto flex items-center gap-1">
            <ThemeMenu />
            <AccountMenu user={user}>
              <SignOutItem />
            </AccountMenu>
          </div>
        </div>
      </header>
      <main className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-8">
        <PageHeader title={`Welcome, ${user.name.split(" ")[0]}`} description="Your PGs and where you stay." />
        <EmptyState icon={Building2Icon} title="No PGs yet" description="Creating a PG arrives in the next build step." />
      </main>
    </div>
  );
}
