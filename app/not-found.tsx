import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-[100svh] place-items-center bg-ink px-6 text-center">
      <div>
        <p className="font-display text-[clamp(7rem,30vw,16rem)] leading-none text-outline">404</p>
        <p className="mt-4 text-fog">Αυτή η σελίδα δεν υπάρχει (ή κουρεύτηκε).</p>
        <Link href="/" className="mt-8 inline-block border-b border-fg pb-1 text-sm font-semibold uppercase tracking-[0.18em]">
          Αρχική →
        </Link>
      </div>
    </main>
  );
}
