"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-full max-w-lg flex-col justify-center px-5 py-20">
      <p className="text-[11px] tracking-[0.22em] text-muted-foreground uppercase">Something stalled</p>
      <h1 className="mt-3 font-serif text-5xl tracking-tight">Try that again.</h1>
      <button type="button" onClick={reset} className="mt-6 w-fit text-sm underline-offset-4 hover:underline">
        Retry
      </button>
    </main>
  );
}
