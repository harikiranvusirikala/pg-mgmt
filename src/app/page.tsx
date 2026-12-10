import { Building2Icon } from "lucide-react";
import { Suspense } from "react";
import { SignInButton, SignInError } from "@/components/auth/sign-in-button";

/** The landing page (static). The full page for search engines comes in step 10. */
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-6 px-6 py-16">
      <span className="flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
        <Building2Icon className="size-6" aria-hidden />
      </span>
      <div className="grid gap-3">
        <h1 className="text-4xl font-semibold tracking-tight">PG Manager</h1>
        <p className="text-lg text-muted-foreground">
          Rooms, tenants, rent and the cook&apos;s daily meal count, for paying-guest accommodation.
        </p>
      </div>
      <div className="flex flex-col items-start gap-3">
        <SignInButton />
        <Suspense>
          <SignInError />
        </Suspense>
      </div>
    </main>
  );
}
