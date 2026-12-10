import { Building2Icon } from "lucide-react";
import Link from "next/link";
import { SignOutItem } from "@/components/auth/sign-out-item";
import { ThemeMenu } from "@/components/theme/theme-menu";
import { AccountMenu, type AccountUser } from "./account-menu";

/** The header of pages outside a PG's staff shell: the dashboard and a tenant's own page. */
export function SimpleHeader({ user }: { user: AccountUser }) {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-2 px-4">
        <Link href="/dashboard" className="flex items-center gap-2 rounded-md px-1 font-semibold tracking-tight">
          <span className="flex size-8 items-center justify-center rounded-lg bg-brand text-primary-foreground shadow-sm">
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
  );
}
