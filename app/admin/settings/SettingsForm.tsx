"use client";

import { useState } from "react";
import type { Weekday } from "@/lib/config";
import type { ShopSettings } from "@/lib/shop-settings";
import { fromMinutes, WEEKDAYS_LONG } from "@/lib/time";
import { saveSettingsAdmin } from "../actions";
import { AdminHeader } from "../AdminHeader";
import { NotifyCard } from "../Notifications";
import { Spinner, ToastProvider, chip, field, primary, useToast } from "../ui";

type Props = {
  initial: ShopSettings;
  barbers: { id: string; name: string }[];
  services: { id: string; name: string }[];
  vapidKey: string | null;
};

const DAYS = [0, 1, 2, 3, 4, 5, 6] as Weekday[];
const SHORT = ["Δε", "Τρ", "Τε", "Πε", "Πα", "Σα", "Κυ"];
// Half-hour steps, 06:00–24:00 (24h, never AM/PM).
const TIMES = Array.from({ length: 37 }, (_, i) => fromMinutes(6 * 60 + i * 30));

export function SettingsForm(props: Props) {
  return (
    <ToastProvider>
      <Form {...props} />
    </ToastProvider>
  );
}

function Form({ initial, barbers, services, vapidKey }: Props) {
  const toast = useToast();
  const [s, setS] = useState<ShopSettings>(initial);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const edit = (fn: (x: ShopSettings) => ShopSettings) => {
    setS(fn);
    setDirty(true);
  };

  const setHours = (d: Weekday, v: { open: string; close: string } | null) =>
    edit((x) => ({ ...x, hours: { ...x.hours, [d]: v ? [v] : null } }));
  const toggleDay = (barber: string, d: Weekday) =>
    edit((x) => {
      const cur = x.workDays[barber] ?? [];
      return { ...x, workDays: { ...x.workDays, [barber]: cur.includes(d) ? cur.filter((y) => y !== d) : [...cur, d].sort() } };
    });

  const save = async () => {
    setBusy(true);
    const res = await saveSettingsAdmin(s);
    setBusy(false);
    if (!res.ok) return toast(res.error, "error");
    setDirty(false);
    toast("✓ Αποθηκεύτηκε. Το site ενημερώθηκε.");
  };

  return (
    <main className="mx-auto max-w-3xl px-4 pb-32 pt-2 text-base">
      <AdminHeader title="Ρυθμίσεις" vapidKey={vapidKey} />

      <section className="mt-4">
        <h2 className="text-xl font-semibold">Ωράριο καταστήματος</h2>
        <ul className="mt-2 divide-y divide-line border border-line">
          {DAYS.map((d) => {
            const r = s.hours[d]?.[0] ?? null;
            const split = (s.hours[d]?.length ?? 0) > 1;
            return (
              <li key={d} className="flex flex-wrap items-center gap-2 px-3 py-2">
                <span className="w-28 font-semibold">{WEEKDAYS_LONG[d]}</span>
                {r ? (
                  <>
                    <select
                      value={r.open}
                      onChange={(e) => setHours(d, { open: e.target.value, close: r.close })}
                      aria-label={`${WEEKDAYS_LONG[d]} ανοίγει`}
                      className={`${field} mt-0 w-28 tabular-nums`}
                    >
                      {TIMES.slice(0, -1).map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                    <span className="text-fog">–</span>
                    <select
                      value={r.close}
                      onChange={(e) => setHours(d, { open: r.open, close: e.target.value })}
                      aria-label={`${WEEKDAYS_LONG[d]} κλείνει`}
                      className={`${field} mt-0 w-28 tabular-nums`}
                    >
                      {TIMES.slice(1).map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                    {split && <span className="text-fog">(σπαστό: κρατιέται μόνο το πρώτο)</span>}
                  </>
                ) : (
                  <span className="text-fog">Κλειστά</span>
                )}
                <button
                  type="button"
                  onClick={() => setHours(d, r ? null : { open: "09:00", close: "20:00" })}
                  className="ml-auto min-h-11 border border-line px-3 text-fog"
                >
                  {r ? "Κλειστά" : "Ανοιχτά"}
                </button>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-fog">Αργίες (π.χ. Χριστούγεννα) κλείνουν από «Ρεπό & κλείσιμο ωρών».</p>
      </section>

      <section className="mt-6">
        <h2 className="text-xl font-semibold">Μέρες εργασίας</h2>
        {barbers.map((b) => (
          <div key={b.id} className="mt-3">
            <p className="font-semibold">{b.name}</p>
            <div className="mt-1.5 grid grid-cols-7 gap-1">
              {DAYS.map((d) => {
                const on = (s.workDays[b.id] ?? []).includes(d);
                return (
                  <button key={d} type="button" aria-pressed={on} aria-label={`${b.name} ${WEEKDAYS_LONG[d]}`} onClick={() => toggleDay(b.id, d)} className={`${chip(on)} px-0`}>
                    {SHORT[d]}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </section>

      <section className="mt-6">
        <h2 className="text-xl font-semibold">Τιμές</h2>
        <ul className="mt-2 divide-y divide-line border border-line">
          {services.map((x) => (
            <li key={x.id} className="flex items-center gap-3 px-3 py-2">
              <label htmlFor={`price-${x.id}`} className="min-w-0 flex-1">
                {x.name}
              </label>
              <span className="flex items-center gap-1">
                <input
                  id={`price-${x.id}`}
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={500}
                  step={0.5}
                  value={s.prices[x.id] ?? 0}
                  onChange={(e) => edit((y) => ({ ...y, prices: { ...y.prices, [x.id]: Number(e.target.value) } }))}
                  className={`${field} mt-0 w-24 text-right tabular-nums`}
                />
                <span className="text-fog">€</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-6">
        <h2 className="text-xl font-semibold">Ειδοποιήσεις</h2>
        <div className="mt-2">
          <NotifyCard vapidKey={vapidKey} panel />
        </div>
        <p className="mt-2 text-fog">Ισχύει για αυτή τη συσκευή. Ενεργοποίησέ τες σε κάθε κινητό ξεχωριστά.</p>
      </section>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ink-2 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <p className="min-w-0 flex-1 text-fog">{dirty ? "Υπάρχουν αλλαγές" : "Όλα αποθηκευμένα"}</p>
          <button type="button" onClick={save} disabled={busy || !dirty} className={primary}>
            {busy && <Spinner />} Αποθήκευση
          </button>
        </div>
      </div>
    </main>
  );
}
