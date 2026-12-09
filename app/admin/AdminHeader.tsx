"use client";

import Link from "next/link";
import { useState } from "react";
import { logout } from "./actions";
import { NotifyCard } from "./Notifications";
import { Sheet } from "./ui";

const MENU = [
  { href: "/admin", label: "Ραντεβού" },
  { href: "/admin/customers", label: "Πελάτες" },
  { href: "/admin/blocks", label: "Ρεπό & κλείσιμο ωρών" },
  { href: "/admin/summary", label: "Σύνοψη" },
  { href: "/admin/settings", label: "Ρυθμίσεις" },
] as const;

type Props = {
  /** Sub-pages show their name and a way back. */
  title?: string;
  unseen?: number;
  /** Called when the bell opens (clears the badge). */
  onBell?: () => void;
  vapidKey?: string | null;
};

/** "WISP" + 🔔 + ⚙️. Everything else lives behind ⚙️. */
export function AdminHeader({ title, unseen = 0, onBell, vapidKey = null }: Props) {
  const [open, setOpen] = useState<null | "menu" | "bell">(null);
  const icon = "relative grid h-12 w-12 place-items-center text-fg active:bg-white/5";
  return (
    <header className="flex items-center justify-between gap-2 border-b border-line pb-2">
      <div className="flex min-w-0 items-center gap-3">
        {title && (
          <Link href="/admin" className="grid h-12 w-10 place-items-center text-2xl text-fog" aria-label="Πίσω στα ραντεβού">
            ‹
          </Link>
        )}
        <Link href="/admin" className="font-display text-3xl tracking-[0.1em]">
          WISP
        </Link>
        {title && <span className="truncate text-lg font-semibold text-fog">{title}</span>}
      </div>
      <div className="flex items-center">
        <button
          type="button"
          onClick={() => {
            onBell?.();
            setOpen("bell");
          }}
          className={icon}
          aria-label={unseen ? `${unseen} νέες ειδοποιήσεις` : "Ειδοποιήσεις"}
        >
          <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8" />
            <path d="M10.3 20a1.9 1.9 0 0 0 3.4 0" />
          </svg>
          {unseen > 0 && (
            <span className="absolute right-1 top-1 grid h-6 min-w-6 place-items-center rounded-full bg-danger px-1 text-base font-bold leading-none text-ink">{unseen}</span>
          )}
        </button>
        <button type="button" onClick={() => setOpen("menu")} className={icon} aria-label="Μενού">
          <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
          </svg>
        </button>
      </div>

      {open === "menu" && (
        <Sheet title="Μενού" onClose={() => setOpen(null)} side>
          <nav className="-mx-4 -my-4 divide-y divide-line" aria-label="Ενότητες">
            {MENU.map((m) => (
              <Link key={m.href} href={m.href} onClick={() => setOpen(null)} className="flex min-h-14 items-center justify-between px-4 text-lg font-semibold active:bg-white/5">
                {m.label} <span aria-hidden className="text-fog">›</span>
              </Link>
            ))}
            <form action={logout}>
              <button className="flex min-h-14 w-full items-center px-4 text-lg text-fog active:bg-white/5">Έξοδος</button>
            </form>
          </nav>
        </Sheet>
      )}
      {open === "bell" && (
        <Sheet title="Ειδοποιήσεις" onClose={() => setOpen(null)} side>
          <div className="space-y-4">
            <NotifyCard vapidKey={vapidKey} panel />
            <p className="text-base text-fog">
              Με ανοιχτή την εφαρμογή ακούγεται ήχος σε κάθε νέο ραντεβού ή ακύρωση. Με ενεργές ειδοποιήσεις έρχονται και με το κινητό κλειδωμένο.
            </p>
            <Link href="/admin" onClick={() => setOpen(null)} className="flex min-h-12 items-center justify-center border border-line-strong text-base font-semibold">
              Πρόγραμμα σήμερα
            </Link>
          </div>
        </Sheet>
      )}
    </header>
  );
}
