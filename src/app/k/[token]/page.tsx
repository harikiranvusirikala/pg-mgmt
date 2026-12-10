import { ChefHatIcon, LinkIcon } from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { MealCounts } from "@/components/meals/meal-counts";
import { DateText, EmptyState } from "@/components/ui/blocks";
import { Skeleton } from "@/components/ui/skeleton";
import { addDays, today } from "@/domain/dates";
import { mealCounts } from "@/domain/meals";
import { getDatabase } from "@/server/db";
import { mealFacts } from "@/server/repositories/meals";
import { pgByLinkToken } from "@/server/repositories/pgs";
import { isLinkToken } from "@/server/tokens";
import { AutoRefresh } from "./auto-refresh";

export const metadata: Metadata = { title: "Kitchen", robots: { index: false, follow: false } };

/** The cook's Kitchen link (§7): counts only, no names, phones or money; no sign-in. */
export default function KitchenPage({ params }: PageProps<"/k/[token]">) {
  return (
    <main className="mx-auto grid w-full max-w-xl gap-6 px-4 py-8">
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Kitchen params={params} />
      </Suspense>
    </main>
  );
}

async function Kitchen({ params }: Pick<PageProps<"/k/[token]">, "params">) {
  const { token } = await params;
  await connection();
  const { db } = await getDatabase();
  const pg = isLinkToken(token) ? await pgByLinkToken(db, "kitchen", token) : null;
  if (!pg) return <EmptyState icon={LinkIcon} heading="h1" title="This Kitchen link doesn't work" description="It may have been replaced by a newer one. Ask the PG for the current link." />;
  const now = new Date();
  const day = today(now);
  const tomorrow = addDays(day, 1);
  const facts = await mealFacts(db, pg._id.toHexString(), day, tomorrow);
  return (
    <>
      <AutoRefresh seconds={60} />
      <header className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-xl bg-brand text-primary-foreground shadow-sm">
          <ChefHatIcon className="size-5" aria-hidden />
        </span>
        <div>
          <h1 className="text-xl font-semibold">{pg.name}: kitchen</h1>
          <p className="text-sm text-muted-foreground">Updates by itself every minute.</p>
        </div>
      </header>
      {[day, tomorrow].map((date) => (
        <section key={date} aria-labelledby={`k-${date}`} className="grid gap-3">
          <h2 id={`k-${date}`} className="text-lg font-semibold">
            {date === day ? "Today" : "Tomorrow"} · <DateText date={date} weekday />
          </h2>
          <MealCounts date={date} counts={mealCounts(facts, date)} cutoffs={pg.mealCutoffs} now={now} large />
        </section>
      ))}
    </>
  );
}
