"use client";

import { useState } from "react";
import { BARBERS } from "@/lib/barbers";
import { addDays, formatDayMed, fromMinutes } from "@/lib/time";
import { MonthCalendar } from "./MonthCalendar";
import { Sheet, chip, field, label, primary } from "./ui";

export type BlockInput = { barber: string; date: string; toDate: string; allDay: boolean; from: string; to: string; reason: string };

// 24h, 30-minute steps (the slot size): "07:00" … "24:00". Never the device's AM/PM picker.
const TIMES = Array.from({ length: (24 - 7) * 2 + 1 }, (_, i) => fromMinutes(7 * 60 + i * 30));
const REASONS = ["Ρεπό", "Διάλειμμα", "Άδεια", "Γιατρός"];

/** Time off for a barber or the whole shop: one day or a range, whole day or hours. */
export function BlockSheet({
  initialDate,
  today,
  defaultBarber,
  onClose,
  onSubmit,
}: {
  initialDate: string;
  today: string;
  defaultBarber: string;
  onClose: () => void;
  onSubmit: (input: BlockInput) => void;
}) {
  const start = initialDate < today ? today : initialDate;
  const [barber, setBarber] = useState(defaultBarber === "any" ? "all" : defaultBarber);
  const [from, setFrom] = useState(start);
  const [to, setTo] = useState(start);
  const [cursor, setCursor] = useState(start);
  const [allDay, setAllDay] = useState(false);
  const [t1, setT1] = useState("14:00");
  const [t2, setT2] = useState("15:00");
  const [reason, setReason] = useState("");
  const timeOk = allDay || t2 > t1;

  // First tap = single day; a later tap extends to a range; tapping again restarts.
  const pick = (d: string) => {
    if (from === to && d > from && d <= addDays(from, 61)) setTo(d);
    else {
      setFrom(d);
      setTo(d);
    }
  };
  const inRange = (d: string) => d >= from && d <= to;
  const who = barber === "all" ? "Όλο το κατάστημα" : BARBERS.find((b) => b.id === barber)?.name;
  const days = from === to ? formatDayMed(from) : `${formatDayMed(from)} – ${formatDayMed(to)}`;

  return (
    <Sheet
      title="Κλείσιμο ώρας / Ρεπό"
      onClose={onClose}
      footer={
        <>
          <p className="mb-2 text-center text-base text-fog">
            {who} · {days} · {allDay ? "όλη μέρα" : `${t1}–${t2}`}
          </p>
          <button
            type="button"
            disabled={!timeOk}
            onClick={() => onSubmit({ barber, date: from, toDate: to, allDay, from: t1, to: t2, reason: reason.trim() })}
            className={`${primary} w-full`}
          >
            Αποθήκευση
          </button>
        </>
      }
    >
      <div className="space-y-5">
        <fieldset>
          <legend className={label}>Ποιος</legend>
          <div className="mt-1.5 flex flex-wrap gap-2">
            <button type="button" onClick={() => setBarber("all")} className={chip(barber === "all")}>
              Κατάστημα
            </button>
            {BARBERS.map((b) => (
              <button key={b.id} type="button" onClick={() => setBarber(b.id)} className={chip(barber === b.id)}>
                {b.name}
              </button>
            ))}
          </div>
        </fieldset>

        <div>
          <p className={label}>
            Ημέρες · <span className="text-fg normal-case tracking-normal">{days}</span>
          </p>
          <p className="mt-0.5 text-base text-fog">Πάτα μία μέρα, ή δύο για διάστημα.</p>
          <div className="mt-2 border border-line p-2">
            <MonthCalendar
              compact
              selected={from}
              today={today}
              cursor={cursor}
              onCursor={setCursor}
              min={today}
              onSelect={pick}
              highlight={inRange}
            />
          </div>
          {from !== to && <p className="mt-1 text-base text-fog">Έως: {formatDayMed(to)}</p>}
        </div>

        <label className="flex min-h-11 items-center gap-3 text-base">
          <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} className="h-5 w-5 accent-white" /> Όλη μέρα (ρεπό / άδεια)
        </label>

        {!allDay && (
          <div className="grid grid-cols-2 gap-3">
            <label className={label}>
              Από
              <select value={t1} onChange={(e) => setT1(e.target.value)} className={`${field} tabular-nums`}>
                {TIMES.slice(0, -1).map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </label>
            <label className={label}>
              Έως
              <select value={t2} onChange={(e) => setT2(e.target.value)} className={`${field} tabular-nums`}>
                {TIMES.slice(1).map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </label>
            {!timeOk && <p className="col-span-2 text-base text-danger">Η ώρα λήξης πρέπει να είναι μετά την έναρξη.</p>}
          </div>
        )}

        <div>
          <label className={label}>
            Λόγος (προαιρετικό)
            <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={120} className={field} />
          </label>
          <div className="mt-2 flex flex-wrap gap-2">
            {REASONS.map((r) => (
              <button key={r} type="button" onClick={() => setReason(r)} className="min-h-11 border border-line px-3 text-base text-fog">
                {r}
              </button>
            ))}
          </div>
        </div>
        <p className="text-base text-fog">Τα υπάρχοντα ραντεβού δεν ακυρώνονται αυτόματα. Έλεγξέ τα στη λίστα.</p>
      </div>
    </Sheet>
  );
}
