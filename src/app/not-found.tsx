import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-4 px-6 py-16">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="opacity-80">This page doesn&apos;t exist, or it has moved.</p>
      <Link href="/" className="underline underline-offset-4">
        Go to the home page
      </Link>
    </main>
  );
}
