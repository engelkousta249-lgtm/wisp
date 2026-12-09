export default function Loading() {
  const bar = "animate-pulse bg-white/[0.05]";
  return (
    <main className="mx-auto max-w-3xl px-4 pb-24 pt-3" aria-busy="true" aria-label="Φόρτωση">
      <header className="border-b border-line">
        <span className="font-display text-3xl tracking-[0.1em]">
          WISP
        </span>
        <div className="mt-1 h-11" />
      </header>
      <div className={`mt-4 h-12 ${bar}`} />
      <div className="mt-4 space-y-px">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className={`h-16 ${bar}`} />
        ))}
      </div>
    </main>
  );
}
