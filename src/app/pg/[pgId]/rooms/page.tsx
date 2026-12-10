import { DoorOpenIcon } from "lucide-react";
import type { Metadata } from "next";
import { EmptyState, PageHeader } from "@/components/ui/blocks";
import { staffPage } from "../staff-page";

export const metadata: Metadata = { title: "Rooms" };

/** Placeholder until build step 5, so the navigation never links to a missing page. */
export default staffPage(() => (
  <div className="grid gap-6">
    <PageHeader title="Rooms" />
    <EmptyState icon={DoorOpenIcon} title="Coming soon" description="Rooms by floor, who is in each bed, and adding rooms arrive in the next update." />
  </div>
));
