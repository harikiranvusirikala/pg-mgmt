"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-4 px-6 py-16">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="opacity-80">Please try again. If it keeps happening, reload the page.</p>
      <button type="button" onClick={reset} className="self-start underline underline-offset-4">
        Try again
      </button>
    </main>
  );
}
