"use client";

import { useState } from "react";
import type { Barber } from "@/lib/barbers";
import { phaseOf } from "@/lib/admin-day";
import { displayName } from "@/lib/booking-public";
import { formatPrice } from "@/lib/services";
import { athensDay, athensTime, formatDayAdmin } from "@/lib/time";
import type { AdminBooking } from "@/lib/types";
import { rowName } from "./Schedule";
import { SlotPicker } from "./SlotPicker";
import { Confirm, Sheet, barberDot, chip, label, primary, secondary } from "./ui";

export type DetailHandlers = {
  status: (b: AdminBooking, to: "completed" | "no_show" | "confirmed") => void;
  cancel: (b: AdminBooking, scope: "one" | "group", notify: boolean) => void;
  /** Resolves "full" when the slot is 2/2 (the sheet then asks to overbook). */
  move: (b: AdminBooking, date: string, time: string, barberId: string, force: boolean) => Promise<"ok" | "full" | "error">;
  remove: (b: AdminBooking) => void;
};

type Props = {
  booking: AdminBooking;
  /** Everyone of the same group on the day (seat order), including this one. */
  group: AdminBooking[];
  barbers: Barber[];
  nowMs: number;
  handlers: DetailHandlers;
  onSelect: (b: AdminBooking) => void;
  onClose: () => void;
};

const STATUS: Record<ReturnType<typeof phaseOf>, string> = {
  upcoming: "Επιβεβαιωμένο",
  now: "Τώρα",
  done: "Ήρθε ✓",
  noshow: "Δεν ήρθε",
  cancelled: "Ακυρώθηκε",
};

const fmtPhone = (p: string) => p.replace(/^(\d{3})(\d{3})(\d{4})$/, "$1 $2 $3");

