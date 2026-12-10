import { Building2Icon, LinkIcon } from "lucide-react";
import type { Metadata } from "next";
import { ObjectId } from "mongodb";
import Link from "next/link";
import { Suspense } from "react";
import { SignInButton } from "@/components/auth/sign-in-button";
import { EmptyState } from "@/components/ui/blocks";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getDatabase } from "@/server/db";
import { collections } from "@/server/repositories/collections";
import { pgByLinkToken } from "@/server/repositories/pgs";
import { tenantForEmail } from "@/server/repositories/tenants";
import { getUser } from "@/server/session";
import { isLinkToken } from "@/server/tokens";
import { JoinForm } from "./join-form";

export const metadata: Metadata = { title: "Join", robots: { index: false, follow: false } };

/** A PG's Join link (F5). Public: it explains itself, offers sign-in, then the short form. */
export default function JoinPage({ params }: PageProps<"/join/[token]">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-4 py-12">
      <Suspense fallback={<Skeleton className="h-72" />}>
        <Join params={params} />
      </Suspense>
    </main>
  );
}

async function Join({ params }: Pick<PageProps<"/join/[token]">, "params">) {
  const { token } = await params;
  const user = await getUser();
  const { db } = await getDatabase();
  const pg = isLinkToken(token) ? await pgByLinkToken(db, "join", token) : null;
  if (!pg) {
    return <EmptyState icon={LinkIcon} heading="h1" title="This Join link doesn't work" description="It may have been replaced by a newer one. Ask the PG for the current link." />;
  }
  const pgId = pg._id.toHexString();
  const header = (
    <CardHeader>
      <span className="mb-2 flex size-11 items-center justify-center rounded-xl bg-brand text-primary-foreground shadow-sm">
        <Building2Icon className="size-5" aria-hidden />
      </span>
      {/* The page's heading: this card is the whole page. */}
      <h1 data-slot="card-title" className="text-xl leading-tight font-semibold">
        Join {pg.name}
      </h1>
      <CardDescription>Tell the PG who you are. They&apos;ll give you a room, and you can see your stay, meals and rent here.</CardDescription>
    </CardHeader>
  );

  if (!user) {
    return (
      <Card>
        {header}
        <CardContent className="grid gap-4">
          <SignInButton label="Continue with Google" returnTo={`/join/${token}`} />
          <p className="text-xs text-muted-foreground">Sign in with the Gmail you&apos;ll use for this PG.</p>
        </CardContent>
      </Card>
    );
  }

  const [membership, tenant] = await Promise.all([collections(db).memberships.findOne({ pgId: pg._id, userId: new ObjectId(user.id) }), tenantForEmail(db, pgId, user.email)]);
  if (membership) {
    return (
      <Card>
        {header}
        <CardContent>
          <Button asChild>
            <Link href={`/pg/${pgId}`}>You run this PG: open it</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }
  if (tenant && !tenant.dismissedAt) {
    return (
      <Card>
        {header}
        <CardContent>
          <Button asChild>
            <Link href={`/me/${pgId}`}>You&apos;ve joined: see your stay</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }
  return (
    <Card>
      {header}
      <CardContent>
        <JoinForm token={token} defaultName={user.name} email={user.email} />
      </CardContent>
    </Card>
  );
}
