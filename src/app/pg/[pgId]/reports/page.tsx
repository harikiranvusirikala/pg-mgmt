import { ChartColumnIcon } from "lucide-react";
import type { Metadata } from "next";
import { EmptyState, PageHeader } from "@/components/ui/blocks";
import { staffPage } from "../staff-page";

export const metadata: Metadata = { title: "Reports" };

/** Placeholder until build step 9, so the navigation never links to a missing page. */
export default staffPage(() => (
  <div className="grid gap-6">
    <PageHeader title="Reports" />
    <EmptyState icon={ChartColumnIcon} title="Coming soon" description="Occupancy, meal and collection charts arrive in the next update." />
  </div>
));
