import { ListSkeleton } from "./AdminApp";

/** Instant skeleton on first load (login, opening the app). */
export default function AdminLoading() {
  const bar = "animate-pulse bg-white/[0.05]";
  return (
    <main className="mx-auto max-w-6xl px-4 pb-24 pt-2 md:px-8" aria-busy="true" aria-label="Φόρτωση">
      <header className="flex h-14 items-center border-b border-line">
        <span className="font-display text-3xl tracking-[0.1em]">WISP</span>
      </header>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className={`h-[5.5rem] ${bar}`} />
        ))}
      </div>
      <div className={`mt-3 h-36 ${bar}`} />
      <div className={`mt-4 h-12 ${bar}`} />
      <ListSkeleton />
    </main>
  );
}
