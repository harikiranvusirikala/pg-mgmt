import { UsersIcon } from "lucide-react";
import type { Metadata } from "next";
import { EmptyState, PageHeader } from "@/components/ui/blocks";
import { staffPage } from "../staff-page";

export const metadata: Metadata = { title: "Tenants" };

/** Placeholder until build step 6, so the navigation never links to a missing page. */
export default staffPage(() => (
  <div className="grid gap-6">
    <PageHeader title="Tenants" />
    <EmptyState icon={UsersIcon} title="Coming soon" description="Tenants, the Join link, check-in and check-out arrive in the next update." />
  </div>
));
