"use client";

import { useEffect, useState } from "react";
import { CONTACT } from "@/lib/config";
import { barberById } from "@/lib/barbers";
import { planText } from "@/lib/group";
import type { PlanItem } from "@/lib/availability";

export type TimeOption = { time: string; plan: PlanItem[]; left: number };

type Props = {
  date: string;
  barberId: string;
  party: number;
  value: string | null;
  onChange: (t: string, plan: PlanItem[]) => void;
  onChangeDay: () => void;
  onChangeBarber: () => void;
  /** Bumped by the parent to force a refetch (e.g. after a booking conflict). */
  refreshKey: number;
};

const GROUPS = [
  { label: "Πρωί", test: (h: number) => h < 12 },
  { label: "Μεσημέρι", test: (h: number) => h >= 12 && h < 17 },
  { label: "Απόγευμα", test: (h: number) => h >= 17 },
];

export const barberLabel = (id: string) => barberById(id)?.name ?? id;

/**
 * Slot grid; times come from the server, which knows every booking & block.
 * Only times where the whole party fits are listed; "1 θέση" when one chair is left.
 */
export function StepTime({ date, barberId, party, value, onChange, onChangeDay, onChangeBarber, refreshKey }: Props) {
  const [slots, setSlots] = useState<TimeOption[] | null>(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    setSlots(null);
    setError(false);
    const q = new URLSearchParams({ date, barber: barberId, party: String(party) });
    fetch(`/api/slots?${q}`, { signal: ctrl.signal, cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(r)))
      .then((d: { slots: TimeOption[] }) => setSlots(d.slots))
      .catch((e) => {
        if (e?.name !== "AbortError") setError(true);
      });
    return () => ctrl.abort();
  }, [date, barberId, party, refreshKey, retry]);

  if (error)
    return (
      <div role="alert" className="border border-line p-6 text-center">
        <p className="text-fog">Δεν φόρτωσαν οι ώρες.</p>
        <button type="button" onClick={() => setRetry((r) => r + 1)} className="mt-3 border-b border-fg text-sm font-semibold uppercase tracking-[0.16em]">
          Δοκίμασε ξανά
        </button>
        <p className="mt-4 text-sm text-fog">
          Ή κλείσε τηλεφωνικά στο{" "}
          <a href={`tel:${CONTACT.phoneLandline.tel}`} className="whitespace-nowrap text-fg underline underline-offset-4">
            {CONTACT.phoneLandline.display}
          </a>
        </p>
      </div>
    );

  if (!slots)
    return (
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5" aria-busy="true" aria-label="Φόρτωση ωρών">
        {Array.from({ length: 15 }).map((_, i) => (
          <div key={i} className="h-12 animate-pulse bg-white/[0.05]" style={{ animationDelay: `${i * 40}ms` }} />
        ))}
      </div>
    );

  if (!slots.length)
    return (
      <div className="border border-line p-8 text-center">
        <p className="font-condensed text-2xl font-extrabold uppercase">Δεν υπάρχουν ελεύθερες ώρες</p>
        <p className="mt-2 text-sm text-fog">{party > 1 ? `Για ${party} άτομα αυτή τη μέρα.` : "Για αυτή τη μέρα."} Δοκίμασε:</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={onChangeDay} className="border border-line-strong px-4 py-2.5 text-sm hover:border-fg">
            Άλλη μέρα
          </button>
          {barberId !== "any" && (
            <button type="button" onClick={onChangeBarber} className="border border-line-strong px-4 py-2.5 text-sm hover:border-fg">
              Οποιονδήποτε barber
            </button>
          )}
        </div>
      </div>
    );

  const selected = slots.find((o) => o.time === value);

  return (
    <div className="space-y-6">
      <div className="space-y-6" role="radiogroup" aria-label="Διαθέσιμες ώρες">
        {GROUPS.map((g) => {
          const list = slots.filter((o) => g.test(Number(o.time.slice(0, 2))));
          if (!list.length) return null;
          return (
            <div key={g.label}>
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.24em] text-fog">{g.label}</p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {list.map((o) => {
                  const on = value === o.time;
                  const split = new Set(o.plan.map((p) => p.time)).size > 1;
                  const hint = split ? `έως ${o.plan.at(-1)!.time}` : party === 1 && o.left === 1 ? "1 θέση" : null;
                  return (
                    <button
                      key={o.time}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      aria-label={`${o.time}${hint ? ` · ${hint}` : ""}`}
                      onClick={() => onChange(o.time, o.plan)}
                      className={`flex h-14 flex-col items-center justify-center border font-condensed tabular-nums transition-all duration-200 ${
                        on ? "border-fg bg-fg text-ink shadow-[0_0_30px_-4px_rgb(var(--glow-rgb)/0.55)]" : "border-line hover:border-fg hover:bg-white/5"
                      }`}
                    >
                      <span className="text-xl font-extrabold leading-none">{o.time}</span>
                      {hint && <span className={`mt-1 font-sans text-[0.7rem] leading-none ${on ? "text-ink/70" : "text-glow"}`}>{hint}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      {selected && party > 1 && (
        <p role="status" className="border border-glow/40 bg-glow/[0.06] px-4 py-3 text-[0.95rem]">
          <span className="mr-2 text-xs font-semibold uppercase tracking-[0.2em] text-fog">Πλάνο</span>
          {planText(selected.plan, barberLabel)}
        </p>
      )}
    </div>
  );
}
