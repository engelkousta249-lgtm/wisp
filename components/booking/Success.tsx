"use client";

import Link from "next/link";
import type { PublicBooking } from "@/lib/booking-public";
import { formatPrice } from "@/lib/services";
import { formatDayLong } from "@/lib/time";
import { CONTACT } from "@/lib/config";

/** Confirmation screen: animated check, summary, .ics + cancel link. */
export function Success({ booking, onReset }: { booking: PublicBooking; onReset: () => void }) {
  const group = booking.people.length > 1;
  return (
    <div className="py-4 text-center" role="status" aria-live="polite">
      <div className="relative mx-auto mb-8 h-24 w-24">
        <span aria-hidden className="success-glow absolute inset-0 rounded-full bg-glow/20 blur-2xl" />
        <svg viewBox="0 0 96 96" className="relative h-24 w-24" aria-hidden>
          <circle cx="48" cy="48" r="44" fill="none" stroke="currentColor" strokeWidth="1.5" pathLength={1} className="draw" style={{ ["--d" as string]: "0.8s" }} />
          <path d="M30 49l12 12 24-26" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="square" pathLength={1} className="draw" style={{ ["--d" as string]: "0.5s", ["--delay" as string]: "0.7s" }} />
        </svg>
      </div>

      <div className="success-text">
        <h3 className="font-display text-5xl uppercase leading-none sm:text-6xl">Τα λέμε σύντομα!</h3>
        <p className="mx-auto mt-3 max-w-sm text-fog">
          {group ? `Το ραντεβού για ${booking.people.length} άτομα επιβεβαιώθηκε.` : "Το ραντεβού σου επιβεβαιώθηκε."}{booking.email ? ` Στείλαμε τα στοιχεία στο ${booking.email}.` : ""}
        </p>

        {group && (
          <p className="mx-auto mt-6 max-w-md border border-glow/40 bg-glow/[0.06] px-4 py-3 text-[0.95rem] font-medium">{booking.planText}</p>
        )}

        <dl className="mx-auto mt-6 grid max-w-md gap-px border border-line bg-line text-left">
          {[
            ["Ημερομηνία", formatDayLong(booking.date)],
            ...(group
              ? booking.people.map((p) => [`${p.label} · ${p.time}`, `${p.services.map((s) => s.name).join(", ")} · ${p.barberName}`])
              : [
                  ["Ώρα", booking.time],
                  ["Barber", booking.barberName],
                  ["Υπηρεσίες", booking.people[0].services.map((s) => s.name).join(", ")],
                ]),
            [group ? "Σύνολο παρέας" : "Σύνολο", formatPrice(booking.totalPrice)],
            ["Διεύθυνση", `${CONTACT.addressLine}, ${CONTACT.city}`],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-6 bg-ink-2 px-4 py-3">
              <dt className="text-xs uppercase tracking-[0.18em] text-fog">{k}</dt>
              <dd className="text-right text-sm font-medium">{v}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <a
            href={`/api/ics/${booking.cancelToken}`}
            download
            className="inline-flex min-h-12 items-center gap-3 bg-fg px-6 text-[0.8rem] font-semibold uppercase tracking-[0.16em] text-ink hover:bg-white"
          >
            Προσθήκη στο ημερολόγιο
          </a>
          <Link
            href={`/akyrosi/${booking.cancelToken}`}
            className="inline-flex min-h-12 items-center border border-line-strong px-6 text-[0.8rem] font-semibold uppercase tracking-[0.16em] hover:border-fg"
          >
            Ακύρωση
          </Link>
        </div>
        <button type="button" onClick={onReset} className="mt-6 text-sm text-fog underline underline-offset-4 hover:text-fg">
          Νέα κράτηση
        </button>
      </div>
    </div>
  );
}
