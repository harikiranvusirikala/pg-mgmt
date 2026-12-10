"use client";

import { LogOutIcon } from "lucide-react";
import { AccountMenu } from "@/components/shell/account-menu";
import { AppShell } from "@/components/shell/app-shell";
import { PgSwitcher } from "@/components/shell/pg-switcher";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { MOCK_PG, MOCK_PGS, MOCK_USER } from "../mock";
import { ComingSoon, TenantsMock, TodayMock } from "./mock-pages";

export function ShellMock({ segment, title }: { segment: string; title: string }) {
  return (
    <AppShell
      basePath="/dev/app"
      switcher={<PgSwitcher current={MOCK_PG} pgs={MOCK_PGS} />}
      account={
        <AccountMenu user={MOCK_USER}>
          <DropdownMenuItem>
            <LogOutIcon /> Sign out
          </DropdownMenuItem>
        </AccountMenu>
      }
    >
      {segment === "" ? <TodayMock /> : segment === "tenants" ? <TenantsMock /> : <ComingSoon page={title} />}
    </AppShell>
  );
}
