import { CheckCircle2Icon, CircleIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { DateText, PageHeader } from "@/components/ui/blocks";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { today } from "@/domain/dates";
import { collections } from "@/server/repositories/collections";
import { staffPage } from "./staff-page";

export const metadata: Metadata = { title: "Today" };

/** Today (F2's empty state; the full page comes in step 9). */
export default staffPage(async ({ db, pg, pgId }) => {
  const rooms = await collections(db).rooms.countDocuments({ pgId: pg._id, archivedOn: { $exists: false } });
  const steps = [
    { done: rooms > 0, label: "Add your rooms", href: `/pg/${pgId}/rooms` },
    { done: !!pg.joinTokenHash, label: "Share the Join link with tenants", href: `/pg/${pgId}/tenants` },
    { done: !!pg.upi, label: "Add your UPI ID for rent", href: `/pg/${pgId}/settings#general` },
    { done: !!pg.kitchenTokenHash, label: "Give the cook the Kitchen link", href: `/pg/${pgId}/meals` },
  ];
  return (
    <div className="grid gap-6">
      <PageHeader title="Today" description={<DateText date={today()} weekday />} />
      {steps.some((s) => !s.done) && (
        <Card aria-labelledby="get-started">
          <CardHeader>
            <CardTitle id="get-started">Get started</CardTitle>
            <CardDescription>A few things to set up {pg.name}.</CardDescription>
          </CardHeader>
          <CardContent>
            <ol className="grid gap-1">
              {steps.map((s) => (
                <li key={s.label}>
                  <Link href={s.href} className="flex min-h-11 items-center gap-3 rounded-md px-2 hover:bg-accent">
                    {s.done ? <CheckCircle2Icon className="size-5 text-success" aria-label="Done" /> : <CircleIcon className="size-5 text-muted-foreground" aria-label="To do" />}
                    <span className={s.done ? "text-muted-foreground line-through" : "font-medium"}>{s.label}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}
    </div>
  );
});
