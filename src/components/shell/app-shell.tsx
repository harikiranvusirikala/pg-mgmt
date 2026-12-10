"use client";

import { Building2Icon, EllipsisIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type * as React from "react";
import { useState } from "react";
import { ThemeMenu, ThemeSegmented } from "@/components/theme/theme-menu";
import { Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { isActive, navHref, STAFF_NAV } from "./nav";

/**
 * The frame of a PG's staff pages: a sidebar from `lg` (1024 px); below it, a header and a bottom
 * tab bar (Today, Tenants, Meals, Money, More). `switcher` is the PG switcher, `account` the account
 * menu; both are drawn by the page so they can come from the server.
 */
export function AppShell({
  basePath,
  switcher,
  account,
  children,
}: {
  basePath: string;
  switcher: React.ReactNode;
  account: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-4 border-r bg-brand-wash px-3 py-4 lg:flex">
        <Brand />
        <div className="px-1">{switcher}</div>
        <nav aria-label="PG pages" className="grid gap-0.5">
          {STAFF_NAV.map((item) => {
            const active = isActive(pathname, basePath, item.segment);
            return (
              <Link
                key={item.segment}
                href={navHref(basePath, item.segment)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-9 items-center gap-3 rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  active && "bg-brand-soft text-foreground hover:bg-brand-soft hover:text-foreground [&>svg]:text-primary",
                )}
              >
                <item.icon className="size-4" aria-hidden />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col">
        <header className="sticky top-0 z-40 border-b bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur supports-[backdrop-filter]:bg-background/70">
          <div className="flex h-14 items-center gap-2 px-4 lg:px-8">
            <div className="lg:hidden">
              <Brand compact />
            </div>
            <div className="min-w-0 flex-1 lg:hidden">{switcher}</div>
            <div className="ml-auto flex items-center gap-1">
              <div className="hidden md:block">
                <ThemeMenu />
              </div>
              {account}
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-[calc(6rem+env(safe-area-inset-bottom))] lg:px-8 lg:pb-10">{children}</main>
      </div>

      <BottomBar basePath={basePath} pathname={pathname} />
    </div>
  );
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      href="/dashboard"
      className="flex items-center gap-2 rounded-md px-2 py-1 font-semibold tracking-tight outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <span className="flex size-8 items-center justify-center rounded-lg bg-brand text-primary-foreground shadow-sm">
        <Building2Icon className="size-4.5" aria-hidden />
      </span>
      <span className={cn(compact && "sr-only")}>PG Manager</span>
    </Link>
  );
}

function BottomBar({ basePath, pathname }: { basePath: string; pathname: string }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const more = STAFF_NAV.filter((item) => !item.primary);
  const moreActive = more.some((item) => isActive(pathname, basePath, item.segment));
  const tab =
    "flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium text-muted-foreground outline-none focus-visible:bg-accent aria-[current=page]:text-primary";

  return (
    <nav
      aria-label="PG pages"
      className="fixed inset-x-0 bottom-0 z-40 flex border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      {STAFF_NAV.filter((item) => item.primary).map((item) => (
        <Link
          key={item.segment}
          href={navHref(basePath, item.segment)}
          aria-current={isActive(pathname, basePath, item.segment) ? "page" : undefined}
          className={cn(tab, "min-h-14")}
        >
          <item.icon className="size-5" aria-hidden />
          {item.label}
        </Link>
      ))}
      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetTrigger className={cn(tab, "min-h-14")} aria-current={moreActive ? "page" : undefined}>
          <EllipsisIcon className="size-5" aria-hidden />
          More
        </SheetTrigger>
        <SheetContent side="bottom" aria-describedby={undefined}>
          <SheetHeader>
            <SheetTitle>More</SheetTitle>
          </SheetHeader>
          <SheetBody className="grid gap-1">
            {more.map((item) => (
              <Link
                key={item.segment}
                href={navHref(basePath, item.segment)}
                onClick={() => setMoreOpen(false)}
                aria-current={isActive(pathname, basePath, item.segment) ? "page" : undefined}
                className="flex min-h-12 items-center gap-3 rounded-md px-3 font-medium outline-none hover:bg-accent focus-visible:bg-accent aria-[current=page]:bg-secondary aria-[current=page]:text-secondary-foreground"
              >
                <item.icon className="size-5 text-muted-foreground" aria-hidden />
                {item.label}
              </Link>
            ))}
            <div className="mt-3 border-t pt-3 md:hidden">
              <p className="px-3 pb-2 text-xs font-medium text-muted-foreground">Theme</p>
              <ThemeSegmented />
            </div>
          </SheetBody>
        </SheetContent>
      </Sheet>
    </nav>
  );
}
