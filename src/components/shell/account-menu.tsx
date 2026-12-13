"use client";

import type * as React from "react";
import { ThemeChoices } from "@/components/theme/theme-menu";
import { useThemeChoice } from "@/components/theme/theme";
import { initials } from "@/domain/initials";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/misc";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface AccountUser {
  name: string;
  email: string;
  image?: string | null;
}

/**
 * The account button (Google photo or initials; the name is for screen readers) opening "Account":
 * who is signed in, the theme (Day, Night, Follow device), then `children`, such as Sign out.
 */
export function AccountMenu({ user, children }: { user: AccountUser; children?: React.ReactNode }) {
  const theme = useThemeChoice();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
        <UserAvatar user={user} className="size-8 pointer-coarse:size-10" />
        <span className="sr-only">{user.name}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64" aria-label="Account">
        <DropdownMenuLabel className="grid gap-0.5">
          <span className="truncate text-sm text-foreground">{user.name}</span>
          <span className="truncate font-normal">{user.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>Theme</DropdownMenuLabel>
        <ThemeChoices value={theme} />
        {children && <DropdownMenuSeparator />}
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function UserAvatar({ user, className }: { user: Pick<AccountUser, "name" | "image">; className?: string }) {
  return (
    <Avatar className={className}>
      {user.image && <AvatarImage src={user.image} alt="" referrerPolicy="no-referrer" />}
      <AvatarFallback>{initials(user.name)}</AvatarFallback>
    </Avatar>
  );
}
