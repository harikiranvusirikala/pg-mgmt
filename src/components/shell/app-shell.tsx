"use client";

import { ArrowDownIcon, ArrowUpIcon, Building2Icon, EllipsisIcon, MinusIcon, PlusIcon, SlidersHorizontalIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type * as React from "react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { FormState } from "@/components/ui/form-message";
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { DEFAULT_PHONE_TABS, isActive, navHref, PHONE_TAB_CHOICES, splitNav, STAFF_NAV, type NavItem } from "./nav";

/**
 * The frame of a PG's staff pages: a sidebar from `lg` (1024 px); below it, a header and a bottom
 * tab bar (Today, the user's three tabs, More). `switcher` is the PG switcher, `account` the account
 * menu (with the theme); both are drawn by the page so they can come from the server. `tabs` are the
 * user's saved tabs, and `saveTabs` saves new ones (without it, as in the gallery, they last until reload).
 */
export function AppShell({
  basePath,
  switcher,
  account,
  tabs = DEFAULT_PHONE_TABS,
  saveTabs,
  children,
}: {
  basePath: string;
  switcher: React.ReactNode;
  account: React.ReactNode;
  tabs?: string[];
  saveTabs?: (tabs: string[]) => Promise<FormState>;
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
            <div className="ml-auto flex items-center gap-1">{account}</div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-[calc(6rem+env(safe-area-inset-bottom))] lg:px-8 lg:pb-10">{children}</main>
      </div>

      <BottomBar basePath={basePath} pathname={pathname} savedTabs={tabs} saveTabs={saveTabs} />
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

function BottomBar({ basePath, pathname, savedTabs, saveTabs }: { basePath: string; pathname: string; savedTabs: string[]; saveTabs?: (tabs: string[]) => Promise<FormState> }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [arranging, setArranging] = useState(false);
  const [tabs, setTabs] = useState(savedTabs);
  const { bar, more } = splitNav(tabs);
  const moreActive = more.some((item) => isActive(pathname, basePath, item.segment));
  const tab =
    "flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium text-muted-foreground outline-none focus-visible:bg-accent aria-[current=page]:text-primary";

  async function save(next: string[]) {
    const previous = tabs;
    setTabs(next); // at once; put back if the save fails
    setMoreOpen(false);
    setArranging(false);
    const result = await saveTabs?.(next);
    if (result?.error) {
      setTabs(previous);
      toast.error(result.error);
    } else toast.success("Tab bar saved.");
  }

  return (
    <nav
      aria-label="PG pages"
      className="fixed inset-x-0 bottom-0 z-40 flex border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      {bar.map((item) => (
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
      <Sheet
        open={moreOpen}
        onOpenChange={(open) => {
          setMoreOpen(open);
          if (!open) setArranging(false);
        }}
      >
        <SheetTrigger className={cn(tab, "min-h-14")} aria-current={moreActive ? "page" : undefined}>
          <EllipsisIcon className="size-5" aria-hidden />
          More
        </SheetTrigger>
        {arranging ? (
          <ArrangeTabs key={tabs.join()} tabs={tabs} onSave={save} onCancel={() => setArranging(false)} />
        ) : (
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
              <button
                type="button"
                onClick={() => setArranging(true)}
                className="mt-2 flex min-h-12 items-center gap-3 rounded-md border-t px-3 pt-2 text-sm font-medium text-muted-foreground outline-none hover:bg-accent focus-visible:bg-accent"
              >
                <SlidersHorizontalIcon className="size-5" aria-hidden />
                Arrange the tab bar
              </button>
            </SheetBody>
          </SheetContent>
        )}
      </Sheet>
    </nav>
  );
}

/**
 * Choosing the tab bar: Today stays first; the user picks PHONE_TAB_CHOICES other pages and their
 * order. Pages not chosen stay under More.
 */
function ArrangeTabs({ tabs, onSave, onCancel }: { tabs: string[]; onSave: (tabs: string[]) => Promise<void>; onCancel: () => void }) {
  const [chosen, setChosen] = useState(tabs);
  const [pending, startTransition] = useTransition();
  const item = (segment: string) => STAFF_NAV.find((i) => i.segment === segment)!;
  const others = STAFF_NAV.filter((i) => i.segment && !chosen.includes(i.segment));
  const full = chosen.length === PHONE_TAB_CHOICES;
  const move = (index: number, by: -1 | 1) =>
    setChosen((c) => {
      const next = [...c];
      [next[index], next[index + by]] = [next[index + by], next[index]];
      return next;
    });
  const row = "flex min-h-11 items-center gap-3 rounded-md px-3";

  return (
    <SheetContent side="bottom">
      <SheetHeader>
        <SheetTitle>Arrange the tab bar</SheetTitle>
        <SheetDescription>
          Today stays first. Pick {PHONE_TAB_CHOICES} more; top to bottom is left to right. Only you see this.
        </SheetDescription>
      </SheetHeader>
      <SheetBody className="grid content-start gap-3 overflow-y-auto">
        <section aria-labelledby="tabs-chosen" className="grid gap-1">
          <h3 id="tabs-chosen" className="px-3 text-xs font-medium text-muted-foreground">
            In the tab bar ({chosen.length + 1} of {PHONE_TAB_CHOICES + 1})
          </h3>
          <ol className="grid gap-0.5" aria-labelledby="tabs-chosen">
            <li className={cn(row, "bg-muted/60 text-muted-foreground")}>
              <TabLabel item={item("")} />
              <span className="text-xs">Always first</span>
            </li>
            {chosen.map((segment, index) => (
              <li key={segment} className={cn(row, "bg-muted/60 pr-1")}>
                <TabLabel item={item(segment)} />
                <Button type="button" variant="ghost" size="icon-sm" disabled={index === 0} onClick={() => move(index, -1)} aria-label={`Move ${item(segment).label} up`}>
                  <ArrowUpIcon />
                </Button>
                <Button type="button" variant="ghost" size="icon-sm" disabled={index === chosen.length - 1} onClick={() => move(index, 1)} aria-label={`Move ${item(segment).label} down`}>
                  <ArrowDownIcon />
                </Button>
                <Button type="button" variant="ghost" size="icon-sm" onClick={() => setChosen((c) => c.filter((s) => s !== segment))} aria-label={`Remove ${item(segment).label} from the tab bar`}>
                  <MinusIcon />
                </Button>
              </li>
            ))}
          </ol>
        </section>
        <section aria-labelledby="tabs-more" className="grid gap-1">
          <h3 id="tabs-more" className="px-3 text-xs font-medium text-muted-foreground">
            Under More
          </h3>
          <ul className="grid gap-0.5" aria-labelledby="tabs-more">
            {others.map((other) => (
              <li key={other.segment} className={cn(row, "pr-1")}>
                <TabLabel item={other} />
                <Button type="button" variant="ghost" size="icon-sm" disabled={full} onClick={() => setChosen((c) => [...c, other.segment])} aria-label={`Add ${other.label} to the tab bar`}>
                  <PlusIcon />
                </Button>
              </li>
            ))}
          </ul>
          {full && <p className="px-3 text-xs text-muted-foreground">To add another page, remove one from the tab bar first.</p>}
        </section>
      </SheetBody>
      <SheetFooter className="flex-row items-center justify-end pt-3">
        <Button type="button" variant="ghost" className="mr-auto" onClick={() => setChosen(DEFAULT_PHONE_TABS)} title="Tenants, Rooms, Money">
          Reset
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="button" disabled={!full || pending} onClick={() => startTransition(() => onSave(chosen))}>
          Save tab bar
        </Button>
      </SheetFooter>
    </SheetContent>
  );
}

function TabLabel({ item }: { item: NavItem }) {
  return (
    <span className="flex flex-1 items-center gap-3 font-medium">
      <item.icon className="size-5 text-muted-foreground" aria-hidden />
      {item.label}
    </span>
  );
}
