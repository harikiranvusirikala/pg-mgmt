import { ShieldXIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/blocks";

/** The same page whether the PG doesn't exist or isn't yours (§8). */
export function NoAccess() {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-16">
      <EmptyState
        icon={ShieldXIcon}
        heading="h1"
        title="You don't have access to this PG"
        description="Ask its owner or an admin to invite your Gmail address, then open the invite from your PGs."
        action={
          <Button asChild variant="outline">
            <Link href="/dashboard">Go to your PGs</Link>
          </Button>
        }
      />
    </main>
  );
}
