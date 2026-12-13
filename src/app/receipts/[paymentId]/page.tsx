import { ArrowLeftIcon, Building2Icon } from "lucide-react";
import { ObjectId } from "mongodb";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { UpiLogo } from "@/components/money/upi-logo";
import { NoAccess } from "@/components/shell/no-access";
import { Badge } from "@/components/ui/badge";
import { DateText, Money } from "@/components/ui/blocks";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { receiptText, whatsappLink } from "@/domain/share";
import { getDatabase } from "@/server/db";
import { emailKey } from "@/server/email";
import { InvalidIdError } from "@/server/ids";
import { collections } from "@/server/repositories/collections";
import { paymentForReceipt } from "@/server/repositories/money";
import { requireUser } from "@/server/session";
import { ReceiptActions } from "./receipt-actions";

export const metadata: Metadata = { title: "Receipt", robots: { index: false, follow: false } };

const METHOD: Record<string, string> = { cash: "Cash", upi: "UPI", bank: "Bank transfer", other: "Other" };

/** A printable receipt (F9): for the PG's staff, or the tenant it belongs to. */
export default function ReceiptPage({ params }: PageProps<"/receipts/[paymentId]">) {
  return (
    <main className="mx-auto grid w-full max-w-lg gap-4 px-4 py-8 print:max-w-none print:p-0">
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Receipt params={params} />
      </Suspense>
    </main>
  );
}

async function Receipt({ params }: Pick<PageProps<"/receipts/[paymentId]">, "params">) {
  const { paymentId } = await params;
  const user = await requireUser();
  const { db } = await getDatabase();
  const found = await paymentForReceipt(db, paymentId).catch((error) => {
    if (error instanceof InvalidIdError) return null;
    throw error;
  });
  if (!found) return <NoAccess />;
  const { payment, pg, tenant } = found;
  const staff = await collections(db).memberships.findOne({ pgId: pg._id, userId: new ObjectId(user.id) });
  const isTenant = !!tenant.emailKey && tenant.emailKey === emailKey(user.email);
  if (!staff && !isTenant) return <NoAccess />;

  const refund = payment.direction === "out";
  const back = staff ? `/pg/${pg._id.toHexString()}/tenants/${tenant._id.toHexString()}` : `/me/${pg._id.toHexString()}`;
  const share = whatsappLink(receiptText({ receiptNo: payment.receiptNo, name: tenant.name, amount: payment.amount, paidOn: payment.paidOn, method: METHOD[payment.method], pgName: pg.name, refund }), staff ? tenant.phone : undefined);

  return (
    <>
      <Link href={back} className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground print:hidden">
        <ArrowLeftIcon className="size-4" aria-hidden /> Back
      </Link>
      <Card className="gap-6 py-6 print:border-0 print:shadow-none">
        <CardContent className="grid gap-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-lg bg-brand text-primary-foreground print:hidden">
                <Building2Icon className="size-5" aria-hidden />
              </span>
              <div>
                <p className="font-semibold">{pg.name}</p>
                {pg.address && <p className="text-xs text-muted-foreground">{pg.address}</p>}
              </div>
            </div>
            {payment.voidedAt && <Badge variant="destructive">Voided</Badge>}
          </div>
          <div>
            <h1 className="text-sm font-medium text-muted-foreground">{refund ? "Refund" : "Receipt"} {payment.receiptNo}</h1>
            <p className={payment.voidedAt ? "text-4xl font-semibold line-through" : "text-4xl font-semibold"}>
              <Money paise={payment.amount} />
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-muted-foreground">{refund ? "Paid to" : "Received from"}</dt>
              <dd className="font-medium">{tenant.name}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Date</dt>
              <dd className="font-medium">
                <DateText date={payment.paidOn} />
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Method</dt>
              <dd className="font-medium">{payment.method === "upi" ? <UpiLogo className="h-5" /> : METHOD[payment.method]}</dd>
            </div>
            {payment.reference && (
              <div>
                <dt className="text-muted-foreground">Reference</dt>
                <dd className="font-medium break-all">{payment.reference}</dd>
              </div>
            )}
            {payment.note && (
              <div className="col-span-2">
                <dt className="text-muted-foreground">Note</dt>
                <dd>{payment.note}</dd>
              </div>
            )}
            {payment.voidedAt && (
              <div className="col-span-2">
                <dt className="text-muted-foreground">Voided because</dt>
                <dd>{payment.voidReason}</dd>
              </div>
            )}
          </dl>
        </CardContent>
      </Card>
      <ReceiptActions share={share} />
    </>
  );
}
