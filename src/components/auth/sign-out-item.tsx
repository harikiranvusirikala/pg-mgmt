"use client";

import { LogOutIcon } from "lucide-react";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { authClient } from "./auth-client";

/** "Sign out" in the account menu: ends the session, then a full page load of the landing page. */
export function SignOutItem() {
  return (
    <DropdownMenuItem
      onSelect={async () => {
        await authClient.signOut();
        location.replace("/"); // a full load, and the signed-in page leaves the Back history
      }}
    >
      <LogOutIcon /> Sign out
    </DropdownMenuItem>
  );
}
