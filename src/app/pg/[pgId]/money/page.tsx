import { IndianRupeeIcon } from "lucide-react";
import type { Metadata } from "next";
import { EmptyState, PageHeader } from "@/components/ui/blocks";
import { staffPage } from "../staff-page";

export const metadata: Metadata = { title: "Money" };

/** Placeholder until build step 8, so the navigation never links to a missing page. */
export default staffPage(() => (
  <div className="grid gap-6">
    <PageHeader title="Money" />
    <EmptyState icon={IndianRupeeIcon} title="Coming soon" description="Rent, dues, payments and receipts arrive in the next update." />
  </div>
));
