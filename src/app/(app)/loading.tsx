export default function Loading() {
  return (
    <div className="grid gap-6" aria-hidden>
      <div className="h-3 w-24 animate-pulse bg-muted" />
      <div className="h-14 w-2/3 animate-pulse bg-muted" />
      <div className="aspect-[4/3] animate-pulse bg-muted md:aspect-[16/9]" />
    </div>
  );
}