export function BookingDetails({ booking: b, group, barbers, nowMs, handlers, onSelect, onClose }: Props) {
  const [mode, setMode] = useState<null | "move" | "cancel">(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [moveBarber, setMoveBarber] = useState(b.barberId);
  const [moveDate, setMoveDate] = useState(athensDay(new Date(b.startAt)));
  const [askFull, setAskFull] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notify, setNotify] = useState(true);

  const idx = barbers.findIndex((x) => x.id === b.barberId);
  const barber = barbers[idx]?.name ?? b.barberId;
  const phase = phaseOf(b, nowMs);
  const time = athensTime(new Date(b.startAt));
  const day = athensDay(new Date(b.startAt));
  const live = group.filter((x) => x.status !== "cancelled");
  const isGroup = group.length > 1;
  const pending = Boolean(b.pending);

  const move = async (t: string, force: boolean) => {
    setBusy(true);
    const r = await handlers.move(b, moveDate, t, moveBarber, force);
    setBusy(false);
    if (r === "full") setAskFull(t);
    else if (r === "ok") setMode(null);
  };

  const rows: [string, React.ReactNode][] = [
    ["Ώρα", `${formatDayAdmin(day)} · ${time}`],
    [
      "Κουρέας",
      <span key="b" className="inline-flex items-center gap-2">
        <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${barberDot(idx)}`} />
        {barber}
      </span>,
    ],
    ["Υπηρεσίες", b.services.map((s) => s.name).join(" + ")],
    ["Τιμή", formatPrice(b.totalPrice)],
    ["Κατάσταση", STATUS[phase]],
  ];
  if (b.note) rows.push(["Σημείωση", b.note]);

  return (
    <Sheet title={displayName(b.firstName, b.lastName)} onClose={onClose} side>
      <div className="space-y-4">
        {b.phone ? (
          <a href={`tel:${b.phone}`} className="flex min-h-14 items-center justify-center gap-3 border border-line-strong text-xl font-semibold tabular-nums active:bg-white/5">
            <span aria-hidden>📞</span> {fmtPhone(b.phone)}
          </a>
        ) : (
          <p className="text-base text-fog">Χωρίς τηλέφωνο</p>
        )}

        <dl className="divide-y divide-line border-y border-line">
          {rows.map(([k, v]) => (
            <div key={k} className="flex items-start justify-between gap-4 py-2.5">
              <dt className="shrink-0 text-base text-fog">{k}</dt>
              <dd className="text-right text-base">{v}</dd>
            </div>
          ))}
        </dl>

        {isGroup && (
          <section>
            <h3 className={label}>
              Ομάδα · {live.length}
              {live.length !== group.length && ` (${group.length - live.length} ακυρωμένο)`}
            </h3>
            <ul className="mt-1.5 divide-y divide-line border border-line">
              {group.map((m) => {
                const i = barbers.findIndex((x) => x.id === m.barberId);
                return (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => onSelect(m)}
                      aria-current={m.id === b.id}
                      className={`flex min-h-12 w-full items-center gap-3 px-3 text-left ${m.id === b.id ? "bg-white/[0.06]" : "active:bg-white/5"}`}
                    >
                      <span className="w-14 font-condensed text-lg font-extrabold tabular-nums">{athensTime(new Date(m.startAt))}</span>
                      <span aria-hidden className={`h-2.5 w-2.5 shrink-0 rounded-full ${barberDot(i)}`} />
                      <span className={`min-w-0 flex-1 truncate text-base ${m.status === "cancelled" ? "text-fog line-through" : ""}`}>
                        {rowName(m)} · {m.services.map((s) => s.name).join(" + ")}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {phase !== "cancelled" && !pending && mode === null && (
          <div className="grid grid-cols-2 gap-2">
            {phase === "done" && b.status === "completed" ? (
              <button type="button" onClick={() => handlers.status(b, "confirmed")} className={secondary}>
                Αναίρεση «Ήρθε»
              </button>
            ) : phase === "noshow" ? (
              <button type="button" onClick={() => handlers.status(b, "confirmed")} className={secondary}>
                Αναίρεση «Δεν ήρθε»
              </button>
            ) : (
              <button type="button" onClick={() => handlers.status(b, "completed")} className={primary}>
                Ήρθε ✓
              </button>
            )}
            {phase !== "noshow" && (
              <button type="button" onClick={() => handlers.status(b, "no_show")} className={secondary}>
                Δεν ήρθε
              </button>
            )}
            {b.status === "confirmed" && (
              <>
                <button type="button" onClick={() => setMode("move")} className={secondary}>
                  Αλλαγή ώρας
                </button>
                <button type="button" onClick={() => setMode("cancel")} className={`${secondary} text-danger`}>
                  Ακύρωση
                </button>
              </>
            )}
          </div>
        )}

        {mode === "move" && (
          <section className="space-y-3 border border-line p-3">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Αλλαγή ώρας</h3>
              <button type="button" onClick={() => setMode(null)} className="min-h-11 px-2 text-base text-fog">
                Άκυρο
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {barbers.map((x) => (
                <button key={x.id} type="button" onClick={() => setMoveBarber(x.id)} aria-pressed={moveBarber === x.id} className={chip(moveBarber === x.id)}>
                  {x.name}
                </button>
              ))}
              <input
                type="date"
                value={moveDate}
                onChange={(e) => e.target.value && setMoveDate(e.target.value)}
                aria-label="Μέρα"
                className="h-11 border border-line bg-ink px-3 text-base [color-scheme:dark]"
              />
            </div>
            <SlotPicker
              date={moveDate}
              choice={moveBarber}
              party={1}
              value={moveDate === day && moveBarber === b.barberId ? time : null}
              exclude={moveDate === day ? { time, barberId: b.barberId } : undefined}
              onPick={(t, full) => (busy ? undefined : full ? setAskFull(t) : void move(t, false))}
            />
          </section>
        )}

        {mode === "cancel" && (
          <section className="space-y-3 border border-danger/40 p-3">
            <h3 className="text-lg font-semibold">Ακύρωση ραντεβού</h3>
            {b.email && (
              <label className="flex min-h-11 items-center gap-3 text-base">
                <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="h-5 w-5 accent-[#3ddc97]" />
                Ενημέρωση πελάτη με email
              </label>
            )}
            <div className="grid gap-2">
              {isGroup && live.length > 1 && (
                <button type="button" onClick={() => handlers.cancel(b, "group", notify)} className="flex min-h-12 items-center justify-center bg-danger px-4 text-base font-bold text-ink">
                  Όλη η ομάδα ({live.length})
                </button>
              )}
              <button
                type="button"
                onClick={() => handlers.cancel(b, "one", notify)}
                className={isGroup && live.length > 1 ? `${secondary} text-danger` : "flex min-h-12 items-center justify-center bg-danger px-4 text-base font-bold text-ink"}
              >
                {isGroup && live.length > 1 ? "Μόνο αυτό το άτομο" : "Ναι, ακύρωση"}
              </button>
              <button type="button" onClick={() => setMode(null)} className="min-h-11 text-base text-fog">
                Όχι
              </button>
            </div>
          </section>
        )}

        {!pending && (
          <button type="button" onClick={() => setConfirmDelete(true)} className="mt-2 min-h-11 w-full text-base text-fog underline underline-offset-4">
            Διαγραφή ραντεβού
          </button>
        )}
      </div>

      {askFull && (
        <Confirm
          text="Η ώρα είναι γεμάτη (2/2). Να μπει κι άλλος;"
          detail={`${formatDayAdmin(moveDate)} · ${askFull}`}
          yes="Ναι, να μπει"
          onYes={() => {
            const t = askFull;
            setAskFull(null);
            void move(t, true);
          }}
          onNo={() => setAskFull(null)}
        />
      )}
      {confirmDelete && (
        <Confirm
          text="Οριστική διαγραφή;"
          detail="Το ραντεβού σβήνεται και δεν αναιρείται. Για απλή ακύρωση πάτα «Ακύρωση»."
          yes="Διαγραφή"
          danger
          onYes={() => {
            setConfirmDelete(false);
            handlers.remove(b);
          }}
          onNo={() => setConfirmDelete(false)}
        />
      )}
    </Sheet>
  );
}
