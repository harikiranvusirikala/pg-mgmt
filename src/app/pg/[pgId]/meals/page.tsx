import { UtensilsIcon } from "lucide-react";
import type { Metadata } from "next";
import { EmptyState, PageHeader } from "@/components/ui/blocks";
import { staffPage } from "../staff-page";

export const metadata: Metadata = { title: "Meals" };

/** Placeholder until build step 7, so the navigation never links to a missing page. */
export default staffPage(() => (
  <div className="grid gap-6">
    <PageHeader title="Meals" />
    <EmptyState icon={UtensilsIcon} title="Coming soon" description="Today's meal counts, skips and the Kitchen link for the cook arrive in the next update." />
  </div>
));
