import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Dashboard } from "./dashboard";

export const metadata: Metadata = { title: "Your PGs" };

export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <Dashboard searchParams={searchParams as Promise<{ create?: string }>} />
    </Suspense>
  );
}

function DashboardLoading() {
  return (
    <div className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-8" role="status" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-8 w-48" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
      </div>
    </div>
  );
}
