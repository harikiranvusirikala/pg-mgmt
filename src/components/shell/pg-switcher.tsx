"use client";

import { CheckIcon, ChevronsUpDownIcon, LayoutGridIcon, PlusIcon } from "lucide-react";
import Link from "next/link";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface PgSummary {
  id: string;
  name: string;
}

/** The current PG's name; opens "Your PGs" to switch, see all, or create one. */
export function PgSwitcher({ current, pgs }: { current: PgSummary; pgs: PgSummary[] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex h-9 w-full min-w-0 items-center gap-2 rounded-md px-2 text-left text-sm font-semibold outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:bg-accent pointer-coarse:h-11 lg:border lg:bg-background lg:shadow-xs">
        <span className="truncate">{current.name}</span>
        <ChevronsUpDownIcon className="ml-auto size-4 shrink-0 text-muted-foreground" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64" aria-label="Your PGs">
        <DropdownMenuLabel>Your PGs</DropdownMenuLabel>
        {pgs.map((pg) => (
          <DropdownMenuItem key={pg.id} asChild>
            <Link href={`/pg/${pg.id}`} aria-current={pg.id === current.id ? "true" : undefined}>
              <span className="truncate">{pg.name}</span>
              {pg.id === current.id && <CheckIcon className="ml-auto" aria-hidden />}
            </Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/dashboard">
            <LayoutGridIcon /> All PGs
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/dashboard?create=1">
            <PlusIcon /> Create a PG
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
