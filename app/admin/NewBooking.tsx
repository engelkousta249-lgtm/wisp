"use client";

import { useRef, useState } from "react";
import type { Barber } from "@/lib/barbers";
import { MAX_PARTY_SIZE } from "@/lib/config";
import { computeTotals, formatPrice, type Service } from "@/lib/services";
import { addDays, formatDayAdmin } from "@/lib/time";
import { SlotPicker } from "./SlotPicker";
import { Confirm, Sheet, chip, field, label, primary } from "./ui";

export type NewBookingInput = {
  date: string;
  time: string;
  barberId: string;
  serviceIds: string[];
  party: number;
  firstName: string;
  phone: string;
  note: string;
  force: boolean;
};

type Props = {
  initialDate: string;
  initialTime?: string | null;
  today: string;
  maxDate: string;
  defaultBarber: string;
  barbers: Barber[];
  services: Service[];
  onClose: () => void;
  onSubmit: (input: NewBookingInput) => void;
};

/** Name + time + save: three taps. Everything else has a sensible default. */
export function NewBooking({ initialDate, initialTime = null, today, maxDate, defaultBarber, barbers, services, onClose, onSubmit }: Props) {
  const [firstName, setFirstName] = useState("");
  const [phone, setPhone] = useState("");
  const [party, setParty] = useState(1);
  const [barberId, setBarberId] = useState(defaultBarber);
  const [serviceIds, setServiceIds] = useState<string[]>([services[0].id]);
  const [date, setDate] = useState(initialDate);
  const [time, setTime] = useState<string | null>(initialTime);
  const [force, setForce] = useState(false);
  const [ask, setAsk] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [showNote, setShowNote] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  const totals = computeTotals(serviceIds, services);
  const toggle = (id: string) => setServiceIds((s) => (s.includes(id) ? (s.length > 1 ? s.filter((x) => x !== id) : s) : [...s, id]));
  const pickDay = (d: string) => {
    setDate(d);
    setTime(null);
    setForce(false);
  };

  const save = () => {
    if (!firstName.trim()) {
      setError("Γράψε όνομα.");
      nameRef.current?.focus();
      return;
    }
    if (!time) return setError("Διάλεξε ώρα.");
    onSubmit({ date, time, barberId, serviceIds, party, firstName: firstName.trim(), phone, note, force });
  };

  return (
    <Sheet
      title="Νέο ραντεβού"
      onClose={onClose}
      side
      footer={
        <div className="flex items-center gap-3">
          <p className="min-w-0 flex-1 truncate text-base text-fog">
            {time ? `${formatDayAdmin(date)} · ${time}` : "Διάλεξε ώρα"}
            {party > 1 && ` · ${party} άτομα`} · {formatPrice(totals.price * party)}
          </p>
          <button type="button" onClick={save} className={`${primary} shrink-0`}>
            Αποθήκευση
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        <label className="block">
          <span className={label}>Όνομα *</span>
          <input
            ref={nameRef}
            autoFocus
            value={firstName}
            onChange={(e) => {
              setFirstName(e.target.value);
              setError(null);
            }}
            maxLength={40}
            autoComplete="off"
            enterKeyHint="next"
            className={`${field} text-lg`}
          />
        </label>
        <label className="block">
          <span className={label}>Τηλέφωνο (προαιρετικό)</span>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" maxLength={16} autoComplete="off" className={field} />
        </label>

        <fieldset>
          <legend className={label}>Άτομα</legend>
          <div className="mt-1.5 grid grid-cols-4 gap-2">
            {Array.from({ length: MAX_PARTY_SIZE }, (_, i) => i + 1).map((n) => (
              <button key={n} type="button" onClick={() => setParty(n)} aria-pressed={party === n} className={chip(party === n)}>
                {n}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className={label}>Κουρέας</legend>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {[{ id: "any", name: "Οποιοσδήποτε" }, ...barbers].map((b) => (
              <button key={b.id} type="button" onClick={() => setBarberId(b.id)} aria-pressed={barberId === b.id} className={chip(barberId === b.id)}>
                {b.name}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className={label}>Υπηρεσίες{party > 1 ? " (ίδιες για όλους)" : ""}</legend>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {services.map((s) => (
              <button key={s.id} type="button" onClick={() => toggle(s.id)} aria-pressed={serviceIds.includes(s.id)} className={chip(serviceIds.includes(s.id))}>
                {s.short ?? s.name} · {formatPrice(s.price)}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className={label}>Μέρα</legend>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => pickDay(today)} aria-pressed={date === today} className={chip(date === today)}>
              Σήμερα
            </button>
            <button type="button" onClick={() => pickDay(addDays(today, 1))} aria-pressed={date === addDays(today, 1)} className={chip(date === addDays(today, 1))}>
              Αύριο
            </button>
            <input
              type="date"
              value={date}
              min={today}
              max={maxDate}
              onChange={(e) => e.target.value && pickDay(e.target.value)}
              aria-label="Άλλη μέρα"
              className="h-11 border border-line bg-ink px-3 text-base [color-scheme:dark]"
            />
          </div>
          <p className="mt-1.5 text-base text-fog">{formatDayAdmin(date)}</p>
        </fieldset>

        <fieldset>
          <legend className={label}>Ώρα</legend>
          <div className="mt-1.5">
            <SlotPicker
              date={date}
              choice={barberId}
              party={party}
              value={time}
              onPick={(t, full) => {
                setError(null);
                if (full) return setAsk(t);
                setForce(false);
                setTime(t);
              }}
            />
          </div>
          {force && time && <p className="mt-2 text-base text-accent">Επιπλέον άτομο στις {time} (πάνω από 2/2).</p>}
        </fieldset>

        {showNote ? (
          <label className="block">
            <span className={label}>Σημείωση</span>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} rows={2} className={`${field} h-auto py-2`} />
          </label>
        ) : (
          <button type="button" onClick={() => setShowNote(true)} className="min-h-11 text-base text-fog underline underline-offset-4">
            + Σημείωση
          </button>
        )}

        {error && (
          <p role="alert" className="border border-danger/40 bg-danger/10 px-3 py-2 text-base text-danger">
            {error}
          </p>
        )}
      </div>

      {ask && (
        <Confirm
          text="Η ώρα είναι γεμάτη (2/2). Να μπει κι άλλος;"
          detail={`${formatDayAdmin(date)} · ${ask}`}
          yes="Ναι, να μπει"
          onYes={() => {
            setTime(ask);
            setForce(true);
            setAsk(null);
          }}
          onNo={() => setAsk(null)}
        />
      )}
    </Sheet>
  );
}
