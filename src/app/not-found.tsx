import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-full max-w-lg flex-col justify-center px-5 py-20">
      <p className="text-[11px] tracking-[0.22em] text-muted-foreground uppercase">Missing</p>
      <h1 className="mt-3 font-serif text-5xl tracking-tight">That page isn&apos;t here.</h1>
      <Link href="/" className="mt-6 text-sm underline-offset-4 hover:underline">
        Back to the pact
      </Link>
    </main>
  );
}
